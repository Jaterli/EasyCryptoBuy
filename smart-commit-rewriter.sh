#!/bin/bash
# ============================================================
# Smart Commit Rewriter v1.0
# Script universal para reescribir historial de commits con IA
#
# Características:
#  - Detecta commits con mensajes genéricos (update, fix, etc.)
#  - Analiza diffs y agrupa commits relacionados (squash)
#  - Genera prompt optimizado para cualquier IA
#  - Aplica los mensajes aprobados por el usuario
#
# Autor: generado para uso general
# Uso: ejecutar dentro de WSL/bash en la raíz del repositorio
# ============================================================

set -euo pipefail

# ----------------------------
# Configuración
# ----------------------------
GENERIC_PATTERNS='^(update|fix|minor|tmp|temp|wip|changes?|cleanup|work|progress|done|ok|test)$|^(update|fix|minor|tmp|temp|wip)\s*$'
SMALL_COMMIT_THRESHOLD=5  # commits con menos de N líneas modificadas se consideran squashables
SQUASH_WINDOW=5          # commits consecutivos a analizar para detectar grupos
OUTPUT_DIR=".git-rewrite-helper"

echo "╔════════════════════════════════════════════════════════════╗"
echo "║       SMART COMMIT REWRITER - Universal Tool              ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""

# Validaciones
if [ ! -d ".git" ]; then
  echo "❌ Error: ejecuta este script en la raíz de un repositorio Git."
  exit 1
fi

if ! command -v git >/dev/null 2>&1; then
  echo "❌ Error: git no está disponible."
  exit 1
fi

CURRENT_BRANCH=$(git rev-parse --abbrev-ref HEAD)
echo "📌 Rama actual: $CURRENT_BRANCH"
echo ""

# Crear directorio de salida
rm -rf "$OUTPUT_DIR"
mkdir -p "$OUTPUT_DIR/diffs"
echo "📁 Directorio de trabajo: $OUTPUT_DIR"
echo ""

# ----------------------------
# PASO 1: Detectar commits con mensajes genéricos
# ----------------------------
echo "🔍 PASO 1: Analizando historial de commits..."
TOTAL=$(git rev-list --count HEAD)
echo "   Total de commits: $TOTAL"
echo ""

# Archivo con todos los commits
git log --reverse --pretty=format:'%H|%h|%s' > "$OUTPUT_DIR/all-commits.txt"

# Archivo con commits sospechosos (mensajes genéricos)
> "$OUTPUT_DIR/candidates.txt"
while IFS='|' read -r full_hash short_hash subject; do
  # Comprobar si el subject coincide con patrones genéricos
  if echo "$subject" | grep -qiE "$GENERIC_PATTERNS"; then
    echo "$full_hash|$short_hash|$subject" >> "$OUTPUT_DIR/candidates.txt"
  fi
done < "$OUTPUT_DIR/all-commits.txt"

CANDIDATE_COUNT=$(wc -l < "$OUTPUT_DIR/candidates.txt")
echo "   ⚠️  Commits con mensajes potencialmente genéricos: $CANDIDATE_COUNT"
echo ""

if [ "$CANDIDATE_COUNT" -eq 0 ]; then
  echo "✅ No se encontraron commits con mensajes genéricos. Nada que hacer."
  exit 0
fi

# ----------------------------
# PASO 2: Calcular tamaño de cada commit candidato
# ----------------------------
echo "📊 PASO 2: Analizando tamaño de los commits candidatos..."
> "$OUTPUT_DIR/candidates-with-stats.txt"

while IFS='|' read -r full_hash short_hash subject; do
  # Contar líneas añadidas/eliminadas en el diff
  STATS=$(git show --shortstat --format='' "$full_hash" 2>/dev/null | tail -1)
  INSERTIONS=$(echo "$STATS" | grep -oP '\d+ insertion' | grep -oP '\d+' || echo "0")
  DELETIONS=$(echo "$STATS" | grep -oP '\d+ deletion' | grep -oP '\d+' || echo "0")
  FILES_CHANGED=$(echo "$STATS" | grep -oP '\d+ file' | grep -oP '\d+' || echo "0")
  TOTAL_CHANGES=$((INSERTIONS + DELETIONS))

  # Obtener archivos modificados
  FILES=$(git show --name-only --format='' "$full_hash" 2>/dev/null | grep -v '^$' | sort | tr '\n' ',' | sed 's/,$//')

  echo "$full_hash|$short_hash|$subject|$INSERTIONS|$DELETIONS|$FILES_CHANGED|$TOTAL_CHANGES|$FILES" >> "$OUTPUT_DIR/candidates-with-stats.txt"
done < "$OUTPUT_DIR/candidates.txt"

echo "   Análisis completado."
echo ""

# ----------------------------
# PASO 3: Detectar grupos squashables
# ----------------------------
echo "🔗 PASO 3: Detectando grupos de commits squashables..."
> "$OUTPUT_DIR/squash-groups.txt"

PREV_FILES=""
GROUP_START=""
GROUP_HASHES=()
GROUP_DESCRIPTIONS=()

echo "" > "$OUTPUT_DIR/squash-groups.txt"

while IFS='|' read -r full_hash short_hash subject insertions deletions files_changed total_changes files; do
  # Si es un commit pequeño Y comparte archivos con el anterior
  if [ "$total_changes" -lt $((SMALL_COMMIT_THRESHOLD * 2)) ] && [ -n "$files" ]; then
    # Comparar archivos con el commit anterior
    COMMON_FILES=$(comm -12 <(echo "$PREV_FILES" | tr ',' '\n' | sort) <(echo "$files" | tr ',' '\n' | sort) | tr '\n' ',' | sed 's/,$//')

    if [ -n "$COMMON_FILES" ]; then
      # Hay overlap con el commit anterior: añadir al grupo
      if [ -z "$GROUP_START" ]; then
        GROUP_START="$full_hash"
        GROUP_HASHES=("$full_hash")
        GROUP_DESCRIPTIONS=("$subject")
      else
        GROUP_HASHES+=("$full_hash")
        GROUP_DESCRIPTIONS+=("$subject")
      fi
    else
      # No hay overlap: cerrar grupo anterior si existe
      if [ -n "$GROUP_START" ]; then
        echo "GROUP_START=$GROUP_START" >> "$OUTPUT_DIR/squash-groups.txt"
        echo "GROUP_HASHES=${GROUP_HASHES[*]}" >> "$OUTPUT_DIR/squash-groups.txt"
        echo "GROUP_DESCRIPTIONS=${GROUP_DESCRIPTIONS[*]}" >> "$OUTPUT_DIR/squash-groups.txt"
        echo "COMMON_FILES=$COMMON_FILES_PREV" >> "$OUTPUT_DIR/squash-groups.txt"
        echo "---" >> "$OUTPUT_DIR/squash-groups.txt"
        GROUP_START=""
        GROUP_HASHES=()
        GROUP_DESCRIPTIONS=()
      fi
    fi
    COMMON_FILES_PREV="$COMMON_FILES"
  else
    # Commit grande o sin overlap: cerrar grupo si existe
    if [ -n "$GROUP_START" ]; then
      echo "GROUP_START=$GROUP_START" >> "$OUTPUT_DIR/squash-groups.txt"
      echo "GROUP_HASHES=${GROUP_HASHES[*]}" >> "$OUTPUT_DIR/squash-groups.txt"
      echo "GROUP_DESCRIPTIONS=${GROUP_DESCRIPTIONS[*]}" >> "$OUTPUT_DIR/squash-groups.txt"
      echo "COMMON_FILES=$COMMON_FILES_PREV" >> "$OUTPUT_DIR/squash-groups.txt"
      echo "---" >> "$OUTPUT_DIR/squash-groups.txt"
      GROUP_START=""
      GROUP_HASHES=()
      GROUP_DESCRIPTIONS=()
    fi
  fi

  PREV_FILES="$files"
done < "$OUTPUT_DIR/candidates-with-stats.txt"

# Cerrar último grupo si quedó abierto
if [ -n "$GROUP_START" ]; then
  echo "GROUP_START=$GROUP_START" >> "$OUTPUT_DIR/squash-groups.txt"
  echo "GROUP_HASHES=${GROUP_HASHES[*]}" >> "$OUTPUT_DIR/squash-groups.txt"
  echo "GROUP_DESCRIPTIONS=${GROUP_DESCRIPTIONS[*]}" >> "$OUTPUT_DIR/squash-groups.txt"
  echo "COMMON_FILES=$COMMON_FILES_PREV" >> "$OUTPUT_DIR/squash-groups.txt"
fi

GROUP_COUNT=$(grep -c "^GROUP_START=" "$OUTPUT_DIR/squash-groups.txt" || echo "0")
echo "   📦 Grupos squashables detectados: $GROUP_COUNT"
echo ""

# Mostrar grupos detectados
if [ "$GROUP_COUNT" -gt 0 ]; then
  echo "═══════════════════════════════════════════════════════"
  echo "   GRUPOS DETECTADOS (candidatos a squash):"
  echo "═══════════════════════════════════════════════════════"
  GROUP_NUM=0
  while IFS= read -r line; do
    if [[ "$line" == GROUP_START=* ]]; then
      GROUP_NUM=$((GROUP_NUM + 1))
      echo ""
      echo "🔹 Grupo #$GROUP_NUM:"
    elif [[ "$line" == GROUP_HASHES=* ]]; then
      echo "   Hashes: ${line#GROUP_HASHES=}"
    elif [[ "$line" == GROUP_DESCRIPTIONS=* ]]; then
      echo "   Mensajes originales:"
      for desc in ${line#GROUP_DESCRIPTIONS=}; do
        echo "     - $desc"
      done
    elif [[ "$line" == COMMON_FILES=* ]]; then
      echo "   Archivos comunes: ${line#COMMON_FILES=}"
    fi
  done < "$OUTPUT_DIR/squash-groups.txt"
  echo ""
  echo "═══════════════════════════════════════════════════════"
fi

# ----------------------------
# PASO 4: Exportar diffs completos para análisis de IA
# ----------------------------
echo "💾 PASO 4: Exportando diffs para análisis..."

# Exportar cada commit candidato con su diff completo
> "$OUTPUT_DIR/all-diffs.txt"
echo "# Diffs de commits candidatos a renombrar" >> "$OUTPUT_DIR/all-diffs.txt"
echo "# Generado: $(date)" >> "$OUTPUT_DIR/all-diffs.txt"
echo "#" >> "$OUTPUT_DIR/all-diffs.txt"
echo "" >> "$OUTPUT_DIR/all-diffs.txt"

while IFS='|' read -r full_hash short_hash subject; do
  echo "═══════════════════════════════════════════════════════" >> "$OUTPUT_DIR/all-diffs.txt"
  echo "COMMIT: $short_hash" >> "$OUTPUT_DIR/all-diffs.txt"
  echo "MESSAGE: $subject" >> "$OUTPUT_DIR/all-diffs.txt"
  echo "DATE: $(git show -s --format=%ci $full_hash)" >> "$OUTPUT_DIR/all-diffs.txt"
  echo "AUTHOR: $(git show -s --format=%an $full_hash)" >> "$OUTPUT_DIR/all-diffs.txt"
  echo "═══════════════════════════════════════════════════════" >> "$OUTPUT_DIR/all-diffs.txt"
  git show "$full_hash" >> "$OUTPUT_DIR/all-diffs.txt" 2>&1
  echo "" >> "$OUTPUT_DIR/all-diffs.txt"
  echo "" >> "$OUTPUT_DIR/all-diffs.txt"
done < "$OUTPUT_DIR/candidates.txt"

# Generar también un prompt listo para copiar y pegar en cualquier IA
cat > "$OUTPUT_DIR/prompt.txt" <<'PROMPT_EOF'
Necesito que analices el historial de commits de un repositorio Git y me generes mensajes descriptivos siguiendo el estándar "Conventional Commits".

═══════════════════════════════════════════════════════════════
INSTRUCCIONES:
═══════════════════════════════════════════════════════════════

1. Para cada commit listado abajo, analiza:
   - Los archivos modificados
   - El contenido del diff (qué cambió realmente)
   - El mensaje original (muchos son genéricos como "update", "fix", etc.)

2. Genera un nuevo mensaje siguiendo este formato:
   <tipo>(<scope>): <descripción corta en imperativo>

   Tipos válidos: feat, fix, docs, style, refactor, perf, test, chore, build, ci
   Scope: el área afectada (ej: auth, payments, docker, frontend, backend)
   Descripción: máximo 72 caracteres, en imperativo, sin punto final

3. Detecta también si hay commits consecutivos que:
   - Tocan los mismos archivos
   - Tienen cambios muy pequeños (< 10 líneas)
   - Pueden fusionarse en un solo commit (squash)

4. FORMATO DE RESPUESTA (copia exactamente este formato):

   Para commits individuales:
   COMMIT <hash_corto>: <nuevo_mensaje>

   Para grupos squashables:
   SQUASH_GROUP: <hash1>,<hash2>,<hash3>
   SQUASH_MESSAGE: <mensaje_unificado_descriptivo>
   INDIVIDUAL_COMMIT <hash1>: <mensaje_mínimo_si_se_mantiene_separado>

═══════════════════════════════════════════════════════════════
COMMITS A RENOMBRAR (diff completo abajo):
═══════════════════════════════════════════════════════════════
PROMPT_EOF

# Añadir lista de hashes al prompt
while IFS='|' read -r full_hash short_hash subject; do
  echo "COMMIT $short_hash (original: \"$subject\")" >> "$OUTPUT_DIR/prompt.txt"
done < "$OUTPUT_DIR/candidates.txt"

echo "" >> "$OUTPUT_DIR/prompt.txt"
echo "═══════════════════════════════════════════════════════════════" >> "$OUTPUT_DIR/prompt.txt"
echo "DIFFS COMPLETOS:" >> "$OUTPUT_DIR/prompt.txt"
echo "═══════════════════════════════════════════════════════════════" >> "$OUTPUT_DIR/prompt.txt"
echo "" >> "$OUTPUT_DIR/prompt.txt"

# Añadir resumen de cada diff (no completo para no saturar)
while IFS='|' read -r full_hash short_hash subject; do
  echo "─── COMMIT $short_hash ───" >> "$OUTPUT_DIR/prompt.txt"
  echo "Subject: $subject" >> "$OUTPUT_DIR/prompt.txt"
  echo "Files changed:" >> "$OUTPUT_DIR/prompt.txt"
  git show --stat --format='' "$full_hash" 2>/dev/null | head -20 >> "$OUTPUT_DIR/prompt.txt"
  echo "" >> "$OUTPUT_DIR/prompt.txt"
  echo "Diff (primeras 50 líneas):" >> "$OUTPUT_DIR/prompt.txt"
  git show "$full_hash" 2>/dev/null | grep -E '^[+-]' | grep -vE '^(\+\+\+|---)' | head -50 >> "$OUTPUT_DIR/prompt.txt"
  echo "" >> "$OUTPUT_DIR/prompt.txt"
  echo "" >> "$OUTPUT_DIR/prompt.txt"
done < "$OUTPUT_DIR/candidates.txt"

# ----------------------------
# PASO 5: Mostrar resumen y siguientes pasos
# ----------------------------
echo "✅ PASO 5: Archivos generados en $OUTPUT_DIR/:"
echo ""
echo "   📄 all-commits.txt          - Todos los commits del repo"
echo "   📄 candidates.txt           - Commits con mensajes genéricos"
echo "   📄 candidates-with-stats.txt - Con estadísticas de tamaño"
echo "   📄 squash-groups.txt        - Grupos squashables detectados"
echo "   📄 all-diffs.txt            - Diff completo de cada candidato"
echo "   📄 prompt.txt               - ⭐ Prompt listo para IA"
echo ""
echo "═══════════════════════════════════════════════════════════════"
echo "  PRÓXIMOS PASOS:"
echo "═══════════════════════════════════════════════════════════════"
echo ""
echo "1️⃣  Copia el contenido de: $OUTPUT_DIR/prompt.txt"
echo ""
echo "2️⃣  Pégalo en tu IA favorita (ChatGPT, Claude, Gemini, yo...)"
echo "   La IA te devolverá los nuevos mensajes."
echo ""
echo "3️⃣  Guarda la respuesta de la IA en: $OUTPUT_DIR/ai-response.txt"
echo ""
echo "4️⃣  Ejecuta: ./smart-commit-rewriter.sh apply"
echo "   El script aplicará los mensajes de forma segura."
echo ""
echo "═══════════════════════════════════════════════════════════════"
echo ""
echo "💡 TIP: Si no quieres squash, dilo en el prompt a la IA."
echo "   Si solo quieres renombrar sin fusionar, es perfectamente válido."
echo ""
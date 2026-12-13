#!/usr/bin/env bash
# Actualiza el código desplegado en el servidor y reconstruye solo lo que ha cambiado:
#   - frontend/ o docker/frontend/          -> imagen del frontend
#   - backend/ o docker/backend/            -> imagen del backend (al arrancar aplica las migraciones)
#   - docker-compose.yml                    -> ambas
# Los commits que solo tocan documentación o scripts no reconstruyen nada.
#
# Uso (en el servidor, desde cualquier carpeta del proyecto):
#   bash scripts/deploy.sh            # pull y reconstruir lo que haya cambiado
#   bash scripts/deploy.sh --force    # reconstruir todo aunque no haya commits nuevos
#   bash scripts/deploy.sh --seed     # además, cargar los productos de demostración que falten
set -euo pipefail
cd "$(dirname "$0")/.."

force=false
seed=false
for arg in "$@"; do
  case "$arg" in
    --force) force=true ;;
    --seed) seed=true ;;
    *) echo "Opción desconocida: $arg (usa --force o --seed)" >&2; exit 1 ;;
  esac
done

# Cambios locales sin commit en el servidor: se perderían o bloquearían el pull
if ! git diff --quiet || ! git diff --cached --quiet; then
  echo "Hay cambios locales sin commit en el servidor:" >&2
  git status --short >&2
  echo "Guárdalos (git stash) o súbelos al repositorio antes de desplegar." >&2
  exit 1
fi

before=$(git rev-parse HEAD)
git pull --ff-only --quiet
after=$(git rev-parse HEAD)

build_frontend=$force
build_backend=$force
if [ "$before" != "$after" ]; then
  changed=$(git diff --name-only "$before" "$after")
  echo "$changed" | grep -qE '^(frontend/|docker/frontend/|docker-compose\.yml$)' && build_frontend=true
  echo "$changed" | grep -qE '^(backend/|docker/backend/|docker-compose\.yml$)' && build_backend=true
fi

if ! $build_frontend && ! $build_backend; then
  echo "Nada que reconstruir ($(git log -1 --format='%h %s'))."
else
  # Se construyen por separado: en paralelo compiten por la red y yarn corta descargas (ESOCKETTIMEDOUT)
  if $build_backend; then
    echo "== Reconstruyendo backend"
    docker compose build backend
  fi
  if $build_frontend; then
    echo "== Reconstruyendo frontend"
    docker compose build frontend
  fi

  docker compose up -d
  # El reverse proxy resuelve los contenedores al arrancar y los recreados pueden tener otra IP
  docker exec nginx_reverse_proxy nginx -s reload 2>/dev/null || echo "Aviso: no se pudo recargar nginx_reverse_proxy"
  docker image prune -f
fi

if $seed; then
  echo "== Cargando productos de demostración"
  docker compose exec -T backend python manage.py seed_demo_products
fi

echo "Desplegado: $(git log -1 --format='%h %s')"

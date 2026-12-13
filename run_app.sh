#!/bin/bash
# Arranca en local el backend (Django), el listener de pagos y el frontend (Vite).
# Ctrl+C detiene los tres.

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"
PYTHON="$BACKEND_DIR/env/bin/python"

if [ ! -x "$PYTHON" ]; then
    echo "No se encuentra el entorno virtual en $BACKEND_DIR/env"
    echo "Créalo con: cd backend && python3 -m venv env && env/bin/pip install -r requirements.txt"
    exit 1
fi

if command -v yarn >/dev/null 2>&1; then
    FRONTEND_CMD=(yarn dev)
else
    FRONTEND_CMD=(npm run dev)
fi

PIDS=()

cleanup() {
    trap - SIGINT SIGTERM EXIT
    echo ""
    echo "Deteniendo la aplicación..."
    kill "${PIDS[@]}" 2>/dev/null
    wait 2>/dev/null
    exit 0
}

trap cleanup SIGINT SIGTERM EXIT

# Backend: se usa directamente el Python del entorno virtual
(cd "$BACKEND_DIR" && exec "$PYTHON" manage.py runserver) &
PIDS+=($!)

# Listener de transacciones on-chain (confirma los pagos)
(cd "$BACKEND_DIR" && exec "$PYTHON" manage.py listener) &
PIDS+=($!)

# Frontend
(cd "$FRONTEND_DIR" && exec "${FRONTEND_CMD[@]}") &
PIDS+=($!)

echo "Backend:  http://localhost:8000"
echo "Frontend: http://localhost:5173"
echo "Pulsa Ctrl+C para detener todo."

wait

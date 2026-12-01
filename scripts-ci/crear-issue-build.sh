#!/usr/bin/env bash
# Abre un issue en GitHub cuando un build de Jenkins termina en FAILURE o UNSTABLE.
# Lo asigna a los demas colaboradores del repo (todos menos la cuenta de gh que lo crea)
# para que GitHub les envie la notificacion.
# Variables: ESTADO, BUILD_NUMBER, BUILD_URL y GIT_COMMIT (Jenkins), REPO.
# DRY_RUN=1 muestra el comando sin crear el issue.
set -euo pipefail

REPO="${REPO:-JhZair/StudyHub}"
ESTADO="${ESTADO:?Falta ESTADO}"
BUILD_NUMBER="${BUILD_NUMBER:?Falta BUILD_NUMBER}"
BUILD_URL="${BUILD_URL:-}"
GIT_COMMIT="${GIT_COMMIT:-desconocido}"
CUERPO="${CUERPO:-reports/issue-build.md}"

autor=$(gh api user --jq .login)
# GitHub admite hasta 10 asignados por issue
asignados=$(gh api "repos/$REPO/collaborators" --paginate \
  --jq ".[].login | select(. != \"$autor\")" | head -n 10 | paste -sd, -)
menciones=$(printf '%s\n' "$autor" ${asignados//,/ } | sed 's/^/@/' | paste -sd' ' -)

mkdir -p "$(dirname "$CUERPO")"
cat > "$CUERPO" <<EOF
El build #$BUILD_NUMBER de Jenkins termino en estado **$ESTADO**.

- Build: $BUILD_URL
- Consola: ${BUILD_URL}console
- Commit: $GIT_COMMIT

Revisar las etapas en rojo y los reportes archivados en el build.

$menciones
EOF

comando=(gh issue create --repo "$REPO"
  --title "Jenkins: build #$BUILD_NUMBER en estado $ESTADO"
  --label bug
  --body-file "$CUERPO")
if [ -n "$asignados" ]; then
  comando+=(--assignee "$asignados")
fi

if [ "${DRY_RUN:-}" = "1" ]; then
  printf '%q ' "${comando[@]}"
  echo
  cat "$CUERPO"
else
  "${comando[@]}"
fi

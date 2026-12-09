#!/usr/bin/env bash
# Reporte de gestion de issues del build: consulta en GitHub (gh) los issues que cierran
# los commits del build ("Fix #N") y los bugs abiertos. Solo lectura.
# Rango de commits: DESDE..HASTA (en Jenkins, el ultimo build exitoso y el commit actual);
# sin DESDE, revisa los ultimos 20 commits.
set -euo pipefail

REPO="${REPO:-JhZair/StudyHub}"
HASTA="${HASTA:-HEAD}"
DESDE="${DESDE:-}"
SALIDA="${SALIDA:-reports/issues/reporte-issues.md}"

if [ -n "$DESDE" ] && git cat-file -e "$DESDE^{commit}" 2>/dev/null; then
  rango="$DESDE..$HASTA"
else
  rango="-20 $HASTA"
fi

mkdir -p "$(dirname "$SALIDA")"
{
  echo "# Gestion de issues"
  echo
  echo "## Commits del build ($rango)"
  echo
  # shellcheck disable=SC2086
  git log --no-merges --format='- %h %s (%an)' $rango
  echo
  echo "## Issues referenciados con Fix #N"
  echo
  # shellcheck disable=SC2086
  issues=$(git log --no-merges --format='%s%n%b' $rango | grep -oiE 'fix(es|ed)? #[0-9]+' | grep -oE '[0-9]+' | sort -un || true)
  if [ -z "$issues" ]; then
    echo "Ningun commit del build referencia un issue."
  else
    for n in $issues; do
      gh issue view "$n" --repo "$REPO" --json number,title,state \
        --jq '"- #\(.number) [\(.state)] \(.title)"' || echo "- #$n (no se pudo consultar)"
    done
  fi
  echo
  echo "## Bugs abiertos"
  echo
  gh issue list --repo "$REPO" --label bug --state open --limit 50 \
    --json number,title,createdAt --jq '.[] | "- #\(.number) \(.title) (\(.createdAt[:10]))"'
} | tee "$SALIDA"

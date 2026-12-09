#!/usr/bin/env bash
# Escaneo pasivo OWASP ZAP (baseline) contra el frontend y la API levantados con Docker Compose.
#   - Frontend: zap-baseline.py (spider + reglas pasivas).
#   - API: zap-api-scan.py -S (modo seguro = solo reglas pasivas) importando docs/api/openapi.yaml
#     desde /api-docs/openapi.json, para que ZAP recorra todos los endpoints.
# -I: los avisos (WARN) no hacen fallar el script; solo los errores de ZAP.
# Reportes en reports/zap/: zap-frontend.{html,json,md} y zap-api.{html,json,md}.
set -euo pipefail

FRONTEND_URL="${FRONTEND_URL:-http://localhost:5173}"
API_URL="${API_URL:-http://localhost:3000}"
DIR_REPORTES="${DIR_REPORTES:-reports/zap}"
IMAGEN_ZAP="${IMAGEN_ZAP:-zaproxy/zap-stable}"

mkdir -p "$DIR_REPORTES"
# El contenedor escribe como el usuario zap (uid 1000)
chmod a+rwx "$DIR_REPORTES"
DIR_ABSOLUTO="$(cd "$DIR_REPORTES" && pwd)"

zap() {
  docker run --rm --network host -v "$DIR_ABSOLUTO:/zap/wrk:rw" "$IMAGEN_ZAP" "$@"
}

estado=0

echo "== ZAP baseline: frontend $FRONTEND_URL"
zap zap-baseline.py -t "$FRONTEND_URL" -I \
  -r zap-frontend.html -J zap-frontend.json -w zap-frontend.md || estado=$?

echo "== ZAP baseline: API $API_URL (endpoints de OpenAPI)"
zap zap-api-scan.py -S -t "$API_URL/api-docs/openapi.json" -f openapi -I \
  -r zap-api.html -J zap-api.json -w zap-api.md || estado=$?

# Resumen de alertas por riesgo
for reporte in "$DIR_REPORTES"/zap-frontend.json "$DIR_REPORTES"/zap-api.json; do
  [ -f "$reporte" ] || continue
  node -e '
    const r = require(process.argv[1]);
    const alertas = r.site.flatMap((s) => s.alerts);
    const porRiesgo = {};
    for (const a of alertas) porRiesgo[a.riskdesc.split(" ")[0]] = (porRiesgo[a.riskdesc.split(" ")[0]] || 0) + 1;
    console.log(`${process.argv[1]}: ${alertas.length} alertas`, JSON.stringify(porRiesgo));
  ' "$(cd "$(dirname "$reporte")" && pwd)/$(basename "$reporte")"
done

exit "$estado"

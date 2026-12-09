// Resume el reporte HTML de JMeter y termina con codigo 1 si hubo muestras con error
// (jmeter -n devuelve 0 aunque fallen las aserciones). Uso: node perf/verificar-resultados.js <dir-reporte>
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const dirReporte = process.argv[2] || 'reports/jmeter/html';
const estadisticas = JSON.parse(fs.readFileSync(path.join(dirReporte, 'statistics.json'), 'utf8'));

console.log('Muestra'.padEnd(24), 'n'.padStart(6), 'error %'.padStart(8), 'media'.padStart(8), 'p95 ms'.padStart(8));
for (const [nombre, e] of Object.entries(estadisticas)) {
  console.log(
    nombre.padEnd(24),
    String(e.sampleCount).padStart(6),
    e.errorPct.toFixed(2).padStart(8),
    e.meanResTime.toFixed(1).padStart(8),
    e.pct2ResTime.toFixed(1).padStart(8)
  );
}

const total = estadisticas.Total;
if (total.errorCount > 0) {
  console.error(`JMeter: ${total.errorCount} de ${total.sampleCount} muestras fallaron (aserciones o codigos HTTP)`);
  process.exit(1);
}

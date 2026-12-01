const fs = require('node:fs');
const path = require('node:path');

// Lee las columnas reales de cada tabla desde backend/database_setup.sql
const SQL_ESQUEMA = fs.readFileSync(path.join(__dirname, '..', '..', 'database_setup.sql'), 'utf8');

const NO_COLUMNAS = new Set(['PRIMARY', 'FOREIGN', 'UNIQUE', 'KEY', 'CONSTRAINT', 'INDEX']);

function columnasDe(tabla) {
  const bloque = SQL_ESQUEMA.match(new RegExp(String.raw`CREATE TABLE ${tabla}\s*\(([\s\S]*?)\n\);`, 'i'));
  if (!bloque) {
    throw new Error(`La tabla ${tabla} no existe en database_setup.sql`);
  }
  return new Set(
    bloque[1]
      .split('\n')
      .map((linea) => linea.trim().split(/\s+/)[0])
      .filter((palabra) => palabra && !NO_COLUMNAS.has(palabra.toUpperCase()))
  );
}

// Columnas que nombra una consulta: lista de INSERT, comparaciones (col = ?) y ORDER BY.
// Quita el alias de tabla (s.col -> col).
function columnasUsadas(sql) {
  const columnas = new Set();
  const insert = sql.match(/INSERT INTO\s+\w+\s*\(([^)]*)\)/i);
  if (insert) {
    insert[1].split(',').forEach((c) => columnas.add(c.trim()));
  }
  for (const [, columna] of sql.matchAll(/(?:\w+\.)?(\w+)\s*=\s*\?/g)) {
    columnas.add(columna);
  }
  for (const [, columna] of sql.matchAll(/ORDER BY\s+(?:\w+\.)?(\w+)/gi)) {
    columnas.add(columna);
  }
  return [...columnas];
}

// Columnas de la consulta que no existen en la tabla
function columnasInexistentes(sql, tabla) {
  const reales = columnasDe(tabla);
  return columnasUsadas(sql).filter((c) => !reales.has(c));
}

module.exports = { columnasDe, columnasUsadas, columnasInexistentes };

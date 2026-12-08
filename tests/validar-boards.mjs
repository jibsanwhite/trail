// validar-boards.mjs — Valida los tableros de boards/ contra el esquema trail/1.
//
// Comprueba que cada mapa sea válido, que no tenga ciclos de dependencia y que
// el manifiesto boards/index.json coincida con el contenido real de la carpeta.
//
// Uso: node tests/validar-boards.mjs
// Sale con código 1 si algo no cuadra (para que falle en CI).

import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const { analyzeRoute, validateRoute } = require('../analyze.js');

const boardDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'boards');
const errors = [];
const rows = [];

if (!existsSync(boardDir)) {
  console.error(`No existe la carpeta de tableros: ${boardDir}`);
  process.exit(1);
}

const files = readdirSync(boardDir)
  .filter((f) => f.endsWith('.json') && f !== 'index.json')
  .sort();

if (files.length === 0) errors.push('boards/ no contiene ningún tablero.');

const seenKeys = new Map();

for (const file of files) {
  const path = join(boardDir, file);
  let model;

  try {
    model = JSON.parse(readFileSync(path, 'utf8'));
  } catch (err) {
    errors.push(`${file}: JSON inválido — ${err.message}`);
    continue;
  }

  const expectedKey = file.replace(/\.json$/, '');
  if (model.key !== expectedKey) {
    errors.push(`${file}: la clave "${model.key}" no coincide con el nombre del archivo.`);
  }
  if (seenKeys.has(model.key)) {
    errors.push(`${file}: clave "${model.key}" duplicada con ${seenKeys.get(model.key)}.`);
  }
  seenKeys.set(model.key, file);

  for (const problem of validateRoute(model).problems) {
    errors.push(`${file}: ${problem}`);
  }

  const result = analyzeRoute(model);
  for (const cycle of result.cycles) {
    errors.push(`${file}: ciclo de dependencias ${cycle.join(' → ')}.`);
  }

  rows.push({
    clave: model.key,
    nodos: result.nodes,
    aristas: result.edges,
    avance: result.progress.mean === null ? '—' : `${result.progress.mean}%`,
    hecho: `${result.progress.pctDone}%`,
    bloqueadas: result.blocked.length,
    listas: result.ready.length,
  });
}

// El manifiesto debe reflejar exactamente los tableros reales.
const indexPath = join(boardDir, 'index.json');
if (!existsSync(indexPath)) {
  errors.push('Falta boards/index.json.');
} else {
  try {
    const index = JSON.parse(readFileSync(indexPath, 'utf8'));
    if (!Array.isArray(index.boards)) {
      errors.push('index.json: falta el arreglo "boards".');
    } else {
      const listed = new Map(index.boards.map((b) => [b.key, b]));

      for (const row of rows) {
        const entry = listed.get(row.clave);
        if (!entry) {
          errors.push(`index.json: falta el tablero "${row.clave}".`);
          continue;
        }
        if (entry.nodes !== row.nodos) {
          errors.push(`index.json: "${row.clave}" declara ${entry.nodes} casillas y tiene ${row.nodos}.`);
        }
        listed.delete(row.clave);
      }

      for (const key of listed.keys()) {
        errors.push(`index.json: el tablero "${key}" no existe en boards/.`);
      }
    }
  } catch (err) {
    errors.push(`index.json: JSON inválido — ${err.message}`);
  }
}

console.log('Tableros revisados:\n');
for (const r of rows) {
  console.log(
    `  ${r.clave.padEnd(16)} ${String(r.nodos).padStart(3)} casillas  ${String(r.aristas).padStart(3)} deps  ` +
      `avance ${r.avance.padStart(4)}  hecho ${r.hecho.padStart(5)}  bloqueadas ${r.bloqueadas}  listas ${r.listas}`,
  );
}

if (errors.length) {
  console.error(`\n${errors.length} problema(s):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(`\nOK: ${rows.length} tablero(s) válido(s).`);

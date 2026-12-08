// vinculo-proceso.test.mjs — La casilla es la ejecución; el proceso es el estándar.
// El vínculo (proc) no cambia lo que es una casilla y debe validarse.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const { validateRoute } = require('../analyze.js');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const nodo = (extra = {}) => ({
  id: 'a', type: 'task', status: 'idea', progress: null,
  title: 'Cierre del día', notes: '', owner: '', links: [], x: 0, y: 0, ...extra,
});
const mapa = (nodes) => ({ format: 'trail/1', key: 'prueba', title: 'Prueba', nodes, edges: [] });

describe('vínculo de la casilla con su proceso', () => {
  test('una casilla sin proc sigue siendo válida', () => {
    assert.equal(validateRoute(mapa([nodo()])).ok, true);
  });

  test('acepta un proc con clave válida', () => {
    assert.equal(validateRoute(mapa([nodo({ proc: { key: 'cierre-de-caja', updated: '2026-12-08' } })])).ok, true);
  });

  test('rechaza un proc que no es objeto', () => {
    const r = validateRoute(mapa([nodo({ proc: 'cierre-de-caja' })]));
    assert.equal(r.ok, false);
    assert.ok(r.problems.some((p) => /proc debe ser un objeto/.test(p)));
  });

  test('rechaza una clave con mayúsculas o espacios', () => {
    for (const key of ['Cierre', 'cierre de caja', 'x']) {
      const r = validateRoute(mapa([nodo({ proc: { key } })]));
      assert.equal(r.ok, false, 'debería rechazar ' + key);
    }
  });

  test('el servidor MCP conserva el campo proc al escribir', () => {
    const server = readFileSync(join(root, 'mcp-core.mjs'), 'utf8');
    const lista = /for \(const f of \[([^\]]+)\]\)/.exec(server);
    assert.ok(lista, 'no se encontró la lista blanca del upsert');
    assert.ok(lista[1].includes("'proc'"), 'la lista blanca del MCP no incluye proc: se perdería al escribir una IA');
  });

  test('los procesos del repo usan el formato con fases', () => {
    const idx = JSON.parse(readFileSync(join(root, 'processes', 'index.json'), 'utf8'));
    assert.ok(idx.processes.length >= 1);
    for (const p of idx.processes) {
      const full = JSON.parse(readFileSync(join(root, 'processes', p.key + '.json'), 'utf8'));
      assert.equal(full.format, 'trail/proceso/2', p.key + ' no está en v2');
      assert.ok(Array.isArray(full.phases) && full.phases.length, p.key + ' sin fases');
      for (const f of full.phases) {
        assert.ok(typeof f.name === 'string', p.key + ': fase sin nombre');
        assert.ok(Array.isArray(f.steps) && f.steps.length, p.key + ': fase sin pasos');
        for (const st of f.steps) assert.equal(typeof st.text, 'string');
      }
      // El proceso no tiene estado propio: es el estándar, no la ejecución.
      assert.equal(full.status, undefined, p.key + ': un proceso no debe tener status');
      assert.equal(full.progress, undefined, p.key + ': un proceso no debe tener progress');
    }
  });
});

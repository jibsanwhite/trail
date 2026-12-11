// arbol-tableros.test.mjs — Una casilla puede ser la puerta a otro tablero.
//
// El padre no copia los datos del hijo: guarda su clave (`subboard`) y resume lo
// que el hijo tiene. Así un árbol de tableros sigue siendo un conjunto de JSON
// independientes, sin base de datos y sin duplicar información.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const { validateRoute } = require('../analyze.js');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const nodo = (extra = {}) => ({
  id: 'a', type: 'task', status: 'idea', progress: null, title: 'A',
  notes: '', owner: '', links: [], x: 0, y: 0, ...extra,
});
const mapa = (nodes, edges = [], key = 'prueba') => ({ format: 'trail/1', key, title: 'Prueba', nodes, edges });

describe('árbol de tableros', () => {
  test('una casilla sin subboard sigue siendo válida', () => {
    assert.equal(validateRoute(mapa([nodo()])).ok, true);
  });

  test('acepta un subboard con clave válida', () => {
    assert.equal(validateRoute(mapa([nodo({ subboard: 'taller-servicios' })])).ok, true);
  });

  test('rechaza claves mal formadas', () => {
    for (const subboard of ['MAYUS', 'con espacios', 'x', 42, true]) {
      const r = validateRoute(mapa([nodo({ subboard })]));
      assert.equal(r.ok, false, 'debería rechazar ' + JSON.stringify(subboard));
    }
  });

  test('rechaza que un tablero se apunte a sí mismo', () => {
    const r = validateRoute(mapa([nodo({ subboard: 'prueba' })], [], 'prueba'));
    assert.equal(r.ok, false);
    assert.ok(r.problems.some((p) => /no puede apuntar al mismo tablero/.test(p)));
  });

  test('el servidor MCP conserva subboard al escribir', () => {
    const core = readFileSync(join(root, 'mcp-core.mjs'), 'utf8');
    const lista = /for \(const f of \[([^\]]+)\]\)/.exec(core);
    assert.ok(lista, 'no se encontró la lista blanca del upsert');
    assert.ok(lista[1].includes("'subboard'"), 'la lista blanca del MCP no incluye subboard: se perdería al escribir una IA');
  });

  test('los tableros del repositorio no apuntan a tableros inexistentes', () => {
    const dir = join(root, 'boards');
    const claves = new Set(
      readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'index.json').map((f) => f.slice(0, -5)),
    );
    for (const f of claves) {
      if (!existsSync(join(dir, f + '.json'))) continue;
      const d = JSON.parse(readFileSync(join(dir, f + '.json'), 'utf8'));
      for (const n of d.nodes || []) {
        if (!n.subboard) continue;
        assert.ok(claves.has(n.subboard), `${f}: «${n.title}» apunta a ${n.subboard}, que no está en boards/`);
      }
    }
  });
});

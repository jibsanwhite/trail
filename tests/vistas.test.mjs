// vistas.test.mjs — Hoy, kanban, papelera e historial: lógica pura y determinista.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const V = require('../vistas.js');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const n = (id, status, title = id) => ({ id, type: 'task', status, title, notes: '', owner: '', links: [], x: 0, y: 0 });
const mapa = (nodes, edges = []) => ({ format: 'trail/1', key: 'prueba', title: 'Prueba', nodes, edges });

describe('vista de hoy', () => {
  test('separa lo que está en curso, lo que está listo y lo que está bloqueado', () => {
    const m = mapa(
      [n('a', 'en-curso', 'A'), n('b', 'idea', 'B'), n('c', 'idea', 'C'), n('d', 'hecho', 'D')],
      [{ id: 'e1', from: 'c', to: 'a', label: 'depende de' }],
    );
    const h = V.hoy(m, '2026-12-08');
    assert.deepEqual(h.enCurso.map((x) => x.id), ['a']);
    assert.deepEqual(h.listas.map((x) => x.id), ['b']);
    assert.deepEqual(h.bloqueadas.map((x) => x.node.id), ['c']);
    assert.deepEqual(h.bloqueadas[0].espera, ['A']);
    assert.equal(h.hechas, 1);
    assert.equal(h.total, 4);
  });

  test('una casilla deja de estar bloqueada cuando su requisito se hace', () => {
    const m = mapa([n('a', 'hecho', 'A'), n('c', 'idea', 'C')], [{ id: 'e1', from: 'c', to: 'a' }]);
    const h = V.hoy(m, '2026-12-08');
    assert.equal(h.bloqueadas.length, 0);
    assert.deepEqual(h.listas.map((x) => x.id), ['c']);
  });

  test('el orden es estable y no depende de cómo estén guardadas', () => {
    const m1 = mapa([n('a', 'idea', 'Zeta'), n('b', 'idea', 'Alfa')]);
    const m2 = mapa([n('b', 'idea', 'Alfa'), n('a', 'idea', 'Zeta')]);
    assert.deepEqual(V.hoy(m1, 'x').listas.map((x) => x.title), V.hoy(m2, 'x').listas.map((x) => x.title));
    assert.deepEqual(V.hoy(m1, 'x').listas.map((x) => x.title), ['Alfa', 'Zeta']);
  });

  test('un tablero vacío no rompe nada', () => {
    const h = V.hoy(mapa([]), 'x');
    assert.deepEqual([h.enCurso.length, h.listas.length, h.bloqueadas.length, h.total], [0, 0, 0, 0]);
    assert.deepEqual(V.hoy(null, 'x').total, 0);
  });

  test('una conexión hacia una casilla inexistente no bloquea', () => {
    const m = mapa([n('a', 'idea', 'A')], [{ id: 'e1', from: 'a', to: 'fantasma' }]);
    assert.equal(V.hoy(m, 'x').bloqueadas.length, 0);
  });
});

describe('kanban', () => {
  test('reparte en cuatro columnas fijas y conserva el orden', () => {
    const g = V.agrupar([n('a', 'hecho'), n('b', 'idea'), n('c', 'en-curso'), n('d', 'bloqueado')]);
    assert.deepEqual(Object.keys(g), ['idea', 'en-curso', 'bloqueado', 'hecho']);
    assert.deepEqual(g.idea.map((x) => x.id), ['b']);
    assert.deepEqual(g['en-curso'].map((x) => x.id), ['c']);
  });

  test('un estado desconocido cae en idea en vez de desaparecer', () => {
    const g = V.agrupar([n('a', 'raro')]);
    assert.deepEqual(g.idea.map((x) => x.id), ['a']);
    assert.equal(g.hecho.length, 0);
  });
});

describe('papelera', () => {
  test('borrar guarda la casilla y sus conexiones', () => {
    const m = mapa([n('a', 'idea'), n('b', 'idea')], [{ id: 'e1', from: 'a', to: 'b' }]);
    const r = V.aPapelera(m, ['a'], '2026-12-08');
    assert.deepEqual(r.nodes.map((x) => x.id), ['b']);
    assert.equal(r.edges.length, 0);
    assert.equal(r.trash.length, 1);
    assert.equal(r.trash[0].node.id, 'a');
    assert.equal(r.trash[0].edges.length, 1);
    assert.equal(r.trash[0].deletedAt, '2026-12-08');
  });

  test('restaurar devuelve la casilla y sus conexiones si existen sus extremos', () => {
    const m = mapa([n('a', 'idea'), n('b', 'idea')], [{ id: 'e1', from: 'a', to: 'b' }]);
    const r = V.aPapelera(m, ['a'], '2026-12-08');
    const v = V.restaurar(r, 'a');
    assert.deepEqual(v.nodes.map((x) => x.id).sort(), ['a', 'b']);
    assert.equal(v.edges.length, 1);
    assert.equal(v.trash.length, 0);
    assert.equal(v.recuperadas, 1);
  });

  test('no restaura una conexión cuyo otro extremo también fue borrado', () => {
    const m = mapa([n('a', 'idea'), n('b', 'idea')], [{ id: 'e1', from: 'a', to: 'b' }]);
    const r = V.aPapelera(m, ['a', 'b'], '2026-12-08');
    const v = V.restaurar(r, 'a');
    assert.equal(v.nodes.length, 1);
    assert.equal(v.edges.length, 0);
    assert.equal(v.recuperadas, 0);
    assert.equal(v.trash.length, 1, 'la otra casilla sigue en la papelera');
  });

  test('restaurar algo que no está devuelve null', () => {
    assert.equal(V.restaurar(mapa([]), 'nada'), null);
  });

  test('varias casillas se pueden mandar a la papelera a la vez', () => {
    const m = mapa([n('a', 'idea'), n('b', 'idea'), n('c', 'idea')], [{ id: 'e1', from: 'a', to: 'b' }]);
    const r = V.aPapelera(m, ['a', 'b'], 'x');
    assert.deepEqual(r.nodes.map((x) => x.id), ['c']);
    assert.equal(r.trash.length, 2);
  });
});

describe('historial por casilla', () => {
  test('guarda el estado anterior y no duplica el mismo', () => {
    let h = V.historialAñadir({}, 'a', { title: 'Uno' }, 't1');
    h = V.historialAñadir(h, 'a', { title: 'Uno' }, 't2');
    assert.equal(h.a.length, 1);
    h = V.historialAñadir(h, 'a', { title: 'Dos' }, 't3');
    assert.equal(h.a.length, 2);
    assert.equal(h.a[1].estado.title, 'Dos');
  });

  test('las copias se guardan aparte: cambiar la casilla no altera el historial', () => {
    const estado = { title: 'Original', steps: [{ text: 'x', done: false }] };
    const h = V.historialAñadir({}, 'a', estado, 't1');
    estado.title = 'Cambiado';
    estado.steps[0].done = true;
    assert.equal(h.a[0].estado.title, 'Original');
    assert.equal(h.a[0].estado.steps[0].done, false);
  });

  test('el historial se limita y descarta lo más viejo', () => {
    let h = {};
    for (let i = 0; i < V.MAX_HISTORIAL + 10; i++) h = V.historialAñadir(h, 'a', { title: 'v' + i }, 't' + i);
    assert.equal(h.a.length, V.MAX_HISTORIAL);
    assert.equal(h.a[h.a.length - 1].estado.title, 'v' + (V.MAX_HISTORIAL + 9));
  });

  test('el historial de una casilla se lee de lo más nuevo a lo más viejo', () => {
    let h = V.historialAñadir({}, 'a', { title: 'viejo' }, 't1');
    h = V.historialAñadir(h, 'a', { title: 'nuevo' }, 't2');
    assert.deepEqual(V.historialDe(h, 'a').map((x) => x.estado.title), ['nuevo', 'viejo']);
    assert.deepEqual(V.historialDe(h, 'otra'), []);
  });
});

describe('integración con las otras partes', () => {
  test('el navegador carga las vistas antes que el tablero', async () => {
    const { readFileSync } = await import('node:fs');
    const html = readFileSync(join(root, 'index.html'), 'utf8');
    const iVistas = html.indexOf('src="vistas.js"');
    const iBoard = html.indexOf('src="board.js"');
    assert.ok(iVistas > 0, 'index.html no carga vistas.js');
    assert.ok(iVistas < iBoard, 'vistas.js debe cargarse antes que board.js');
  });

  test('el tablero conserva la papelera y el historial al validarse', async () => {
    const { validateRoute } = require('../analyze.js');
    const m = mapa([n('a', 'idea')]);
    m.trash = [{ node: n('z', 'idea'), deletedAt: '2026-12-08', edges: [] }];
    const v = validateRoute(m);
    assert.equal(v.ok, true, JSON.stringify(v.problems));
  });
});

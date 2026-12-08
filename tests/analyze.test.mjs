import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const { analyzeRoute, validateRoute, layoutLevels, VERSION } = require('../analyze.js');

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const boardDir = join(root, 'boards');

/** Mapa mínimo válido, para construir casos encima. */
function board(nodes = [], edges = []) {
  return { format: 'trail/1', key: 'test-board', title: 'Banco de prueba', nodes, edges };
}

function node(id, extra = {}) {
  return { id, type: 'task', status: 'idea', progress: null, title: `C-${id}`, ...extra };
}

/** Las listas del análisis son de objetos {id, title, ...}; comparamos por id. */
const ids = (list) => list.map((item) => item.id).sort();

describe('validateRoute', () => {
  test('acepta un mapa mínimo válido', () => {
    assert.equal(validateRoute(board()).ok, true);
  });

  test('rechaza un formato distinto de trail/1', () => {
    const result = validateRoute({ ...board(), format: 'ruta/1' });
    assert.equal(result.ok, false);
    assert.ok(result.problems.some((p) => p.includes('format')));
  });

  test('rechaza ids duplicados', () => {
    const result = validateRoute(board([node('a'), node('a')]));
    assert.equal(result.ok, false);
    assert.ok(result.problems.some((p) => p.toLowerCase().includes('duplicad')));
  });

  test('rechaza una arista hacia una casilla inexistente', () => {
    const result = validateRoute(board([node('a')], [{ id: 'e1', from: 'a', to: 'fantasma' }]));
    assert.equal(result.ok, false);
  });

  test('rechaza status y type fuera de catálogo', () => {
    const result = validateRoute(board([node('a', { status: 'archivado', type: 'epic' })]));
    assert.equal(result.ok, false);
    assert.ok(result.problems.length >= 2);
  });

  test('rechaza progress fuera de 0–100', () => {
    assert.equal(validateRoute(board([node('a', { progress: 140 })])).ok, false);
  });
});

describe('analyzeRoute — reglas deterministas', () => {
  test('una casilla que depende de una bloqueada queda bloqueada', () => {
    const model = board(
      [node('a'), node('b', { status: 'bloqueado' })],
      [{ id: 'e1', from: 'a', to: 'b' }],
    );
    const result = analyzeRoute(model);
    assert.deepEqual(ids(result.blocked), ['a', 'b']);
    assert.equal(result.blocked.find((n) => n.id === 'b').reason, 'marcada como bloqueada');
    assert.equal(result.blocked.find((n) => n.id === 'a').reason, 'depende de una casilla bloqueada');
  });

  test('el bloqueo se propaga en cadena (transitivo)', () => {
    const model = board(
      [node('a'), node('b'), node('c', { status: 'bloqueado' })],
      [
        { id: 'e1', from: 'a', to: 'b' },
        { id: 'e2', from: 'b', to: 'c' },
      ],
    );
    assert.deepEqual(ids(analyzeRoute(model).blocked), ['a', 'b', 'c']);
  });

  test('una casilla hecha no aparece en bloqueadas, listas ni en espera', () => {
    const model = board([node('a', { status: 'hecho' }), node('b', { status: 'bloqueado' })], [
      { id: 'e1', from: 'a', to: 'b' },
    ]);
    const result = analyzeRoute(model);
    assert.deepEqual(ids(result.blocked), ['b']);
    assert.deepEqual(ids(result.ready), []);
    assert.deepEqual(ids(result.waiting), []);
  });

  test('sin dependencias pendientes la casilla está lista, no en espera', () => {
    const model = board([node('a'), node('b', { status: 'hecho' })], [{ id: 'e1', from: 'a', to: 'b' }]);
    const result = analyzeRoute(model);
    assert.deepEqual(ids(result.ready), ['a']);
    assert.deepEqual(ids(result.waiting), []);
  });

  test('con una dependencia sin terminar la casilla queda en espera', () => {
    const model = board([node('a'), node('b')], [{ id: 'e1', from: 'a', to: 'b' }]);
    const result = analyzeRoute(model);
    assert.deepEqual(ids(result.waiting), ['a']);
    assert.deepEqual(ids(result.ready), ['b']);
    assert.deepEqual(result.waiting[0].waitsOn, ['C-b']);
  });

  test('una casilla sin conexiones es huérfana', () => {
    const model = board(
      [node('a'), node('b', { status: 'hecho' }), node('sola')],
      [{ id: 'e1', from: 'a', to: 'b' }],
    );
    assert.deepEqual(ids(analyzeRoute(model).orphans), ['sola']);
  });

  test('detecta ciclos sin bloquear el resto del análisis', () => {
    const model = board(
      [node('a'), node('b'), node('c', { status: 'hecho' })],
      [
        { id: 'e1', from: 'a', to: 'b' },
        { id: 'e2', from: 'b', to: 'a' },
        { id: 'e3', from: 'a', to: 'c' },
      ],
    );
    const result = analyzeRoute(model);
    assert.equal(result.cycles.length, 1);
    // El ciclo se devuelve cerrado: repite la casilla de arranque al final.
    assert.equal(result.cycles[0][0], result.cycles[0][result.cycles[0].length - 1]);
    assert.deepEqual([...new Set(result.cycles[0])].sort(), ['C-a', 'C-b']);
    // El análisis sigue: las dos casillas del ciclo quedan en espera, no listas.
    assert.deepEqual(ids(result.waiting), ['a', 'b']);
    assert.deepEqual(ids(result.ready), []);
  });

  test('el próximo paso es la casilla lista de la que más dependen', () => {
    const model = board(
      [node('a'), node('b'), node('c'), node('d', { status: 'hecho' })],
      [
        { id: 'e1', from: 'a', to: 'b' },
        { id: 'e2', from: 'c', to: 'b' },
        { id: 'e3', from: 'b', to: 'd' },
      ],
    );
    const result = analyzeRoute(model);
    assert.equal(result.nextStep.id, 'b');
    assert.match(result.nextStep.reason, /2 casillas dependen de ella/);
  });

  test('en empate gana la primera casilla en el orden del tablero', () => {
    const result = analyzeRoute(board([node('z'), node('y')], []));
    assert.equal(result.nextStep.id, 'z');
    assert.equal(result.nextStep.reason, 'sin dependencias pendientes');
  });

  test('el avance ignora las casillas sin dato y el % hecho cuenta aparte', () => {
    const model = board([
      node('a', { progress: 50 }),
      node('b', { progress: 100, status: 'hecho' }),
      node('c', { progress: null }),
    ]);
    const result = analyzeRoute(model);
    assert.equal(result.progress.mean, 75);
    assert.equal(result.progress.done, 1);
    assert.equal(result.progress.pctDone, 33.3);
  });

  test('es determinista: dos corridas sobre el mismo mapa son idénticas', () => {
    const model = board(
      [node('a'), node('b'), node('c'), node('d', { status: 'bloqueado' })],
      [
        { id: 'e1', from: 'a', to: 'b' },
        { id: 'e2', from: 'b', to: 'd' },
        { id: 'e3', from: 'c', to: 'a' },
      ],
    );
    assert.deepEqual(analyzeRoute(model), analyzeRoute(model));
  });

  test('un formato inválido no rompe el análisis', () => {
    const result = analyzeRoute({ format: 'otro', key: 'x', title: 'x', nodes: [], edges: [] });
    assert.equal(result.ok, false);
    assert.ok(Array.isArray(result.blocked));
    assert.ok(Array.isArray(result.problems));
  });
});

describe('layoutLevels', () => {
  test('pone a la izquierda las casillas de las que no depende nadie y crece con las dependencias', () => {
    // c depende de b, b depende de a: tres columnas, la base a la izquierda.
    const model = board([node('a'), node('b'), node('c')], [
      { id: 'e1', from: 'b', to: 'a', label: '' },
      { id: 'e2', from: 'c', to: 'b', label: '' }
    ]);
    const { columns, levels, depth } = layoutLevels(model);
    assert.deepEqual(columns, [['a'], ['b'], ['c']]);
    assert.deepEqual(levels, { a: 0, b: 1, c: 2 });
    assert.equal(depth, 3);
  });

  test('usa el camino más largo, no el primero que encuentra', () => {
    // d depende de a (directo) y de c, que depende de b, que depende de a.
    const model = board([node('a'), node('b'), node('c'), node('d')], [
      { id: 'e1', from: 'b', to: 'a', label: '' },
      { id: 'e2', from: 'c', to: 'b', label: '' },
      { id: 'e3', from: 'd', to: 'c', label: '' },
      { id: 'e4', from: 'd', to: 'a', label: '' }
    ]);
    assert.equal(layoutLevels(model).levels.d, 3);
  });

  test('cada dependencia queda en una columna anterior a quien depende de ella', () => {
    const model = board([node('a'), node('b'), node('c'), node('d')], [
      { id: 'e1', from: 'a', to: 'b', label: '' },
      { id: 'e2', from: 'c', to: 'b', label: '' },
      { id: 'e3', from: 'c', to: 'a', label: '' },
      { id: 'e4', from: 'd', to: 'c', label: '' }
    ]);
    const { levels } = layoutLevels(model);
    for (const e of model.edges) {
      assert.ok(levels[e.to] < levels[e.from], `${e.from} debe quedar a la derecha de ${e.to}`);
    }
  });

  test('un ciclo no cuelga el cálculo y se reporta', () => {
    const model = board([node('a'), node('b')], [
      { id: 'e1', from: 'a', to: 'b', label: '' },
      { id: 'e2', from: 'b', to: 'a', label: '' }
    ]);
    const res = layoutLevels(model);
    assert.equal(res.columns.length, 2);
    assert.ok(res.cyclic.length > 0, 'el ciclo debe quedar registrado');
  });

  test('ignora aristas que apuntan a casillas que no existen', () => {
    const model = board([node('a')], [{ id: 'e1', from: 'a', to: 'fantasma', label: '' }]);
    assert.deepEqual(layoutLevels(model).columns, [['a']]);
  });

  test('con un mapa vacío devuelve cero columnas', () => {
    const res = layoutLevels(board());
    assert.deepEqual(res.columns, []);
    assert.equal(res.depth, 0);
  });
});

describe('tableros versionados en boards/', () => {
  const files = readdirSync(boardDir).filter((f) => f.endsWith('.json') && f !== 'index.json');

  test('hay al menos un tablero', () => {
    assert.ok(files.length > 0);
  });

  for (const file of files) {
    test(`${file} es un mapa trail/1 válido y analizable`, () => {
      const model = JSON.parse(readFileSync(join(boardDir, file), 'utf8'));
      assert.equal(model.format, VERSION);

      const validation = validateRoute(model);
      assert.deepEqual(validation.problems, [], `problemas de esquema en ${file}`);

      const result = analyzeRoute(model);
      assert.equal(result.ok, true);
      assert.ok(result.nodes > 0);
      assert.deepEqual(result.cycles, [], `${file} tiene ciclos de dependencia`);
    });
  }
});

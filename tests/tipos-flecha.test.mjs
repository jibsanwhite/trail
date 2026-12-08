// tipos-flecha.test.mjs — Al editar una conexión se puede elegir el tipo de
// interacción de una lista y el texto de la flecha se rellena solo. Reglas:
//   1. El selector existe con sus opciones y está conectado en board.js.
//   2. Elegir una opción escribe la etiqueta; el texto sigue siendo editable.
//   3. La etiqueta es solo texto: el formato trail/1 y el análisis no cambian.
//   4. La guía lo explica.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');
const { validateRoute, analyzeRoute } = require('../analyze.js');

const html = read('index.html');
const board = read('board.js');
const guide = read('guide.md');
const cfg = JSON.parse(read('config.json'));

const PRESETS = ['depende de', 'bloquea', 'siguiente ciclo', 'prerrequisito', 'deriva de', 'completa'];

const node = (id, extra = {}) => ({
  id,
  title: 'Casilla ' + id,
  type: 'task',
  status: 'idea',
  notes: '',
  owner: '',
  progress: null,
  links: [],
  x: 0,
  y: 0,
  ...extra
});

describe('selector del tipo de interacción', () => {
  test('el diálogo de conexión tiene el selector y las opciones', () => {
    assert.ok(html.includes('id="edgeTypeSelect"'), 'index.html no tiene el selector de tipo de interacción');
    for (const label of PRESETS) {
      assert.ok(
        html.includes(`<option value="${label}">`),
        `falta la opción «${label}» en el selector`
      );
    }
  });

  test('el selector permite una etiqueta libre', () => {
    assert.ok(html.includes('<option value="">'), 'no hay opción para escribir una etiqueta propia');
    assert.ok(html.includes('id="edgeLabel"'), 'falta el campo de texto de la flecha');
  });

  test('elegir un tipo escribe el texto y abrir la flecha lo reconstruye', () => {
    assert.ok(board.includes('function syncEdgeType('), 'board.js no sincroniza el selector con la etiqueta');
    assert.ok(/\$\('edgeTypeSelect'\)\.onchange/.test(board), 'el selector no está conectado');
    assert.ok(board.includes("if(v)$('edgeLabel').value=v"), 'elegir un tipo no rellena el texto');
    assert.ok(board.includes('syncEdgeType(e.label)'), 'al abrir una flecha no se marca su tipo');
  });

  test('la etiqueta no altera el formato ni el análisis', () => {
    const m = {
      format: 'trail/1',
      key: 'prueba',
      title: 'Mapa',
      nodes: [node('a', { status: 'hecho', progress: 100 }), node('b')],
      edges: [{ id: 'e1', from: 'b', to: 'a', label: 'prerrequisito' }]
    };
    assert.equal(validateRoute(m).ok, true);
    const a = analyzeRoute(m);
    // b depende de a (hecha) → b queda lista, independientemente del texto.
    assert.ok(a.ready.some((n) => n.id === 'b'));
  });

  test('el texto de la flecha es libre y no se valida contra el catálogo', () => {
    const m = {
      format: 'trail/1',
      key: 'prueba',
      title: 'Mapa',
      nodes: [node('a'), node('b')],
      edges: [{ id: 'e1', from: 'b', to: 'a', label: 'lo que yo quiera' }]
    };
    assert.equal(validateRoute(m).ok, true);
  });

  test('la guía explica el selector y los tipos', () => {
    assert.ok(/Tipo de interacción/i.test(guide), 'guide.md no menciona el tipo de interacción');
    for (const label of PRESETS) {
      assert.ok(guide.includes(label), `guide.md no lista «${label}»`);
    }
  });

  test('la funcionalidad se declara en config.json', () => {
    assert.ok(
      cfg.features.some((f) => f.id === 'tipo-interaccion'),
      'config.json no declara la funcionalidad tipo-interaccion'
    );
  });
});

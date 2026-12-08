// subpasos.test.mjs — Los subpasos viven dentro de la casilla y se guardan con
// ella. Reglas que se prueban aquí:
//   1. El formato trail/1 los valida (o los rechaza) sin romper mapas sin ellos.
//   2. El diagnóstico local los mira y la pregunta para la IA los incluye.
//   3. La ventana de la casilla los edita y la pizarra los puede ocultar.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');
const { validateRoute } = require('../analyze.js');
const assist = require('../assist.js');

const guide = read('guide.md');
const focusHtml = read('focus.html');
const focusJs = read('focus.js');
const focusCss = read('focus.css');
const board = read('board.js');
const html = read('index.html');

const node = (id, extra = {}) => ({
  id,
  title: 'Casilla ' + id,
  type: 'task',
  status: 'idea',
  notes: 'Terminado cuando la prueba pasa.',
  owner: 'D.J.',
  progress: null,
  links: [],
  x: 0,
  y: 0,
  ...extra
});
const map = (nodes, edges = []) => ({ format: 'trail/1', key: 'prueba', title: 'Mapa', nodes, edges });

describe('formato trail/1 — steps', () => {
  test('un mapa sin subpasos sigue siendo válido', () => {
    assert.equal(validateRoute(map([node('a')])).ok, true);
  });

  test('acepta una lista de subpasos bien formada', () => {
    const m = map([node('a', { steps: [{ text: 'Primero esto', done: true }, { text: 'Después aquello', done: false }] })]);
    assert.deepEqual(validateRoute(m).problems, []);
  });

  test('rechaza done que no es booleano y texto vacío', () => {
    const m = map([node('a', { steps: [{ text: '   ', done: false }, { text: 'Vale', done: 'sí' }] })]);
    const problems = validateRoute(m).problems.join(' | ');
    assert.match(problems, /paso\[0\] sin texto/);
    assert.match(problems, /done debe ser true o false/);
  });

  test('rechaza steps que no es una lista', () => {
    const m = map([node('a', { steps: 'uno, dos' })]);
    assert.match(validateRoute(m).problems.join(' | '), /steps debe ser una lista/);
  });
});

describe('diagnóstico — subpasos y estado', () => {
  test('todos los subpasos hechos con la casilla abierta pide cerrarla', () => {
    const m = map([node('a', { status: 'en-curso', steps: [{ text: 'Uno', done: true }, { text: 'Dos', done: true }] }), node('b', { status: 'hecho' })], [{ id: 'e1', from: 'a', to: 'b', label: '' }]);
    const r = assist.inspectNode(m, 'a');
    assert.ok(r.findings.some((f) => /subpasos están marcados/.test(f.text)));
    assert.ok(r.suggestions.some((s) => /Marcar la casilla como «Hecho»/.test(s)));
  });

  test('cerrada con subpasos pendientes es una incoherencia', () => {
    const m = map([node('a', { status: 'hecho', progress: 100, steps: [{ text: 'Uno', done: true }, { text: 'Dos', done: false }] })]);
    const r = assist.inspectNode(m, 'a');
    assert.ok(r.findings.some((f) => /quedan 1 subpaso/.test(f.text)));
  });

  test('la pregunta para la IA lleva los subpasos marcados', () => {
    const m = map([node('a', { steps: [{ text: 'Instalar', done: true }, { text: 'Probar', done: false }] })]);
    const p = assist.promptForNode(m, 'a');
    assert.match(p, /- Subpasos: \[x\] Instalar; \[ \] Probar/);
  });

  test('sin subpasos la pregunta no inventa la línea', () => {
    const p = assist.promptForNode(map([node('a')]), 'a');
    assert.ok(!/Subpasos/.test(p));
  });
});

describe('la ventana de la casilla edita los subpasos', () => {
  test('focus.html tiene la lista, el campo y el botón de añadir', () => {
    for (const id of ['fStepsList', 'fStepsCount', 'fStepsFill', 'fStepInput', 'fStepAdd', 'fStepUseProgress']) {
      assert.ok(focusHtml.includes('id="' + id + '"'), 'falta #' + id + ' en focus.html');
    }
  });

  test('focus.js pinta, añade y guarda los subpasos con la casilla', () => {
    assert.ok(focusJs.includes('function renderSteps('), 'focus.js no pinta los subpasos');
    assert.ok(focusJs.includes('function addStep('), 'focus.js no añade subpasos');
    assert.ok(focusJs.includes('draftSteps'), 'focus.js no lleva el borrador de subpasos');
    assert.ok(/steps\s*\n?\s*\}/.test(focusJs) || focusJs.includes('steps:'), 'collect() no devuelve steps');
  });

  test('focus.css da estilo a la lista de subpasos', () => {
    assert.ok(focusCss.includes('.focusStepsList'), 'focus.css no estiliza la lista');
    assert.ok(focusCss.includes('.focusStep.done'), 'focus.css no marca los subpasos hechos');
  });
});

describe('la pizarra puede ocultarlos', () => {
  test('index.html tiene el botón de ver u ocultar subpasos', () => {
    assert.ok(html.includes('id="stepsToggle"'), 'falta el botón de subpasos en la barra');
  });

  test('board.js recuerda la preferencia y los pinta solo si se piden', () => {
    assert.ok(board.includes('STEPS_KEY'), 'board.js no recuerda la preferencia por tablero');
    assert.ok(board.includes('function toggleSteps('), 'board.js no tiene toggleSteps');
    assert.ok(board.includes("el('div','cardSteps')") || board.includes("'cardSteps'"), 'board.js no pinta el bloque de subpasos');
    assert.ok(board.includes('showSteps'), 'board.js no consulta la preferencia al pintar');
  });

  test('el menú de la casilla ofrece ver los subpasos cuando los tiene', () => {
    assert.ok(/subpaso/.test(board), 'board.js no menciona los subpasos en el menú');
  });

  test('la guía explica los subpasos y su botón', () => {
    assert.ok(/subpasos/i.test(guide), 'guide.md no menciona los subpasos');
    assert.ok(/Ver subpasos/i.test(guide), 'guide.md no explica el botón de ver subpasos');
  });
});

// assist.test.mjs — El diagnóstico de una casilla es cálculo local, así que se prueba.
// Regla: ningún hallazgo puede salir de la nada; cada uno tiene que poder
// rastrearse a un dato del mapa. Y nada de red: el módulo no hace fetch.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');
const assist = require('../assist.js');
const focusHtml = read('focus.html');
const focusJs = read('focus.js');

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

const map = (nodes, edges = []) => ({ format: 'trail/1', key: 'prueba', title: 'Mapa de prueba', nodes, edges });

describe('inspectNode — hallazgos', () => {
  test('una casilla vacía arrastra avisos y una madurez baja', () => {
    const m = map([node('a'), node('b', { id: 'b' })], [{ id: 'e1', from: 'b', to: 'a', label: '' }]);
    const r = assist.inspectNode(m, 'a');
    assert.ok(r.ok);
    assert.ok(r.score < 40, 'esperaba madurez baja y vino ' + r.score);
    const texts = r.findings.map((f) => f.text).join(' | ');
    assert.match(texts, /Sin notas/);
    assert.match(texts, /Sin responsable/);
  });

  test('una casilla completa llega a 100 y sin avisos de datos', () => {
    const m = map([
      node('a', { notes: 'Terminado cuando el test pasa en verde.', owner: 'D.J.', progress: 60, status: 'en-curso', links: ['https://example.org/x'] }),
      node('b', { id: 'b' })
    ], [{ id: 'e1', from: 'a', to: 'b', label: '' }]);
    const r = assist.inspectNode(m, 'a');
    assert.equal(r.score, 100);
    assert.ok(!r.findings.some((f) => /Sin notas|Sin responsable/.test(f.text)));
  });

  test('hecha con avance incompleto es una incoherencia', () => {
    const m = map([node('a', { status: 'hecho', progress: 60 })]);
    const r = assist.inspectNode(m, 'a');
    assert.ok(r.findings.some((f) => /hecha pero el avance es 60%/.test(f.text)));
  });

  test('una casilla sin conexiones se reporta como huérfana', () => {
    const m = map([node('a'), node('b', { id: 'b' })]);
    const r = assist.inspectNode(m, 'a');
    assert.ok(r.findings.some((f) => /huérfana/.test(f.text)));
  });

  test('un requisito bloqueado por debajo frena la casilla', () => {
    const m = map([
      node('a'),
      node('b', { id: 'b', status: 'bloqueado' })
    ], [{ id: 'e1', from: 'a', to: 'b', label: '' }]);
    const r = assist.inspectNode(m, 'a');
    assert.ok(r.findings.some((f) => /están bloqueados/.test(f.text)));
  });

  test('detecta títulos casi idénticos sin importar acentos ni mayúsculas', () => {
    const m = map([
      node('a', { title: 'Cerrar la versión 0.9' }),
      node('b', { id: 'b', title: 'cerrar  LA version 0.9' })
    ]);
    const r = assist.inspectNode(m, 'a');
    assert.ok(r.findings.some((f) => /título casi idéntico/.test(f.text)));
  });

  test('una casilla dentro de un ciclo lo dice', () => {
    const m = map([node('a'), node('b', { id: 'b' })], [
      { id: 'e1', from: 'a', to: 'b', label: '' },
      { id: 'e2', from: 'b', to: 'a', label: '' }
    ]);
    const r = assist.inspectNode(m, 'a');
    assert.ok(r.findings.some((f) => /ciclo de dependencias/.test(f.text)));
  });

  test('siempre propone al menos una acción', () => {
    const m = map([node('a'), node('b', { id: 'b', status: 'hecho' })], [{ id: 'e1', from: 'a', to: 'b', label: '' }]);
    const r = assist.inspectNode(m, 'a');
    assert.ok(r.suggestions.length >= 1);
  });

  test('una casilla inexistente devuelve null, no un diagnóstico inventado', () => {
    const m = map([node('a')]);
    assert.equal(assist.inspectNode(m, 'fantasma'), null);
  });

  test('es determinista: dos pasadas dan lo mismo', () => {
    const m = map([node('a'), node('b', { id: 'b', status: 'bloqueado' })], [{ id: 'e1', from: 'a', to: 'b', label: '' }]);
    assert.deepEqual(assist.inspectNode(m, 'a'), assist.inspectNode(m, 'a'));
  });
});

describe('promptForNode — pregunta para la IA', () => {
  test('incluye los datos reales de la casilla y del grafo', () => {
    const m = map([
      node('a', { title: 'Cerrar 0.9', notes: 'Falta el changelog', owner: 'D.J.' }),
      node('b', { id: 'b', title: 'Tests en verde', status: 'hecho' })
    ], [{ id: 'e1', from: 'a', to: 'b', label: '' }]);
    const p = assist.promptForNode(m, 'a');
    assert.match(p, /Cerrar 0\.9/);
    assert.match(p, /Falta el changelog/);
    assert.match(p, /Tests en verde \(Hecho\)/);
    assert.match(p, /Sin inventar datos/);
  });

  test('sin datos no se inventa texto: devuelve cadena vacía', () => {
    assert.equal(assist.promptForNode(map([node('a')]), 'fantasma'), '');
  });
});

describe('la ventana de la casilla expone las acciones', () => {
  test('focus.html tiene los botones de analizar, duplicar y eliminar', () => {
    for (const id of ['analyzeNode', 'duplicateNode', 'deleteNode', 'copyPrompt', 'focusAssist']) {
      assert.ok(focusHtml.includes('id="' + id + '"'), 'falta #' + id + ' en focus.html');
    }
  });

  test('focus.html carga asist.js antes de focus.js', () => {
    assert.ok(focusHtml.indexOf('assist.js') < focusHtml.indexOf('focus.js'));
  });

  test('focus.js no llama a ninguna IA ni servicio externo', () => {
    const withoutNs = focusJs
      .replace(/http:\/\/www\.w3\.org\/2000\/svg/g, '')
      .replace(/\[\s*'http:'\s*,\s*'https:'\s*\]/g, '')
      .replace(/s='https:\/\/'\+s/g, '');
    assert.ok(!/https?:\/\//.test(withoutNs), 'focus.js no debe contener URLs remotas');
    assert.ok(!/api[_-]?key/i.test(focusJs), 'focus.js no debe manejar claves');
  });
});

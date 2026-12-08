// procesos.test.mjs — El análisis debe reconocer un procedimiento repetitivo
// y pedir el proceso también en el prompt para la IA.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const assist = require('../assist.js');

function mapa(nodes) {
  return { format: 'trail/1', key: 'prueba', title: 'Prueba', nodes, edges: [] };
}
function nodo(extra = {}) {
  return {
    id: 'a', type: 'task', status: 'en-curso', progress: 40,
    title: 'Cierre de caja', notes: '', owner: 'Ana', links: [], x: 0, y: 0, ...extra,
  };
}

describe('casilla que se repite', () => {
  test('detecta la repetición por la palabra y por los subpasos', () => {
    const m = mapa([nodo({
      notes: 'Se hace cada día antes de irse',
      steps: [{ text: 'Contar', done: false }, { text: 'Registrar', done: true }, { text: 'Publicar', done: false }],
    })]);
    const r = assist.inspectNode(m, 'a');
    assert.equal(r.repetitive.si, true);
    assert.ok(r.repetitive.motivos.length >= 1);
  });

  test('una casilla de una sola vez no se marca como proceso', () => {
    const m = mapa([nodo({ title: 'Diseñar el logo', notes: 'Una vez, para la marca', steps: [] })]);
    const r = assist.inspectNode(m, 'a');
    assert.equal(r.repetitive.si, false);
  });

  test('la sugerencia de guardar como proceso aparece solo cuando aplica', () => {
    const si = assist.inspectNode(mapa([nodo({ notes: 'rutina semanal' })]), 'a');
    assert.ok(si.suggestions.some((s) => /Guardar como proceso/.test(s)));
    const no = assist.inspectNode(mapa([nodo({ title: 'Comprar dominio', notes: 'una sola vez' })]), 'a');
    assert.ok(!no.suggestions.some((s) => /Guardar como proceso/.test(s)));
  });

  test('el prompt pide el proceso cuando la casilla se repite', () => {
    const r = assist.inspectNode(mapa([nodo({ notes: 'cada lunes' })]), 'a');
    assert.match(r.prompt, /Se repite: sí/);
    assert.match(r.prompt, /proceso reutilizable/i);
    assert.match(r.prompt, /4\) el proceso reutilizable/);
  });

  test('el prompt no menciona procesos en una casilla de una sola vez', () => {
    const r = assist.inspectNode(mapa([nodo({ title: 'Comprar dominio', notes: 'una vez' })]), 'a');
    assert.ok(!/Se repite: sí/.test(r.prompt));
    assert.ok(!/4\) el proceso reutilizable/.test(r.prompt));
  });
});

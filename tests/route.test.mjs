// route.test.mjs — camino al futuro sobre el grafo de dependencias.
//
// Regla: proyectar no adivina ni usa IA. Dado el grafo, el resultado es
// siempre el mismo: requisitos en orden, camino crítico, desbloqueos y
// siguiente paso concreto.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { projectPath } = require('../analyze.js');

function node(id, status, title) {
  return { id, type: 'task', status, progress: status === 'hecho' ? 100 : null, title: title || id, notes: '', owner: '', links: [], x: 0, y: 0 };
}
function edge(from, to) {
  return { id: 'e-' + from + '-' + to, from, to, label: '' };
}

// A → base · B depende de A · C depende de B · D base · E depende de C y D · F depende de E
function sample() {
  return {
    format: 'trail/1',
    key: 'prueba',
    title: 'Prueba',
    nodes: [
      node('a', 'hecho', 'Base A'),
      node('b', 'en-curso', 'Paso B'),
      node('c', 'idea', 'Paso C'),
      node('d', 'idea', 'Base D'),
      node('e', 'idea', 'Meta E'),
      node('f', 'idea', 'Después F')
    ],
    edges: [edge('b', 'a'), edge('c', 'b'), edge('e', 'c'), edge('e', 'd'), edge('f', 'e')]
  };
}

describe('projectPath — camino al futuro', () => {
  test('lista los requisitos de la base hacia arriba', () => {
    const p = projectPath(sample(), 'e');
    assert.equal(p.ok, true);
    assert.deepEqual(p.prerequisites.map((n) => n.id), ['a', 'd', 'b', 'c']);
  });

  test('marca el camino crítico más largo, no el primero que encuentra', () => {
    const p = projectPath(sample(), 'e');
    assert.deepEqual(p.criticalPath.map((n) => n.id), ['a', 'b', 'c', 'e']);
    assert.equal(p.stats.steps, 3);
  });

  test('el siguiente paso es un requisito pendiente ya desbloqueado', () => {
    const p = projectPath(sample(), 'e');
    assert.equal(p.nextAction.id, 'd', 'A está hecha y D no depende de nada');
  });

  test('el siguiente paso avanza cuando se completa el anterior', () => {
    const model = sample();
    model.nodes.find((n) => n.id === 'd').status = 'hecho';
    const p = projectPath(model, 'e');
    assert.equal(p.nextAction.id, 'b');
  });

  test('lista lo que se desbloquea después, por cercanía', () => {
    const p = projectPath(sample(), 'e');
    assert.deepEqual(p.unlocks.map((n) => n.id), ['f']);
    assert.equal(p.unlocks[0].depth, 1);
    assert.deepEqual(projectPath(sample(), 'c').unlocks.map((n) => n.id), ['e', 'f']);
  });

  test('cuenta hechas, pendientes y bloqueadas entre los requisitos', () => {
    const model = sample();
    model.nodes.find((n) => n.id === 'c').status = 'bloqueado';
    const p = projectPath(model, 'e');
    assert.equal(p.stats.prerequisites, 4);
    assert.equal(p.stats.done, 1);
    assert.equal(p.stats.blocked, 1);
    assert.equal(p.stats.pending, 3);
  });

  test('una casilla sin dependencias no tiene requisitos', () => {
    const p = projectPath(sample(), 'a');
    assert.deepEqual(p.prerequisites, []);
    assert.deepEqual(p.criticalPath.map((n) => n.id), ['a']);
    assert.equal(p.nextAction, null);
  });

  test('una casilla que no existe devuelve error, no una proyección falsa', () => {
    const p = projectPath(sample(), 'zzz');
    assert.equal(p.ok, false);
    assert.match(p.error, /no encontrada/);
  });

  test('un ciclo no cuelga el cálculo y se avisa', () => {
    const model = sample();
    model.edges.push(edge('a', 'e'));
    const p = projectPath(model, 'e');
    assert.equal(p.ok, true);
    assert.ok(p.warnings.length >= 1);
    assert.ok(p.criticalPath.length >= 1);
  });

  test('es determinista: dos corridas dan lo mismo', () => {
    assert.deepEqual(projectPath(sample(), 'e'), projectPath(sample(), 'e'));
  });
});

// procesos-mundo.test.mjs — Procesos de sectores muy distintos.
//
// Trail no debe encasillarse en un negocio: un proceso vale igual para una
// panadería, un taller, una clínica o una publicación de software. Esta prueba
// carga 40 procedimientos reales de sectores variados y comprueba que todos
// encajan en el formato y que se pueden aplicar a una casilla sin romperla.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const { validateRoute } = require('../analyze.js');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const fixture = JSON.parse(readFileSync(join(root, 'tests', 'fixtures', 'procesos-mundo.json'), 'utf8'));
const procesos = fixture.procesos;

/** Aplana un proceso igual que la aplicación: fases en orden, pasos en orden. */
function aplanar(pr) {
  const out = [];
  for (const fase of pr.phases) for (const st of fase.steps) out.push({ texto: st.text, check: !!st.check, fase: fase.name });
  return out;
}

/** Construye una casilla con el proceso aplicado, como hace la web. */
function casillaConProceso(pr) {
  return {
    id: 'n1', type: 'task', status: 'en-curso', progress: 10,
    title: 'Ejecución de: ' + pr.title, notes: '', owner: '', links: [],
    x: 0, y: 0,
    proc: { key: pr.key, updated: '2026-12-08' },
    steps: aplanar(pr).map((p) => ({ text: p.texto, done: false, ...(p.check ? { check: true } : {}) })),
  };
}

describe('procesos del mundo', () => {
  test('hay una muestra amplia y de sectores distintos', () => {
    assert.ok(procesos.length >= 30 && procesos.length <= 50, 'se esperaban entre 30 y 50 procesos, hay ' + procesos.length);
    const claves = new Set(procesos.map((p) => p.key));
    assert.equal(claves.size, procesos.length, 'hay claves repetidas');
  });

  test('todos cumplen el formato trail/proceso/2', () => {
    for (const pr of procesos) {
      assert.equal(pr.format, 'trail/proceso/2', pr.key);
      assert.match(pr.key, /^[a-z0-9-]{2,64}$/, pr.key);
      assert.ok(pr.title && typeof pr.title === 'string', pr.key + ' sin título');
      assert.ok(Array.isArray(pr.phases) && pr.phases.length >= 1, pr.key + ' sin fases');
      assert.ok(pr.input && pr.input.length > 5, pr.key + ' sin entrada');
      assert.ok(pr.output && pr.output.length > 5, pr.key + ' sin salida');
      // Un proceso es el estándar: no tiene estado ni avance propios.
      assert.equal(pr.status, undefined, pr.key + ' no debe tener status');
      assert.equal(pr.progress, undefined, pr.key + ' no debe tener progress');
    }
  });

  test('cada fase tiene nombre y pasos con texto', () => {
    for (const pr of procesos) {
      for (const fase of pr.phases) {
        assert.ok(typeof fase.name === 'string' && fase.name.trim(), pr.key + ': fase sin nombre');
        assert.ok(Array.isArray(fase.steps) && fase.steps.length >= 1, pr.key + ' / ' + fase.name + ': fase sin pasos');
        for (const st of fase.steps) {
          assert.equal(typeof st.text, 'string', pr.key + ': paso sin texto');
          assert.ok(st.text.trim().length >= 5, pr.key + ': paso demasiado corto (' + st.text + ')');
          assert.equal(typeof st.check, 'boolean', pr.key + ': check debe ser booleano');
        }
      }
    }
  });

  test('todo proceso declara al menos una comprobación de calidad', () => {
    for (const pr of procesos) {
      const checks = aplanar(pr).filter((p) => p.check);
      assert.ok(checks.length >= 1, pr.key + ' no tiene ninguna comprobación: no se podría saber cuándo está bien hecho');
    }
  });

  test('al aplicarse a una casilla el mapa sigue siendo válido', () => {
    for (const pr of procesos) {
      const mapa = {
        format: 'trail/1', key: 'prueba', title: 'Prueba',
        nodes: [casillaConProceso(pr)], edges: [],
      };
      const v = validateRoute(mapa);
      assert.deepEqual(v.problems, [], pr.key + ' rompe la validación al aplicarse');
    }
  });

  test('el orden de las fases se conserva al copiar los pasos', () => {
    for (const pr of procesos) {
      const plano = aplanar(pr);
      const enCasilla = casillaConProceso(pr).steps.map((s) => s.text);
      assert.deepEqual(enCasilla, plano.map((p) => p.texto), pr.key + ' desordena los pasos');
      // La primera comprobación del proceso sigue marcada como comprobación.
      const primerCheck = plano.findIndex((p) => p.check);
      if (primerCheck >= 0) {
        assert.equal(casillaConProceso(pr).steps[primerCheck].check, true, pr.key + ' pierde la marca de comprobación');
      }
    }
  });

  test('las claves de proceso sirven como vínculo proc de una casilla', () => {
    for (const pr of procesos) {
      const mapa = { format: 'trail/1', key: 'prueba', title: 'Prueba', nodes: [casillaConProceso(pr)], edges: [] };
      assert.equal(validateRoute(mapa).ok, true, pr.key + ': el vínculo proc no pasa la validación');
    }
  });
});

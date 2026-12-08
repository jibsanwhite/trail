import test from 'node:test';
import assert from 'node:assert';
import { proyectarCamino } from '../route.js';

test('proyectarCamino calcula correctamente los prerrequisitos', () => {
  const casillas = [
    { id: 'p01', depende_de: [] },
    { id: 'p02', depende_de: ['p01'] },
    { id: 'p03', depende_de: ['p02'] }
  ];

  const resultado = proyectarCamino(casillas, 'p03');
  assert.strictEqual(resultado.total_pasos, 3);
  assert.strictEqual(resultado.camino_previo[0].id, 'p01');
  assert.strictEqual(resultado.camino_previo[1].id, 'p02');
  assert.strictEqual(resultado.camino_previo[2].id, 'p03');
});

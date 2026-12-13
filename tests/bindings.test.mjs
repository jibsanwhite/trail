// bindings.test.mjs — toda referencia directa del guion debe existir en el HTML.
//
// Regla: `$('x').onclick = …` sobre un elemento que no está en index.html lanza
// TypeError al cargar y deja sin ejecutar TODO lo que venga después (carga del
// tablero incluida). El síntoma es una pizarra vacía con «Proyecto de ejemplo».
// Las referencias van siempre guardadas con `if($('x'))` o `$('x')?.`.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');
const js = readFileSync(join(root, 'board.js'), 'utf8');
const focus = readFileSync(join(root, 'focus.html'), 'utf8');

const idsDe = (fuente) => new Set([...fuente.matchAll(/id="([\w-]+)"/g)].map((m) => m[1]));
const ids = idsDe(html);
idsDe(focus).forEach((i) => ids.add(i));

describe('referencias del guion', () => {
  test('ningún $("id") directo apunta a un elemento que no existe', () => {
    const faltan = new Set();
    // $('x').propiedad — sin '?' ni guarda delante: si 'x' no existe, revienta.
    const re = /(?<![?.\w])\$\('([\w-]+)'\)\.(?!\?)/g;
    for (const m of js.matchAll(re)) {
      const id = m[1];
      const antes = js.slice(Math.max(0, m.index - 60), m.index);
      const guardado = antes.endsWith("if($('" + id + "'))") || antes.endsWith("if ($('" + id + "'))");
      if (guardado) continue; // ya va guardado
      if (!ids.has(id)) faltan.add(id);
    }
    assert.deepEqual([...faltan], [], `el guion toca ids que no están en el HTML: ${[...faltan].join(', ')}`);
  });

  test('los botones de vista del menú existen y su vista está soportada', () => {
    const VISTA = {
      Today: 'hoy', Board: 'board', Table: 'table', Kanban: 'kanban', Curso: 'curso',
      Roadmap: 'roadmap', Arbol: 'arbol', Zonas: 'zonas', Ramas: 'ramas', Processes: 'processes',
    };
    const botones = [...html.matchAll(/id="view([A-Z][A-Za-z]+)"/g)].map((m) => m[1]);
    assert.ok(botones.length >= 6, 'el menú de vistas se quedó corto');
    const faltan = botones.filter((b) => {
      const v = VISTA[b];
      return !v || !new RegExp("'" + v + "'").test(js);
    });
    assert.deepEqual(faltan, [], 'vistas del menú sin lógica en board.js: ' + faltan.join(', '));
  });

  test('la guía no es una vista del menú: tiene su botón en la cabecera', () => {
    assert.ok(!/id="viewGuide"/.test(html), 'la Guía no debería estar en el menú de vistas');
    assert.ok(/id="guiaBtn"/.test(html), 'falta el botón Guía de la cabecera');
    assert.ok(/guiaBtn'\)\)\$\('guiaBtn'\)\.onclick=\(\)=>switchView\('guide'\)/.test(js)
      || /\$\('guiaBtn'\)\.onclick=\(\)=>switchView\('guide'\)/.test(js), 'el botón Guía no abre la vista guide');
  });
});

// ventana-nueva.test.mjs — Abrir una casilla en su ventana nueva sin perderse
// por el camino. Reglas que se prueban aquí:
//   1. El panel de edición de la pizarra lleva el botón en su misma cabecera.
//   2. Ese botón guarda lo escrito y abre la ventana de esa casilla.
//   3. En la tabla, el botón va en la misma línea del título de cada fila.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');

const html = read('index.html');
const board = read('board.js');
const css = read('style.css');
const guide = read('guide.md');

describe('el panel de edición abre la ventana de la casilla', () => {
  test('index.html pone el botón en la cabecera del editor, junto a Cerrar', () => {
    const head = html.match(/<div class="dialogTitle"><h2 id="editTitle">[\s\S]*?<\/div>/);
    assert.ok(head, 'no se encontró la cabecera del editor');
    assert.match(head[0], /id="openFocusFromEditor"/);
    assert.match(head[0], /data-close="editor"/);
    assert.ok(
      head[0].indexOf('openFocusFromEditor') < head[0].indexOf('data-close="editor"'),
      'el botón tiene que ir antes de la ✕ de cerrar'
    );
  });

  test('solo aparece al editar una casilla que ya existe', () => {
    assert.match(board, /\$\('openFocusFromEditor'\)\.hidden=!editing/);
  });

  test('guarda el borrador antes de abrir y usa la casilla guardada', () => {
    assert.match(board, /\$\('openFocusFromEditor'\)\.onclick=\(\)=>\{const n=commitDraft\(\);if\(n\)openFocus\(n\.id\)\}/);
  });
});

describe('la tabla también abre en ventana nueva', () => {
  test('cada fila lleva el botón en la misma línea del título', () => {
    assert.match(board, /titleRow=el\('div','tdTitleRow'\)/);
    assert.match(board, /const fo=el\('button','tableFocus'\)/);
    assert.match(board, /titleRow\.append\(b,fo\)/);
    assert.match(board, /fo\.onclick=\(\)=>openFocus\(n\.id\)/);
  });

  test('el botón se anuncia y no queda diminuto en el móvil', () => {
    assert.match(board, /Abrir '\+n\.title\+' en una ventana nueva/);
    assert.match(css, /\.tdTitleRow\{display:flex/);
    assert.match(css, /\.tableFocus\{width:28px;height:28px/);
  });
});

test('la guía explica el botón en el editor y en la tabla', () => {
  assert.match(guide, /En la cabecera del editor, junto al título \*\*Editar casilla\*\*/);
  assert.match(guide, /A la derecha del título, el botón de \*\*expandir\*\*/);
});

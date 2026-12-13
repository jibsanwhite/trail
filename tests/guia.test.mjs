// guia.test.mjs — La guía forma parte del producto, así que se prueba.
//
// Regla: si una función existe pero guide.md no la menciona, la prueba falla.
// Eso es lo que hace que la guía se actualice sola con cada mejora: no se puede
// publicar una versión con herramientas nuevas sin documentarlas.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(join(root, rel), 'utf8');
const guide = read('guide.md');
const html = read('index.html');
const board = read('board.js');
const server = read('mcp-core.mjs');
const pkg = JSON.parse(read('package.json'));
const cfg = JSON.parse(read('config.json'));

describe('guía integrada', () => {
  test('config.json y package.json declaran la misma versión', () => {
    assert.equal(cfg.version, pkg.version);
  });

  test('la guía tiene contenido real y secciones', () => {
    assert.ok(guide.length > 1500, 'guide.md es demasiado corta para ser útil');
    const sections = guide.match(/^## /gm) || [];
    assert.ok(sections.length >= 8, `se esperaban al menos 8 secciones y hay ${sections.length}`);
  });

  test('cada herramienta MCP aparece documentada', () => {
    const tools = [...new Set([...server.matchAll(/name:\s*'([a-z_]+)'/g)].map((m) => m[1]))];
    assert.ok(tools.length >= 8, 'no se detectaron las herramientas del servidor MCP');
    const missing = tools.filter((tool) => !guide.includes(tool));
    assert.deepEqual(missing, [], `herramientas sin documentar en guide.md: ${missing.join(', ')}`);
  });

  test('cada vista de la interfaz aparece documentada', () => {
    const views = [...html.matchAll(/id="view([A-Z][A-Za-z]+)"[^>]*>(?:<span[^>]*><\/span>)?([^<]+)</g)]
      .map((m) => m[2].trim())
      .filter(Boolean);
    assert.ok(views.length >= 3, 'no se detectaron las vistas de la interfaz');
    const missing = views.filter((label) => !guide.toLowerCase().includes(label.toLowerCase()));
    assert.deepEqual(missing, [], `vistas sin documentar: ${missing.join(', ')}`);
  });

  test('la ventana de dependientes existe y está explicada', () => {
    assert.ok(existsSync(join(root, 'focus.html')), 'falta focus.html');
    assert.ok(existsSync(join(root, 'focus.js')), 'falta focus.js');
    assert.ok(board.includes('openFocus('), 'board.js no abre la ventana de dependientes');
    assert.ok(guide.includes('focus.html'), 'guide.md no menciona focus.html');
    assert.ok(/ventana nueva|ventana aparte/i.test(guide), 'guide.md no explica la ventana de dependientes');
    assert.ok(read('focus.js').includes('function fitStage('), 'focus.js no encaja el subárbol en la ventana');
    assert.ok(/reduce la escala|encaja el subárbol/i.test(guide), 'guide.md no explica el encaje de la ventana');
  });

  test('las mejoras de interacción están explicadas', () => {
    assert.ok(board.includes('resizeGrip'), 'board.js no tiene tirador de redimensionado');
    assert.ok(/redimension/i.test(guide), 'guide.md no explica cómo redimensionar');
    assert.ok(board.includes('openNodeMenu'), 'board.js no tiene menú de casilla');
    assert.ok(/pulsación larga|mantén pulsada/i.test(guide), 'guide.md no explica el menú de casilla');
    assert.ok(/invertir el sentido/i.test(guide), 'guide.md no explica invertir una conexión');
  });

  test('las conexiones se anclan al tamaño real de cada casilla', () => {
    // Garantía estructural: la geometría no puede volver a usar las constantes fijas.
    assert.ok(board.includes('function nodeSize('), 'falta nodeSize');
    assert.ok(board.includes('function edgeEnd('), 'falta el anclaje al borde (edgeEnd)');
    assert.ok(!/const x1=a\.x\+\(dir===1\?W\+5:-5\)/.test(board), 'la geometría volvió a las constantes fijas');
  });

  test('los apartados de la guía van numerados del 1 en adelante, sin saltos ni repetidos', () => {
    // Garantía estructural: reordenar a mano dejaba apartados sueltos arriba y
    // dos «8». Con esto, un cambio de orden sin renumerar falla en las pruebas.
    const heads = guide.split('\n').filter((l) => l.startsWith('## '));
    assert.ok(heads.length >= 15, `se esperaban al menos 15 apartados y hay ${heads.length}`);
    const numeros = heads.map((h) => {
      const m = /^## (\d+)\. \S/.exec(h);
      assert.ok(m, `apartado sin número: ${h}`);
      return Number(m[1]);
    });
    const esperado = numeros.map((_, i) => i + 1);
    assert.deepEqual(numeros, esperado, `la numeración de la guía no es correlativa: ${numeros.join(', ')}`);
  });

  test('el registro de versiones de la guía coincide con la versión', () => {
    assert.ok(Array.isArray(cfg.changelog) && cfg.changelog.length, 'config.json sin changelog');
    assert.equal(cfg.changelog[0].version, cfg.version);
    assert.ok(Array.isArray(cfg.changelog[0].items) && cfg.changelog[0].items.length > 0);
  });

  test('cada funcionalidad declarada está explicada en la guía', () => {
    assert.ok(Array.isArray(cfg.features) && cfg.features.length >= 10, 'config.json sin registro de funcionalidades');
    const missing = cfg.features
      .filter((f) => !f || typeof f.id !== 'string' || typeof f.label !== 'string')
      .map((f) => (f && f.id) || '?');
    assert.deepEqual(missing, [], 'funcionalidades sin id o etiqueta');
    const undocumented = cfg.features.filter((f) => {
      const words = f.label.toLowerCase().split(/\s+/).filter((w) => w.length > 3);
      return !words.length || !words.some((w) => guide.toLowerCase().includes(w));
    }).map((f) => f.id);
    assert.deepEqual(undocumented, [], `funcionalidades sin explicar en guide.md: ${undocumented.join(', ')}`);
  });

  test('el botón Organizar existe y está explicado', () => {
    assert.ok(html.includes('id="organize"'), 'index.html no tiene el botón Organizar');
    assert.ok(board.includes('function organize('), 'board.js no tiene la función organize');
    assert.ok(board.includes("$('organize').onclick=organize"), 'el botón Organizar no está conectado');
    assert.ok(/columnas de dependencias/i.test(guide), 'guide.md no explica las columnas de dependencias');
    assert.ok(/solapan/i.test(guide), 'guide.md no explica que las casillas no se solapan');
  });

  test('cada casilla se abre en ventana nueva desde su cabecera', () => {
    assert.ok(board.includes("el('button','cardFocus')"), 'las casillas no tienen botón de expandir');
    assert.ok(board.includes("closest('.cardFocus')"), 'el botón de expandir no tiene manejador');
    assert.ok(/botón de \*\*expandir\*\*/i.test(guide), 'guide.md no menciona el botón expandir');
  });

  test('la ventana de la casilla permite editar y avisa a la pizarra', () => {
    const focus = read('focus.js');
    const focusHtml = read('focus.html');
    assert.ok(focusHtml.includes('id="fTitle"'), 'focus.html no tiene el campo de título');
    assert.ok(focusHtml.includes('id="fNotes"'), 'focus.html no tiene las notas');
    assert.ok(focus.includes('function save('), 'focus.js no tiene save()');
    assert.ok(focus.includes('localStorage.setItem'), 'focus.js no persiste');
    assert.ok(focus.includes('BroadcastChannel'), 'focus.js no avisa a la pizarra');
    assert.ok(board.includes('trailChannel.onmessage'), 'la pizarra no escucha a la ventana');
    assert.ok(/editor a la izquierda/i.test(guide), 'guide.md no explica el editor de la ventana');
  });

  test('la proyección del futuro está montada en la pizarra', () => {
    assert.ok(html.includes('id="futureBar"'), 'index.html no tiene la barra de proyección');
    assert.ok(board.includes('function startProjection('), 'board.js no proyecta');
    assert.ok(board.includes('function paintProjection('), 'board.js no pinta la proyección');
    assert.ok(board.includes("menuItem(m,'Proyectar futuro'"), 'el menú no ofrece Proyectar futuro');
    assert.ok(board.includes('function nextPhase('), 'board.js no crea la siguiente fase');
    assert.ok(/Proyectar futuro/i.test(guide), 'guide.md no explica la proyección');
    assert.ok(/siguiente fase/i.test(guide), 'guide.md no explica la siguiente fase');
  });

  test('se puede crear e importar un tablero desde la interfaz', () => {
    assert.ok(html.includes('id="newBoard"'), 'index.html no tiene el botón Nuevo tablero');
    assert.ok(html.includes('id="importBoard"'), 'index.html no tiene Importar JSON');
    assert.ok(html.includes('id="importFile"'), 'falta el selector de archivo');
    assert.ok(html.includes('id="boardDialog"'), 'falta el diálogo de tablero nuevo');
    assert.ok(board.includes('function openBoardDialog('), 'board.js no abre el diálogo');
    assert.ok(board.includes('function slugKey('), 'board.js no genera la clave');
    assert.ok(board.includes("$('importFile').onchange"), 'la importación no está conectada');
    assert.ok(html.includes('id="importDialog"'), 'falta el diálogo de confirmación al importar');
    assert.ok(board.includes('function openImportDialog('), 'la importación no pide confirmación');
    assert.ok(board.includes("$('importConfirm').onclick"), 'la confirmación no está conectada');
    assert.ok(/siempre pide confirmación/i.test(guide), 'guide.md no explica la confirmación al importar');
    assert.ok(board.includes('function localBoards('), 'la lista no incluye los tableros locales');
    assert.ok(/Importar JSON/i.test(guide), 'guide.md no explica la importación');
    assert.ok(/Nuevo tablero/i.test(guide), 'guide.md no explica crear un tablero');
  });

  test('la búsqueda de casillas está montada', () => {
    assert.ok(html.includes('id="searchBtn"'), 'index.html no tiene la lupa');
    assert.ok(html.includes('id="searchPanel"'), 'falta el panel de búsqueda');
    assert.ok(html.includes('id="searchInput"'), 'falta el campo de búsqueda');
    assert.ok(board.includes('function searchMatches('), 'board.js no filtra');
    assert.ok(board.includes('function goToNode('), 'board.js no navega al resultado');
    assert.ok(/Buscar casillas/i.test(guide), 'guide.md no explica la búsqueda');
    // La lupa va antes del grupo de vistas.
    assert.ok(html.indexOf('id="searchBtn"') < html.indexOf('id="viewBoard"'), 'la lupa no está a la izquierda de las vistas');
  });

  test('la ventana de casilla permite cambiar de foco y crear desde ahí', () => {
    const focusHtml = read('focus.html');
    const focus = read('focus.js');
    assert.ok(focus.includes('function setRoot('), 'focus.js no re-ancla la ventana');
    assert.ok(focusHtml.includes('id="focusBack"'), 'falta el botón Volver');
    assert.ok(focusHtml.includes('id="newNodeBtn"'), 'falta + Casilla');
    assert.ok(focusHtml.includes('id="newEdgeBtn"'), 'falta + Conexión');
    assert.ok(focusHtml.includes('id="linkDialog"'), 'falta el diálogo de alta');
    assert.ok(focus.includes('window.addEventListener(\'popstate\''), 'no hay historial de saltos');
    assert.ok(/\+ Casilla/.test(guide), 'guide.md no explica crear desde la ventana');
  });

  test('las publicaciones dejan etiqueta de versión', () => {
    const tool = read('tools/automejora.mjs');
    assert.ok(tool.includes("'tag', '-a'"), 'automejora no crea la etiqueta');
    assert.ok(tool.includes("push', 'origin', 'v'"), 'automejora no sube la etiqueta');
    assert.ok(/etiqueta de Git/i.test(guide), 'guide.md no explica las etiquetas');
  });

  test('se puede borrar un tablero con confirmación', () => {
    assert.ok(html.includes('id="deleteBoard"'), 'falta el botón Borrar tablero');
    assert.ok(html.includes('id="deleteDialog"'), 'falta el diálogo de borrado');
    assert.ok(board.includes('function openDeleteDialog('), 'board.js no abre el diálogo de borrado');
    assert.ok(board.includes("localStorage.removeItem('trail-board:'+BOARD_KEY)"), 'el borrado no limpia el almacenamiento');
    assert.ok(/Borrar tablero/i.test(guide), 'guide.md no explica cómo borrar un tablero');
    assert.ok(/volverá a cargarse desde el repositorio/i.test(guide), 'guide.md no avisa de los tableros del repo');
  });

  test('verificar en GitHub y respaldar están montados', () => {
    assert.ok(board.includes('function githubSlug('), 'board.js no deduce el repositorio');
    assert.ok(board.includes('async function verificarEnGitHub('), 'board.js no verifica en GitHub');
    assert.ok(html.includes('id="ghDialog"'), 'falta el diálogo de verificación');
    assert.ok(existsSync(join(root, 'tools', 'verificar-github.mjs')), 'falta la herramienta de verificación');
    assert.ok(existsSync(join(root, 'tools', 'respaldo.mjs')), 'falta la herramienta de respaldo');
    assert.equal(pkg.scripts.verificar, 'node tools/verificar-github.mjs');
    assert.equal(pkg.scripts.respaldo, 'node tools/respaldo.mjs');
    assert.ok(/Verificar en GitHub/i.test(guide), 'guide.md no explica la verificación');
    assert.ok(/Respaldo de los tableros/i.test(guide), 'guide.md no explica el respaldo');
  });

  test('el respaldo cifrado está documentado', () => {
    const doc = join(root, 'docs', 'respaldo-cifrado.md');
    assert.ok(existsSync(doc), 'falta docs/respaldo-cifrado.md');
    const text = read('docs/respaldo-cifrado.md');
    assert.ok(/restic/.test(text), 'el documento no explica restic');
    assert.ok(/rclone:/.test(text), 'no explica el destino con rclone');
    assert.ok(/restic restore/.test(text), 'no explica cómo recuperar');
    assert.ok(/contraseña/i.test(text), 'no advierte de la contraseña del repositorio');
    assert.ok(/respaldo-cifrado\.md/.test(guide), 'guide.md no enlaza la receta de cifrado');
  });

  test('los scripts del bucle de automejora existen', () => {
    assert.equal(pkg.scripts.doctor, 'node tools/automejora.mjs --diagnostico');
    assert.equal(pkg.scripts.release, 'node tools/automejora.mjs');
    assert.ok(existsSync(join(root, 'tools', 'automejora.mjs')), 'falta tools/automejora.mjs');
  });

  test('el panel lateral se puede plegar y está explicado', () => {
    assert.ok(html.includes('id="sideToggle"'), 'index.html no tiene el botón de plegar el panel');
    assert.ok(board.includes('applySideCollapsed('), 'board.js no aplica el estado plegado');
    assert.ok(board.includes("classList.toggle('side-collapsed'"), 'board.js no alterna la clase side-collapsed');
    assert.ok(board.includes('SIDE_KEY'), 'board.js no recuerda el estado del panel');
    assert.ok(/side-collapsed/.test(read('style.css')), 'style.css no oculta el panel plegado');
    assert.ok(/plegable|pliega/i.test(guide), 'guide.md no explica el panel lateral plegable');
    assert.ok(/tecla `\]`/.test(guide), 'guide.md no menciona el atajo del panel');
  });
});

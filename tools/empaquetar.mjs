// empaquetar.mjs — prepara una copia de Trail para regalar.
//
// Genera dos cosas en la carpeta de entregas:
//   1. trail.html      un solo archivo, se abre con doble clic, sin servidor.
//   2. trail-proyecto.zip  el proyecto completo (con procesos y guía) para
//                          servirlo con `python -m http.server`.
//
// No copia tableros privados: solo el de ejemplo.
import {readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync, statSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
// Destino configurable: por defecto `entregas/` dentro del proyecto.
const SALIDA = process.env.TRAIL_ENTREGAS || join(RAIZ, 'entregas', 'trail-para-compartir');
const lee = (f) => readFileSync(join(RAIZ, f), 'utf8');

rmSync(SALIDA, {recursive: true, force: true});
mkdirSync(join(SALIDA, 'trail-proyecto', 'boards'), {recursive: true});
mkdirSync(join(SALIDA, 'trail-proyecto', 'processes'), {recursive: true});

// ── 1. Un solo archivo HTML ──────────────────────────────────────────────
const css = lee('style.css');
const js = ['analyze.js', 'vistas.js', 'assist.js', 'board.js'].map(lee).join('\n;\n');
const ejemplo = JSON.parse(lee('boards/ejemplo.json'));

let html = lee('index.html');
// Quitar las referencias externas y meterlo todo dentro.
html = html.replace(/<link rel="stylesheet" href="style.css">/, '<style>\n' + css + '\n</style>');
html = html.replace(/<script id="seed" type="application\/json">[\s\S]*?<\/script>/,
  '<script id="seed" type="application/json">' + JSON.stringify(ejemplo).replace(/</g, '\\u003c') + '</script>');
html = html.replace(/<script src="analyze.js"><\/script><script src="vistas.js"><\/script><script src="board.js"><\/script>/,
  '<script>\n' + js.replace(/<\/script>/g, '<\\/script>') + '\n</script>');
// La ventana de dependientes necesita focus.html: en un solo archivo no está.
html = html.replace('</style>', `.cardFocus,#openFocusFromEditor{display:none!important}\n</style>`);
writeFileSync(join(SALIDA, 'trail.html'), html);

// ── 2. Proyecto completo ────────────────────────────────────────────────
const archivos = ['index.html', 'style.css', 'board.js', 'analyze.js', 'assist.js', 'vistas.js',
                  'focus.html', 'focus.js', 'focus.css', 'config.json', 'guide.md', 'README.md'];
for (const f of archivos) cpSync(join(RAIZ, f), join(SALIDA, 'trail-proyecto', f));
cpSync(join(RAIZ, 'boards/ejemplo.json'), join(SALIDA, 'trail-proyecto/boards/ejemplo.json'));
if (existsSync(join(RAIZ, 'boards/index.json'))) cpSync(join(RAIZ, 'boards/index.json'), join(SALIDA, 'trail-proyecto/boards/index.json'));
for (const f of ['cierre-de-caja', 'respaldo-tableros', 'instalacion-controladores']) {
  if (existsSync(join(RAIZ, 'processes', f + '.json'))) cpSync(join(RAIZ, 'processes', f + '.json'), join(SALIDA, 'trail-proyecto/processes', f + '.json'));
  if (existsSync(join(RAIZ, 'processes', 'index.json'))) cpSync(join(RAIZ, 'processes', 'index.json'), join(SALIDA, 'trail-proyecto/processes', 'index.json'));
}

const leeme = `# Trail — copia para probar

Dos formas de abrirlo, elige una.

## 1. Un solo archivo (lo más rápido)

Abre **trail.html** con doble clic. No hace falta internet, ni servidor, ni instalar
nada. Trae el tablero de ejemplo cargado y puedes crear, editar y conectar casillas.

Lo que no trae: la ventana de dependientes (necesita el proyecto completo) y la
pestaña de Procesos (lee archivos aparte).

## 2. El proyecto completo

Descomprime **trail-proyecto.zip** y, dentro de la carpeta, ejecuta:

    python -m http.server 8000

y abre http://localhost:8000 en el navegador. Así funcionan todas las vistas,
incluida la ventana de dependientes.

## Qué es Trail

Un tablero de proyectos en un archivo JSON legible: cada casilla es una idea, una
tarea o un repositorio, y cada flecha es una dependencia real. Responde una sola
pregunta: **qué puedes hacer ahora y qué te está frenando**.

- Seis vistas: Hoy, Pizarra, Tabla, Kanban, Guía y Procesos.
- Análisis determinista: el mismo tablero da siempre el mismo resultado.
- Sin cuentas, sin servidor obligatorio, sin base de datos.
- Los datos son tuyos: un JSON que se puede abrir con un editor de texto.

Los cambios se guardan en el navegador. Para llevarlos a otro equipo, usa
**Descargar JSON** y vuelve a importarlo.

Código y documentación: https://github.com/jibsanwhite/trail
`;
writeFileSync(join(SALIDA, 'LEEME.md'), leeme);

// ── 3. Comprimir ────────────────────────────────────────────────────────
execFileSync('python3', ['-c', `
import shutil, os
os.chdir(${JSON.stringify(SALIDA)})
shutil.make_archive('trail-proyecto', 'zip', '.', 'trail-proyecto')
`]);

console.log('Listo:');
for (const f of ['trail.html', 'trail-proyecto.zip', 'LEEME.md']) {
  const p = join(SALIDA, f);
  console.log('  ' + f.padEnd(22) + (existsSync(p) ? (statSync(p).size / 1024).toFixed(1) + ' KB' : 'FALTA'));
}

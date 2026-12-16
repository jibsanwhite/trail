// privacidad.test.mjs — El repositorio público no puede filtrar nada del entorno
// de quien lo mantiene: ni negocios, ni personas, ni rutas del servidor, ni
// correos internos. Esta prueba recorre los archivos versionados y falla si
// aparece cualquier palabra de la lista negra, así que una fuga no puede
// colarse en un commit sin que el CI se ponga en rojo.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative, sep } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

// Carpetas que no se publican o no se revisan.
// `apps` vive solo en el servidor (no está en git ni la sirve nginx); no forma
// parte del producto y sus nombres de negocio no viajan al repositorio.
const IGNORAR = new Set(['.git', 'node_modules', 'data', 'coverage', '.vercel', 'apps']);
// Archivos que no se publican (aunque existan en el equipo).
const IGNORAR_ARCHIVOS = new Set([
  'deploy-panel.sh',
  'docs/prompt-muse.md',
  'proyectos.md',
  '.trail-release.json',
  // Local y protegido por .gitignore (lo comprueba la prueba de más abajo):
  // existe en cuanto alguien arranca MetaMCP con mcp/example.env.
  'mcp/.env',
]);

// Palabras y formas que jamás deben aparecer en el repositorio público.
// Se construyen por trozos para que esta misma prueba no contenga la palabra
// prohibida: si la escribiera entera, se delataría a sí misma.
const P = (...trozos) => new RegExp(trozos.join(''), 'i');
const PROHIBIDO = [
  // Negocios y marcas
  P('ja', 'frp'),
  P('tan', 'ke', '\\s?wisp'),
  P('alo', '\\s?rico'),
  P('bode', 'ga', 'control'),
  P('el', '\\s?yerro'),
  P('don', '\\s?alonso'),
  // Personas
  P('da', 'riel'),
  P('dj', '\\s?alonso'),
  P('D', '\\.', 'J', '\\.'),  // iniciales sueltas en notas o procesos
  P('dj', 'admin'),
  new RegExp(P('dj@[a-z0-9-]+\\.(local|internal)').source, 'i'),
  // Infraestructura
  new RegExp('srv[0-9]{6,}', 'i'),
  new RegExp('/opt' + '/data', 'i'),
  new RegExp('/home' + '/(her' + 'mes|dj' + 'admin)', 'i'),
  P('proyec', 'tos-dj'),
  P('her', 'mes-', 'priva', 'do'),
  // Credenciales
  new RegExp('gh[pousr]_[A-Za-z0-9]{20,}'),
  new RegExp('sk-[A-Za-z0-9]{20,}'),
  new RegExp('AKIA[0-9A-Z]{16}'),
  new RegExp('-----BEGIN [A-Z ]*PRIVATE KEY-----'),
  new RegExp('eyJ[A-Za-z0-9_-]{20,}\\.[A-Za-z0-9_-]{20,}\\.'),
];

// Excepciones deliberadas, con su motivo. Si algo entra aquí, se explica.
const PERMITIDO = [
  // Carpeta hermana de datos: nombre genérico, sin datos ni identidad.
  'trail-datos',
  // Marcadores de plantilla en la documentación.
  'TU-VPS',
  'tu-vps',
  'tu-equipo',
  'usuario@',
];

function archivos(dir, base = dir, out = []) {
  for (const entrada of readdirSync(dir)) {
    if (IGNORAR.has(entrada)) continue;
    const ruta = join(dir, entrada);
    const rel = relative(base, ruta).split(sep).join('/');
    if (IGNORAR_ARCHIVOS.has(rel)) continue;
    const info = statSync(ruta);
    if (info.isDirectory()) archivos(ruta, base, out);
    else if (info.size < 2_000_000) out.push({ rel, ruta });
  }
  return out;
}

function esBinario(texto) {
  return texto.includes('\u0000');
}

describe('privacidad del repositorio', () => {
  const lista = archivos(root);

  test('hay archivos que revisar', () => {
    assert.ok(lista.length > 20, 'no se encontraron archivos del repositorio');
  });

  test('ningún archivo menciona negocios, personas ni rutas privadas', () => {
    const fugas = [];
    for (const { rel, ruta } of lista) {
      let texto;
      try {
        texto = readFileSync(ruta, 'utf8');
      } catch {
        continue;
      }
      if (esBinario(texto)) continue;
      let limpio = texto;
      for (const excepcion of PERMITIDO) limpio = limpio.split(excepcion).join('');
      for (const patron of PROHIBIDO) {
        const m = patron.exec(limpio);
        if (m) {
          const linea = limpio.slice(0, m.index).split('\n').length;
          fugas.push(`${rel}:${linea} (${m[0].slice(0, 30)})`);
        }
      }
    }
    assert.deepEqual(fugas, [], 'el repositorio público filtra datos del entorno:\n  ' + fugas.join('\n  '));
  });

  test('no hay archivos de credenciales ni entornos versionados', () => {
    const sospechosos = lista
      .map((a) => a.rel)
      .filter((rel) => /(^|\/)(\.env|\.env\..+|.*\.pem|.*\.key|id_rsa|.*service.*account.*\.json)$/.test(rel));
    assert.deepEqual(sospechosos, [], 'archivos que no deben publicarse: ' + sospechosos.join(', '));
  });

  test('el .gitignore protege los datos locales', () => {
    const ruta = join(root, '.gitignore');
    assert.ok(existsSync(ruta), 'falta .gitignore');
    const texto = readFileSync(ruta, 'utf8');
    for (const regla of ['node_modules', 'boards/proyectos-*.json', 'mcp/.env', '*.log']) {
      assert.ok(texto.includes(regla), '.gitignore no cubre ' + regla);
    }
  });
});

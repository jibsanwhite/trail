#!/usr/bin/env node
// respaldo.mjs — copia de seguridad de los tableros de Trail.
//
// Junta todos los mapas de una carpeta (por defecto la de datos privados) en un
// único archivo JSON con fecha, escribe un manifiesto con el resumen y el hash
// de cada tablero, y rota las copias viejas. Con --drive intenta además subirlo
// a Google Drive usando la integración del servidor.
//
// Uso:
//   node tools/respaldo.mjs [--dir <carpeta>] [--salida <carpeta>] [--conservar 10]
//   node tools/respaldo.mjs --rclone <remoto:carpeta>
//   node tools/respaldo.mjs --drive --carpeta-drive <ID>
//   node tools/respaldo.mjs --listar
//
// Solo lee los tableros: nunca modifica boards/.
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, statSync, unlinkSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const flag = (name) => argv.includes('--' + name);
const value = (name, fallback) => {
  const i = argv.findIndex((a) => a === '--' + name || a.startsWith('--' + name + '='));
  if (i < 0) return fallback;
  const raw = argv[i].includes('=') ? argv[i].split('=').slice(1).join('=') : argv[i + 1];
  return raw === undefined ? fallback : raw;
};

// Por defecto, la carpeta hermana de datos (fuera de Git); se puede cambiar con --dir o TRAIL_BOARDS_DIR.
const BOARDS_DIR = resolve(value('dir', process.env.TRAIL_BOARDS_DIR || join(ROOT, '..', 'trail-datos')));
const OUT_DIR = resolve(value('salida', join(BOARDS_DIR, 'respaldos')));
const KEEP = Math.max(1, Number(value('conservar', '10')) || 10);
// Script externo opcional para subir a Drive; si no está definido, la subida se omite.
const DRIVE_HELPER = process.env.TRAIL_DRIVE_HELPER || join(homedir(), '.local', 'bin', 'trail-drive');

const stamp = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '_' + p(d.getHours()) + p(d.getMinutes());
};
const sha = (text) => createHash('sha256').update(text).digest('hex');

function leerTableros() {
  if (!existsSync(BOARDS_DIR)) {
    console.error('No existe la carpeta de tableros: ' + BOARDS_DIR);
    process.exit(2);
  }
  const files = readdirSync(BOARDS_DIR).filter((f) => f.endsWith('.json') && f !== 'index.json').sort();
  const boards = {};
  for (const file of files) {
    const raw = readFileSync(join(BOARDS_DIR, file), 'utf8');
    let parsed;
    try { parsed = JSON.parse(raw); } catch { console.error('Aviso: ' + file + ' no es JSON válido, se omite del paquete.'); continue; }
    if (!parsed || !Array.isArray(parsed.nodes)) continue;
    boards[file.replace(/\.json$/, '')] = parsed;
  }
  return boards;
}

function listar() {
  if (!existsSync(OUT_DIR)) return console.log('Todavía no hay respaldos en ' + OUT_DIR);
  const files = readdirSync(OUT_DIR).filter((f) => f.startsWith('trail-') && f.endsWith('.json')).sort();
  if (!files.length) return console.log('Todavía no hay respaldos en ' + OUT_DIR);
  console.log('Respaldos en ' + OUT_DIR + ':');
  for (const f of files) {
    const st = statSync(join(OUT_DIR, f));
    console.log('  ' + f + '  ' + (st.size / 1024).toFixed(1) + ' kB  ' + st.mtime.toISOString().slice(0, 16).replace('T', ' '));
  }
}

function rotar() {
  const files = readdirSync(OUT_DIR).filter((f) => f.startsWith('trail-') && f.endsWith('.json')).sort();
  const sobran = files.slice(0, Math.max(0, files.length - KEEP));
  for (const f of sobran) unlinkSync(join(OUT_DIR, f));
  return sobran;
}

function subirADrive(path, folderId) {
  if (!existsSync(DRIVE_HELPER)) {
    return { ok: false, motivo: 'no está la integración de Drive en este servidor (' + DRIVE_HELPER + ')' };
  }
  try {
    const out = execFileSync('python3', [DRIVE_HELPER, 'upload', path, folderId, '--name', basename(path)], {
      env: { ...process.env, DRIVE_SCOPE: 'full' },
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    return { ok: true, salida: out.trim() };
  } catch (err) {
    const msg = (err.stderr || err.stdout || err.message || '').toString().trim();
    return { ok: false, motivo: msg.split('\n').filter(Boolean).slice(-1)[0] || 'error desconocido' };
  }
}

// rclone es el transporte universal (Drive, OneDrive, S3, B2, WebDAV, SFTP…).
// Trail no guarda credenciales: usa la configuración que el usuario ya tenga.
function subirConRclone(path, destino) {
  try {
    execFileSync('rclone', ['--version'], { stdio: 'ignore' });
  } catch {
    return { ok: false, motivo: 'rclone no está instalado en este equipo (https://rclone.org/install/)' };
  }
  try {
    execFileSync('rclone', ['copy', path, destino, '--stats-one-line'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    return { ok: true, salida: destino };
  } catch (err) {
    const msg = (err.stderr || err.message || '').toString().trim();
    return { ok: false, motivo: msg.split('\n').filter(Boolean).slice(-1)[0] || 'rclone falló' };
  }
}

function main() {
  if (flag('listar')) return listar();

  const boards = leerTableros();
  const claves = Object.keys(boards);
  if (!claves.length) {
    console.error('No hay tableros que respaldar en ' + BOARDS_DIR);
    process.exit(1);
  }

  const generado = new Date().toISOString();
  const manifiesto = claves.map((k) => {
    const b = boards[k];
    return {
      clave: k,
      titulo: b.title || k,
      formato: b.format || '',
      casillas: b.nodes.length,
      conexiones: (b.edges || []).length,
      sha256: sha(JSON.stringify(b)),
    };
  });

  const paquete = {
    format: 'trail/1',
    tipo: 'respaldo',
    generado,
    origen: BOARDS_DIR,
    tableros: boards,
    manifiesto,
  };

  mkdirSync(OUT_DIR, { recursive: true });
  const name = 'trail-' + stamp() + '.json';
  const target = join(OUT_DIR, name);
  writeFileSync(target, JSON.stringify(paquete, null, 2) + '\n');
  const size = (statSync(target).size / 1024).toFixed(1);

  console.log('Respaldo creado: ' + target + '  (' + size + ' kB)');
  console.log('Tableros: ' + claves.length);
  for (const m of manifiesto) {
    console.log('  · ' + m.titulo + ' — ' + m.casillas + ' casillas, ' + m.conexiones + ' conexiones  ' + m.sha256.slice(0, 12));
  }

  const borrados = rotar();
  if (borrados.length) console.log('Rotación: ' + borrados.length + ' copia(s) antigua(s) eliminada(s), se conservan ' + KEEP + '.');

  if (flag('drive')) {
    const folder = value('carpeta-drive', process.env.TRAIL_DRIVE_FOLDER || '');
    if (!folder) {
      console.error('\nFalta --carpeta-drive <ID de la carpeta de Drive>.');
      process.exit(3);
    }
    const r = subirADrive(target, folder);
    if (r.ok) console.log('Subido a Drive: ' + (r.salida || 'ok'));
    else {
      console.error('No se pudo subir a Drive: ' + r.motivo);
      console.error('La copia queda en el servidor, en ' + target);
      process.exit(4);
    }
  } else if (value('rclone', '')) {
    const destino = value('rclone', '');
    const r = subirConRclone(target, destino);
    if (r.ok) console.log('Copiado con rclone a ' + r.salida);
    else {
      console.error('No se pudo copiar con rclone: ' + r.motivo);
      console.error('La copia queda en el servidor, en ' + target);
      process.exit(5);
    }
  } else {
    console.log('\nSolo en el servidor. Para copiarlo fuera:');
    console.log('  · con rclone (Drive, OneDrive, S3, WebDAV…): --rclone <remoto:carpeta>');
    console.log('  · con Google Drive directo: --drive --carpeta-drive <ID>');
  }
}

main();

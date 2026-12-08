#!/usr/bin/env node
// automejora.mjs — cierre del bucle de automejora de Trail.
//
// Dos modos:
//   1) Diagnóstico (--diagnostico): revisa el repositorio y propone casillas
//      nuevas para el tablero de evolución. Con --aplicar las escribe en el mapa.
//   2) Publicación: cuenta las casillas del tablero de evolución marcadas como
//      "hecho" desde la última publicación. Al llegar al umbral (5 por defecto)
//      ejecuta las comprobaciones, sube la versión, escribe CHANGELOG.md y deja
//      el commit preparado. El push a GitHub solo ocurre con --push.
//
// Uso:
//   node tools/automejora.mjs --diagnostico [--aplicar] [--dry-run]
//   node tools/automejora.mjs [--umbral 5] [--forzar] [--push] [--dry-run]
//
// Variables: TRAIL_BOARDS_DIR (por defecto ../trail-datos) y TRAIL_EVOLUTION_KEY.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const require = createRequire(import.meta.url);
const { analyzeRoute } = require('../analyze.js');
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const flag = (name) => argv.includes('--' + name);
const value = (name, fallback) => {
  const i = argv.findIndex((a) => a === '--' + name || a.startsWith('--' + name + '='));
  if (i < 0) return fallback;
  const raw = argv[i].includes('=') ? argv[i].split('=').slice(1).join('=') : argv[i + 1];
  return raw === undefined ? fallback : raw;
};
const DRY = flag('dry-run');
const UMBRAL = Number(value('umbral', '5')) || 5;
const BOARD_KEY = process.env.TRAIL_EVOLUTION_KEY || 'trail-evolution';
const BOARDS_DIR = resolve(process.env.TRAIL_BOARDS_DIR || join(ROOT, '..', 'trail-datos'));
const BOARD_PATH = join(BOARDS_DIR, BOARD_KEY + '.json');
const STATE_PATH = join(ROOT, '.trail-release.json');

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const writeJson = (path, data) => writeFileSync(path, JSON.stringify(data, null, 2) + '\n');
const today = () => new Date().toISOString().slice(0, 10);
const slug = (text) =>
  text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

function readText(rel) {
  const path = join(ROOT, rel);
  return existsSync(path) ? readFileSync(path, 'utf8') : '';
}

function loadBoard() {
  if (!existsSync(BOARD_PATH)) {
    console.error('No encuentro el tablero de evolución: ' + BOARD_PATH);
    console.error('Ajusta la variable TRAIL_BOARDS_DIR (por defecto ../trail-datos).');
    process.exit(2);
  }
  return readJson(BOARD_PATH);
}

// ── Diagnóstico: qué le falta a la herramienta para explicarse y sostenerse ──
function diagnose(board) {
  const findings = [];
  const guide = readText('guide.md');
  const server = readText('server.mjs');
  const html = readText('index.html');
  const pkg = readJson(join(ROOT, 'package.json'));
  const cfg = readJson(join(ROOT, 'config.json'));

  // 1. Herramientas MCP sin documentar en la guía.
  const tools = [...server.matchAll(/name:\s*'([a-z_]+)'/g)].map((m) => m[1]);
  const seenTools = new Set();
  for (const tool of tools) {
    if (seenTools.has(tool)) continue;
    seenTools.add(tool);
    if (!guide.includes('`' + tool + '`') && !guide.includes(tool)) {
      findings.push({
        id: 'guia-' + slug(tool),
        title: 'Documentar la herramienta MCP ' + tool,
        notes: 'guide.md no menciona `' + tool + '`. Añade qué hace y cuándo usarla para que la guía no quede desfasada.'
      });
    }
  }

  // 2. Vistas de la interfaz sin documentar.
  for (const id of ['viewBoard', 'viewTable', 'viewGuide']) {
    if (!html.includes('id="' + id + '"')) continue;
    const label = (html.match(new RegExp('id="' + id + '"[^>]*>(?:<span[^>]*></span>)?([^<]+)<')) || [])[1];
    if (label && !guide.toLowerCase().includes(label.trim().toLowerCase())) {
      findings.push({
        id: 'guia-vista-' + slug(id),
        title: 'Documentar la vista ' + label.trim(),
        notes: 'La vista «' + label.trim() +'» existe en index.html y no aparece en guide.md.'
      });
    }
  }

  // 3. Pendientes declarados en el código.
  for (const file of ['board.js', 'focus.js', 'server.mjs', 'analyze.js']) {
    const text = readText(file);
    const lines = text.split('\n');
    lines.forEach((line, i) => {
      // Solo marcadores reales, en mayúsculas y con separador: «TODO: …».
      // En minúsculas y sin separador, «todo lo calcula…» o «pendientes al
      // marcar» son prosa normal y generaban propuestas falsas.
      const m = /(?:\/\/|\/\*|<!--)\s*(TODO|FIXME|PENDIENTE)\b(?=\s*[:\-]|\s)/.exec(line);
      if (!m) return;
      const resto = line.slice(m.index + m[0].length).replace(/^[:\-\s]+/, '').replace(/\*\/\s*$/, '').trim();
      if (!resto || resto.length < 6) return;
      const title = resto.slice(0, 90);
      findings.push({
        id: 'pendiente-' + slug(file + '-' + (i + 1)),
        title: title || 'Pendiente en ' + file,
        notes: 'Detectado en ' + file + ':' + (i + 1) + '.'
      });
    });
  }

  // 4. Funcionalidades declaradas en config.json sin explicar en la guía.
  for (const feature of Array.isArray(cfg.features) ? cfg.features : []) {
    if (!feature || typeof feature.label !== 'string') continue;
    const words = feature.label.toLowerCase().split(/\s+/).filter((w) => w.length > 3);
    const documented = words.length && words.some((w) => guide.toLowerCase().includes(w));
    if (documented) continue;
    findings.push({
      id: 'guia-funcion-' + slug(feature.id || feature.label),
      title: 'Explicar en la guía la función «' + feature.label + '»',
      notes: 'config.json la declara como funcionalidad (versión ' + (feature.since || '?') + ') y guide.md no la explica. La guía debe crecer con la herramienta.'
    });
  }

  // 5. Versión desalineada entre package.json y config.json.
  if (pkg.version !== cfg.version) {
    findings.push({
      id: 'version-desalineada',
      title: 'Alinear la versión de package.json y config.json',
      notes: 'package.json dice ' + pkg.version + ' y config.json dice ' + cfg.version + '. La guía muestra la versión de config.json.'
    });
  }

  // 6. Salud del propio mapa de evolución.
  const analysis = analyzeRoute(board);
  for (const cycle of analysis.cycles) {
    findings.push({
      id: 'ciclo-' + slug(cycle.join('-')),
      title: 'Romper el ciclo de dependencias: ' + cycle.join(' → '),
      notes: 'Un ciclo impide que el análisis determine qué está listo.'
    });
  }
  for (const blocked of analysis.blocked.filter((b) => b.reason === 'marcada como bloqueada' && !board.nodes.some((n) => n.id === b.id && n.notes && /revisar|pausa|espera/i.test(n.notes)))) {
    findings.push({
      id: 'bloqueo-' + slug(blocked.id),
      title: 'Explicar el bloqueo de «' + blocked.title + '»',
      notes: 'La casilla está bloqueada sin nota que diga por qué ni qué la desbloquea.'
    });
  }

  // 7. Casillas hechas sin avance al 100.
  for (const n of board.nodes) {
    if (n.status === 'hecho' && Number.isFinite(n.progress) && n.progress < 100) {
      findings.push({
        id: 'avance-' + slug(n.id),
        title: 'Corregir el avance de «' + n.title + '»',
        notes: 'Está marcada como hecha con avance ' + n.progress + '%.'
      });
    }
  }

  const known = new Set(board.nodes.map((n) => n.id));
  const fresh = findings.filter((f) => !known.has(f.id));
  return { findings: fresh, total: findings.length, analysis };
}

function applyFindings(board, findings) {
  if (!findings.length) return [];
  const maxX = Math.max(0, ...board.nodes.map((n) => (Number.isFinite(n.x) ? n.x : 0)));
  const baseY = Math.max(0, ...board.nodes.map((n) => (Number.isFinite(n.y) ? n.y : 0)));
  const added = [];
  findings.forEach((f, i) => {
    if (board.nodes.some((n) => n.id === f.id)) return;
    board.nodes.push({
      id: f.id,
      type: 'task',
      status: 'idea',
      progress: null,
      title: f.title,
      notes: f.notes,
      owner: '',
      links: [],
      x: maxX + 280,
      y: baseY + i * 170
    });
    added.push(f.id);
  });
  if (added.length && !DRY) {
    writeJson(BOARD_PATH, board);
    refreshIndex(BOARDS_DIR);
  }
  return added;
}

// Mantiene boards/index.json al día cuando se escribe desde la herramienta.
function refreshIndex(dir) {
  const indexPath = join(dir, 'index.json');
  const files = readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'index.json');
  const boards = [];
  for (const file of files.sort()) {
    try {
      const b = readJson(join(dir, file));
      if (b.format !== 'trail/1' || !Array.isArray(b.nodes)) continue;
      boards.push({ key: b.key || file.replace(/\.json$/, ''), title: b.title || file, updated: today(), nodes: b.nodes.length });
    } catch { /* mapa ilegible: fuera del índice */ }
  }
  const current = existsSync(indexPath) ? readJson(indexPath) : {};
  const extra = (current.boards || []).filter((b) => !boards.some((n) => n.key === b.key));
  writeJson(indexPath, { boards: [...extra, ...boards] });
}

// ── Publicación: cuenta mejoras, comprueba, versiona y deja el commit ──
function release(board) {
  const state = existsSync(STATE_PATH) ? readJson(STATE_PATH) : { version: null, done: [], releasedAt: null };
  const doneNow = board.nodes.filter((n) => n.status === 'hecho').map((n) => n.id);
  const released = new Set(state.done || []);
  const fresh = board.nodes.filter((n) => n.status === 'hecho' && !released.has(n.id));

  console.log('Casillas hechas en el tablero: ' + doneNow.length + ' · nuevas desde la última publicación: ' + fresh.length + ' · umbral: ' + UMBRAL);
  for (const n of fresh) console.log('  + ' + n.title);

  if (fresh.length < UMBRAL && !flag('forzar')) {
    console.log('Todavía no toca publicar. Faltan ' + (UMBRAL - fresh.length) + ' mejoras (o usa --forzar).');
    return;
  }

  for (const [label, cmd, args] of [
    ['comprobación de sintaxis', 'npm', ['run', 'check']],
    ['pruebas', 'npm', ['test']],
    ['validación de tableros', 'npm', ['run', 'validate']]
  ]) {
    console.log('· ' + label + '…');
    if (DRY) { console.log('  (simulado) ' + cmd + ' ' + args.join(' ')); continue; }
    try {
      execFileSync(cmd, args, { cwd: ROOT, stdio: 'inherit' });
    } catch {
      console.error('Fallo en ' + label + '. No se publica nada.');
      process.exit(1);
    }
  }

  const pkgPath = join(ROOT, 'package.json');
  const cfgPath = join(ROOT, 'config.json');
  const pkg = readJson(pkgPath);
  const cfg = readJson(cfgPath);
  const [major, minor, patch] = (cfg.version || pkg.version || '0.0.0').split('.').map(Number);
  const next = flag('minor') ? major + '.' + (minor + 1) + '.0' : major + '.' + minor + '.' + (patch + 1);

  const items = fresh.length ? fresh.map((n) => n.title) : ['Ajustes internos y mantenimiento.'];
  console.log('Nueva versión: ' + next + ' con ' + items.length + ' mejoras.');

  if (!DRY) {
    pkg.version = next;
    cfg.version = next;
    cfg.changelog = [{ version: next, items }, ...(Array.isArray(cfg.changelog) ? cfg.changelog : [])].slice(0, 8);
    writeJson(pkgPath, pkg);
    writeJson(cfgPath, cfg);

    const changelogPath = join(ROOT, 'CHANGELOG.md');
    const heading = '# Cambios\n\n';
    const previous = existsSync(changelogPath) ? readFileSync(changelogPath, 'utf8') : heading;
    const body = previous.startsWith(heading) ? previous.slice(heading.length) : previous.replace(/^#.*\n+/, '');
    const entry = '## ' + next + ' — ' + today() + '\n\n' + items.map((t) => '- ' + t).join('\n') + '\n\n';
    writeFileSync(changelogPath, heading + entry + body);

    writeJson(STATE_PATH, { version: next, releasedAt: new Date().toISOString(), done: doneNow });
    console.log('CHANGELOG.md y versión actualizados.');

    try {
      execFileSync('git', ['add', '-A'], { cwd: ROOT, stdio: 'inherit' });
      execFileSync('git', ['commit', '-m', 'release: ' + next + ' — ' + items.length + ' mejoras de trail'], { cwd: ROOT, stdio: 'inherit' });
      console.log('Commit creado en local.');
    } catch {
      console.log('No se pudo crear el commit (¿sin cambios o sin git configurado?). Los archivos quedan escritos.');
    }

    // Etiqueta de la versión: es lo que permite volver a una versión concreta.
    const tag = 'v' + next;
    try {
      execFileSync('git', ['tag', '-a', tag, '-m', 'release: ' + tag], { cwd: ROOT, stdio: 'inherit' });
      console.log('Etiqueta ' + tag + ' creada.');
    } catch {
      console.log('No se pudo crear la etiqueta ' + tag + ' (¿ya existía?).');
    }

    if (flag('push')) {
      console.log('Publicando en origin…');
      execFileSync('git', ['push', 'origin', 'HEAD'], { cwd: ROOT, stdio: 'inherit' });
      execFileSync('git', ['push', 'origin', 'v' + next], { cwd: ROOT, stdio: 'inherit' });
      console.log('Publicado en GitHub, con la etiqueta v' + next + '.');
    } else {
      console.log('Sin --push: nada sale del equipo. Cuando quieras publicar: git push origin HEAD');
    }
  } else {
    console.log('(simulado) subiría a ' + next + ' y escribiría CHANGELOG.md.');
  }
}

function main() {
  const board = loadBoard();
  if (flag('diagnostico')) {
    const { findings, total, analysis } = diagnose(board);
    if (!findings.length) {
      console.log('Diagnóstico limpio: ' + total + ' hallazgos, todos ya presentes en el tablero.');
      return;
    }
    console.log('Diagnóstico: ' + findings.length + ' propuestas (' + analysis.progress.pctDone + '% de casillas hechas).');
    for (const f of findings) console.log('  · [' + f.id + '] ' + f.title);
    if (flag('aplicar')) {
      const added = applyFindings(board, findings);
      console.log(added.length ? 'Añadidas al tablero: ' + added.join(', ') : 'Nada nuevo que añadir.');
    } else {
      console.log('Nada escrito. Repite con --aplicar para crear estas casillas en ' + BOARD_PATH);
    }
    return;
  }
  release(board);
}

main();

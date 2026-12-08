#!/usr/bin/env node
// verificar-github.mjs — comprueba contra GitHub el estado real de las casillas
// de tipo `repo`.
//
// Lee los tableros, busca las casillas `repo` con un enlace a github.com y
// consulta el repositorio con `gh api` (solo lectura). Devuelve si existe, si la
// última ejecución del CI terminó bien y cuándo se movió por última vez.
//
// Uso:
//   node tools/verificar-github.mjs [--dir <carpeta>] [--board <clave>] [--json]
//
// No escribe nada: ni en el tablero ni en GitHub.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const flag = (n) => argv.includes('--' + n);
const value = (n, d) => {
  const i = argv.findIndex((a) => a === '--' + n || a.startsWith('--' + n + '='));
  if (i < 0) return d;
  const raw = argv[i].includes('=') ? argv[i].split('=').slice(1).join('=') : argv[i + 1];
  return raw === undefined ? d : raw;
};

const DIR = resolve(value('dir', process.env.TRAIL_BOARDS_DIR || join(ROOT, '..', 'trail-datos')));
const SOLO = value('board', '');

function gh(args) {
  try {
    const out = execFileSync('gh', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    return { ok: true, data: out.trim() ? JSON.parse(out) : null };
  } catch (err) {
    const msg = (err.stderr || err.message || '').toString();
    return { ok: false, error: msg.split('\n').filter(Boolean)[0] || 'error', code: err.status };
  }
}

/** Saca owner/repo de cualquier enlace de GitHub, incluido /tree/... o .git */
function repoSlug(url) {
  const m = /github\.com[/:]([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)/.exec(String(url || ''));
  if (!m) return null;
  return m[1] + '/' + m[2].replace(/\.git$/, '');
}

function tableros() {
  if (!existsSync(DIR)) {
    console.error('No existe la carpeta de tableros: ' + DIR);
    process.exit(2);
  }
  return readdirSync(DIR)
    .filter((f) => f.endsWith('.json') && f !== 'index.json' && (!SOLO || f === SOLO + '.json'))
    .sort()
    .map((f) => ({ file: f, board: JSON.parse(readFileSync(join(DIR, f), 'utf8')) }));
}

function verificar(slug) {
  const repo = gh(['api', 'repos/' + slug]);
  if (!repo.ok) {
    return { slug, existe: false, error: repo.code === 404 ? 'no existe o no tienes acceso' : repo.error };
  }
  const r = repo.data;
  const runs = gh(['api', 'repos/' + slug + '/actions/runs?per_page=1']);
  let ci = null;
  if (runs.ok && runs.data && Array.isArray(runs.data.workflow_runs) && runs.data.workflow_runs.length) {
    const run = runs.data.workflow_runs[0];
    ci = { estado: run.status, resultado: run.conclusion, rama: run.head_branch, cuando: run.updated_at };
  }
  return {
    slug,
    existe: true,
    privado: !!r.private,
    archivado: !!r.archived,
    rama: r.default_branch,
    ultimoPush: r.pushed_at,
    estrellas: r.stargazers_count,
    issuesAbiertos: r.open_issues_count,
    ci,
    url: r.html_url,
  };
}

function veredicto(v) {
  if (!v.existe) return 'sin acceso';
  if (v.archivado) return 'archivado';
  if (!v.ci) return 'sin CI';
  if (v.ci.estado !== 'completed') return 'CI en curso';
  if (v.ci.resultado === 'success') return 'CI verde';
  if (v.ci.resultado === 'failure') return 'CI en rojo';
  return 'CI ' + v.ci.resultado;
}

function main() {
  const encontrados = new Map();
  for (const { file, board } of tableros()) {
    for (const n of board.nodes || []) {
      if (n.type !== 'repo') continue;
      const links = Array.isArray(n.links) ? n.links : [];
      const slug = links.map(repoSlug).find(Boolean) || repoSlug(n.notes);
      if (!slug) continue;
      if (!encontrados.has(slug)) encontrados.set(slug, []);
      encontrados.get(slug).push({ tablero: file.replace(/\.json$/, ''), casilla: n.title, estado: n.status });
    }
  }

  if (!encontrados.size) {
    console.log('No hay casillas de tipo repositorio con un enlace de GitHub en ' + DIR);
    return;
  }

  const resultados = [...encontrados.keys()].sort().map((slug) => ({ ...verificar(slug), casillas: encontrados.get(slug) }));

  if (flag('json')) {
    console.log(JSON.stringify(resultados, null, 2));
  } else {
    console.log('Verificación de repositorios en GitHub (' + resultados.length + ')\n');
    for (const v of resultados) {
      console.log((v.existe ? '● ' : '○ ') + v.slug + '  —  ' + veredicto(v));
      if (v.existe) {
        const cuando = v.ultimoPush ? v.ultimoPush.slice(0, 10) : '—';
        console.log('    rama ' + v.rama + ' · último push ' + cuando + ' · ' + v.issuesAbiertos + ' avisos abiertos');
        if (v.ci) console.log('    CI: ' + v.ci.estado + '/' + (v.ci.resultado || '—') + ' en ' + v.ci.rama + ' · ' + (v.ci.cuando || '').slice(0, 16).replace('T', ' '));
        if (v.privado) console.log('    repositorio privado');
      } else {
        console.log('    ' + v.error);
      }
      for (const c of v.casillas) console.log('    ↳ casilla «' + c.casilla + '» en ' + c.tablero + ' (' + c.estado + ')');
      console.log('');
    }
    const sinAcceso = resultados.filter((r) => !r.existe).length;
    const rojos = resultados.filter((r) => r.existe && r.ci && r.ci.resultado === 'failure').length;
    console.log('Resumen: ' + resultados.length + ' repositorios · ' + sinAcceso + ' sin acceso · ' + rojos + ' con CI en rojo');
  }

  const fallos = resultados.filter((r) => !r.existe || (r.ci && r.ci.resultado === 'failure')).length;
  if (fallos) process.exit(1);
}

main();

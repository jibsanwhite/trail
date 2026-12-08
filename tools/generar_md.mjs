// tools/generar_md.mjs — Regenera proyectos.md desde boards/*.json.
//
// Uso: node tools/generar_md.mjs
// Lee cada tablero en formato trail/1 y escribe la visión general en
// proyectos.md (misma estructura que la web exporta por tablero).
// Sin dependencias: solo Node.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BOARDS_DIR = join(ROOT, 'boards');
const TYPE_LABEL = { idea: 'Idea', task: 'Tarea', repo: 'Repositorio' };

function loadBoards() {
  const out = [];
  if (!existsSync(BOARDS_DIR)) return out;
  for (const f of readdirSync(BOARDS_DIR).filter((x) => x.endsWith('.json') && x !== 'index.json').sort()) {
    try {
      const b = JSON.parse(readFileSync(join(BOARDS_DIR, f), 'utf-8'));
      if (b && b.format === 'trail/1' && Array.isArray(b.nodes)) out.push(b);
    } catch { /* archivo roto: se ignora */ }
  }
  return out;
}

const boards = loadBoards();
const lines = ['# Proyectos', '', '_Visión general generada desde `boards/*.json` (formato trail/1). Para regenerarla: `node tools/generar_md.mjs`._', ''];
for (const board of boards) {
  const byId = new Map(board.nodes.map((n) => [n.id, n]));
  const byStatus = {};
  board.nodes.forEach((n) => { byStatus[n.status] = (byStatus[n.status] || 0) + 1; });
  lines.push('## Tablero: ' + board.title, '');
  lines.push(`- ${board.nodes.length} casillas, ${board.edges.length} dependencias. Por estado: ` + Object.entries(byStatus).map(([k, v]) => `${k} (${v})`).join(', '), '');
  board.nodes.forEach((n, i) => {
    lines.push(`### ${i + 1}. ${n.title}`, '',
      `- **Tipo:** ${TYPE_LABEL[n.type] || n.type} · **Estado:** ${n.status}` + (n.progress === null || n.progress === undefined ? '' : ` · **Avance:** ${n.progress}%`));
    if (n.notes) lines.push(`- **Notas:** ${n.notes}`);
    if (Array.isArray(n.steps) && n.steps.length) lines.push('- **Subpasos:** ' + n.steps.map((s) => (s.done ? '☑' : '☐') + ' ' + s.text).join('; '));
    if (n.links.length) lines.push('- **Enlaces:** ' + n.links.map((l) => `<${l}>`).join(', '));
    const out = board.edges.filter((e) => e.from === n.id);
    if (out.length) lines.push('- **Depende de:** ' + out.map((e) => (e.label ? e.label + ' → ' : '') + (byId.get(e.to) || { title: e.to }).title).join('; '));
    lines.push('');
  });
}
writeFileSync(join(ROOT, 'proyectos.md'), lines.join('\n'), 'utf-8');
console.log(`proyectos.md regenerado desde ${boards.length} tablero(s).`);

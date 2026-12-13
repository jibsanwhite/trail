// mcp-core.mjs — Núcleo del servidor MCP de Trail.
//
// Aquí vive toda la lógica: herramientas, validación, auditoría y el despacho
// de mensajes JSON-RPC. Los transportes (stdio en server.mjs, HTTP en http.mjs)
// son adaptadores finos sobre este módulo, para que las reglas no se dupliquen.
//
// Sin dependencias: solo Node (>= 18).
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, appendFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { analyzeRoute, validateRoute, projectPath, VERSION } = require('./analyze.js');

const ROOT = dirname(fileURLToPath(import.meta.url));
const BOARDS_DIR = process.env.RUTA_BOARDS_DIR || join(ROOT, 'boards');
const AUDIT_LOG = process.env.RUTA_AUDIT_LOG || join(BOARDS_DIR, '.audit.log');
const READ_ONLY = /^(1|true|si|sí|yes)$/i.test(String(process.env.TRAIL_MCP_READONLY || ''));
const WRITE_TOOLS = new Set(['crear_mapa', 'crear_actualizar_casilla', 'cambiar_estado', 'gestionar_dependencia', 'borrar_casilla', 'promover_idea']);

// Perfil de herramientas: 'full', 'readonly' (solo consulta) o lista explícita
// en TRAIL_MCP_TOOLS. Recortar la lista ahorra los tokens de las definiciones
// que el modelo no va a usar, y se pagan en cada turno de la conversación.
const PERFIL = String(process.env.TRAIL_MCP_PROFILE || '').trim().toLowerCase();
const LISTA_EXPLICITA = String(process.env.TRAIL_MCP_TOOLS || '')
  .split(',').map((s) => s.trim()).filter(Boolean);
export const perfil = LISTA_EXPLICITA.length ? 'personalizado' : (PERFIL === 'readonly' ? 'readonly' : 'full');
let CLIENT = { name: process.env.TRAIL_AGENT || 'mcp', version: '' };

let PRODUCT = { name: 'Trail', version: '0.1.0' };
try {
  const cfg = JSON.parse(readFileSync(join(ROOT, 'config.json'), 'utf-8'));
  if (cfg && typeof cfg.name === 'string' && cfg.name) PRODUCT = { name: cfg.name, version: cfg.version || '0.1.0' };
} catch { /* config.json opcional; se usa el valor por defecto */ }

export const serverName = PRODUCT.name.toLowerCase().replace(/[^a-z0-9-]/g, '') || 'trail';
export const serverVersion = PRODUCT.version;
export const isReadOnly = READ_ONLY;

export function setClient(info) {
  if (info && typeof info.name === 'string' && info.name) {
    CLIENT = { name: info.name, version: typeof info.version === 'string' ? info.version : '' };
  }
}

function boardPath(key) {
  if (!/^[a-z0-9-]{2,64}$/.test(key)) throw new Error('key inválida: usa a-z0-9- entre 2 y 64 caracteres');
  return join(BOARDS_DIR, key + '.json');
}
function readBoard(key) {
  const raw = readFileSync(boardPath(key), 'utf-8');
  const board = JSON.parse(raw);
  const v = validateRoute(board);
  if (!v.ok) throw new Error('mapa inválido: ' + v.problems.join('; '));
  return board;
}
function writeBoard(board) {
  const v = validateRoute(board);
  if (!v.ok) throw new Error('mapa inválido: ' + v.problems.join('; '));
  mkdirSync(BOARDS_DIR, { recursive: true });
  writeFileSync(boardPath(board.key), JSON.stringify(board, null, 2) + '\n', 'utf-8');
  // Mantener el manifiesto al día.
  try {
    const idxPath = join(BOARDS_DIR, 'index.json');
    const idx = existsSync(idxPath) ? JSON.parse(readFileSync(idxPath, 'utf-8')) : { boards: [] };
    if (!idx.boards.some((b) => b.key === board.key)) {
      idx.boards.push({ key: board.key, title: board.title, updated: new Date().toISOString().slice(0, 10), nodes: board.nodes.length });
    } else {
      const row = idx.boards.find((b) => b.key === board.key);
      row.title = board.title; row.nodes = board.nodes.length;
      row.updated = new Date().toISOString().slice(0, 10);
    }
    writeFileSync(idxPath, JSON.stringify(idx, null, 2) + '\n', 'utf-8');
  } catch { /* el manifiesto es un extra; el mapa ya quedó guardado */ }
  return board;
}
function uid() {
  return 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
function toMarkdown(board) {
  const byId = new Map(board.nodes.map((n) => [n.id, n]));
  const lines = ['# ' + board.title, ''];
  board.nodes.forEach((n, i) => {
    lines.push('## ' + (i + 1) + '. ' + n.title, '', 'Tipo: ' + n.type + ' · Estado: ' + n.status + (n.progress === null || n.progress === undefined ? '' : ' · Avance: ' + n.progress + '%'));
    if (n.notes) lines.push('', n.notes);
    if (Array.isArray(n.steps) && n.steps.length) lines.push('', '### Subpasos', '', ...n.steps.map((s) => (s.done ? '- [x] ' : '- [ ] ') + s.text));
    if (n.links.length) lines.push('', '### Enlaces', '', ...n.links.map((l) => '- <' + l + '>'));
    const out = board.edges.filter((e) => e.from === n.id);
    if (out.length) lines.push('', '### Depende de', '', ...out.map((e) => '- ' + (e.label ? e.label + ' → ' : '') + (byId.get(e.to) || { title: e.to }).title));
    lines.push('');
  });
  return lines.join('\n');
}

export const TOOLS = [
  { name: 'listar_mapas', description: 'Lista los mapas (tableros) disponibles en boards/, con título y número de casillas.', inputSchema: { type: 'object', properties: {}, additionalProperties: false } },
  { name: 'leer_mapa', description: 'Lee un mapa completo en formato trail/1 por su clave.', inputSchema: { type: 'object', properties: { key: { type: 'string', description: 'Clave del mapa, p. ej. ejemplo' } }, required: ['key'], additionalProperties: false } },
  { name: 'crear_mapa', description: 'Crea un mapa vacío nuevo en formato trail/1.', inputSchema: { type: 'object', properties: { key: { type: 'string' }, title: { type: 'string' } }, required: ['key', 'title'], additionalProperties: false } },
  { name: 'crear_actualizar_casilla', description: 'Crea una casilla o actualiza una existente por id. El esquema lista los campos válidos.', inputSchema: { type: 'object', properties: { key: { type: 'string' }, node: { type: 'object', properties: { id: { type: 'string' }, type: { type: 'string' }, status: { type: 'string' }, progress: { type: ['number', 'null'] }, title: { type: 'string' }, notes: { type: 'string' }, owner: { type: 'string' }, links: { type: 'array', items: { type: 'string' } }, steps: { type: 'array', items: { type: 'object', properties: { text: { type: 'string' }, done: { type: 'boolean' }, check: { type: 'boolean' } }, required: ['text'], additionalProperties: false } }, proc: { type: 'object', properties: { key: { type: 'string' }, updated: { type: 'string' } }, required: ['key'], additionalProperties: false }, subboard: { type: 'string' }, created: { type: 'string' }, kind: { type: 'string' }, verify: { type: 'string' }, keywords: { type: 'array', items: { type: 'string' } }, next: { type: 'string' }, origen: { type: 'string' }, rev: { type: 'string' }, x: { type: 'number' }, y: { type: 'number' }, w: { type: 'number' }, h: { type: 'number' } }, required: ['title'], additionalProperties: false } }, required: ['key', 'node'], additionalProperties: false } },
  { name: 'cambiar_estado', description: 'Cambia el estado de una casilla (idea, en-curso, bloqueado o hecho).', inputSchema: { type: 'object', properties: { key: { type: 'string' }, id: { type: 'string' }, status: { type: 'string', enum: ['idea', 'en-curso', 'bloqueado', 'hecho'] } }, required: ['key', 'id', 'status'], additionalProperties: false } },
  { name: 'promover_idea', description: 'Convierte una casilla en su propio tablero: crea el mapa hijo, pasa sus subpasos a casillas y deja la original enlazada con subboard.', inputSchema: { type: 'object', properties: { key: { type: 'string' }, id: { type: 'string' }, nueva: { type: 'string', description: 'clave del tablero nuevo (a-z0-9-)' }, titulo: { type: 'string' } }, required: ['key', 'id', 'nueva'], additionalProperties: false } },
  { name: 'borrar_casilla', description: 'Envía una casilla a la papelera del tablero (nunca la borra del todo). Se puede recuperar.', inputSchema: { type: 'object', properties: { key: { type: 'string' }, id: { type: 'string' } }, required: ['key', 'id'], additionalProperties: false } },
  { name: 'gestionar_dependencia', description: 'Añade o quita una dependencia entre dos casillas (from depende de to).', inputSchema: { type: 'object', properties: { key: { type: 'string' }, accion: { type: 'string', enum: ['anadir', 'quitar'] }, from: { type: 'string' }, to: { type: 'string' }, label: { type: 'string' } }, required: ['key', 'accion', 'from', 'to'], additionalProperties: false } },
  { name: 'analizar_mapa', description: 'Análisis determinista del mapa: avance, bloqueados, en espera, listos, próximo paso, huérfanos, ciclos y problemas.', inputSchema: { type: 'object', properties: { key: { type: 'string' } }, required: ['key'], additionalProperties: false } },
  { name: 'proyectar_camino', description: 'Camino al futuro de una casilla: requisitos en orden, camino crítico, lo que desbloquea y el siguiente paso concreto. Solo lee el grafo.', inputSchema: { type: 'object', properties: { key: { type: 'string' }, id: { type: 'string', description: 'Casilla objetivo' } }, required: ['key', 'id'], additionalProperties: false } },
  { name: 'historial_auditoria', description: 'Últimas escrituras registradas por el servidor MCP: cliente, herramienta, casilla y antes/después. Solo lectura.', inputSchema: { type: 'object', properties: { limite: { type: 'number', description: 'Cuántas entradas devolver (1-500, por defecto 50)' } }, additionalProperties: false } },
  { name: 'exportar_mapa', description: 'Exporta un mapa como guía Markdown (formato) o JSON (json).', inputSchema: { type: 'object', properties: { key: { type: 'string' }, formato: { type: 'string', enum: ['md', 'json'] } }, required: ['key'], additionalProperties: false } },
];

const NOMBRES_LECTURA = new Set(['listar_mapas', 'leer_mapa', 'analizar_mapa', 'proyectar_camino', 'historial_auditoria', 'exportar_mapa']);
export const TOOLS_VISIBLES = LISTA_EXPLICITA.length
? TOOLS.filter((t) => LISTA_EXPLICITA.includes(t.name))
: (perfil === 'readonly' ? TOOLS.filter((t) => NOMBRES_LECTURA.has(t.name)) : TOOLS);

function textResult(obj) {
  return { content: [{ type: 'text', text: typeof obj === 'string' ? obj : JSON.stringify(obj, null, 2) }] };
}
function errorResult(message) {
  return { content: [{ type: 'text', text: 'Error: ' + message }], isError: true };
}

function nodeSummary(n) {
  if (!n) return null;
  return {
    id: n.id, title: n.title, type: n.type, status: n.status,
    progress: n.progress === undefined ? null : n.progress,
    x: n.x, y: n.y, w: n.w === undefined ? null : n.w, h: n.h === undefined ? null : n.h
  };
}

// Registro de auditoría: una línea JSON por escritura. Nunca rompe la operación
// que se está guardando; si no se puede escribir, se avisa por stderr.
function audit(entry) {
  const row = { ts: new Date().toISOString(), client: CLIENT.name, clientVersion: CLIENT.version || null, ...entry };
  try {
    mkdirSync(BOARDS_DIR, { recursive: true });
    appendFileSync(AUDIT_LOG, JSON.stringify(row) + '\n', 'utf-8');
  } catch (e) {
    process.stderr.write('auditoría no escrita: ' + e.message + '\n');
  }
}

function readAudit(limit) {
  if (!existsSync(AUDIT_LOG)) return [];
  const lines = readFileSync(AUDIT_LOG, 'utf-8').split('\n').filter(Boolean);
  const out = [];
  for (let i = lines.length - 1; i >= 0 && out.length < limit; i--) {
    try { out.push(JSON.parse(lines[i])); } catch { /* línea rota: se ignora */ }
  }
  return out;
}

export function callTool(name, args) {
  args = args || {};
  if (!TOOLS_VISIBLES.some((t) => t.name === name)) {
    throw new Error('herramienta no disponible en este perfil (' + perfil + '): ' + name);
  }
  if (READ_ONLY && WRITE_TOOLS.has(name)) {
    throw new Error('servidor MCP en modo solo lectura (TRAIL_MCP_READONLY=1); ' + name + ' no está permitido');
  }
  switch (name) {
    case 'listar_mapas': {
      const out = [];
      if (existsSync(BOARDS_DIR)) {
        for (const f of readdirSync(BOARDS_DIR).filter((x) => x.endsWith('.json') && x !== 'index.json')) {
          try {
            const b = JSON.parse(readFileSync(join(BOARDS_DIR, f), 'utf-8'));
            out.push({ key: b.key, title: b.title, nodes: (b.nodes || []).length, edges: (b.edges || []).length });
          } catch { /* archivo roto: se ignora en el listado */ }
        }
      }
      return textResult({ format: VERSION, boards: out });
    }
    case 'leer_mapa':
      return textResult(readBoard(args.key));
    case 'crear_mapa': {
      if (existsSync(boardPath(args.key))) throw new Error('ya existe un mapa con clave ' + args.key);
      const board = { format: VERSION, key: args.key, title: args.title, nodes: [], edges: [] };
      const saved = writeBoard(board);
      audit({ tool: 'crear_mapa', key: saved.key, before: null, after: { key: saved.key, title: saved.title } });
      return textResult(saved);
    }
    case 'crear_actualizar_casilla': {
      const board = readBoard(args.key);
      const n = args.node || {};
      if (!n.title || !String(n.title).trim()) throw new Error('la casilla necesita un título');
      const existing = n.id ? board.nodes.find((x) => x.id === n.id) : null;
      const before = existing ? nodeSummary(existing) : null;
      const node = existing || { id: n.id || uid(), type: 'task', status: 'idea', progress: null, title: '', notes: '', owner: '', links: [], x: 0, y: 0 };
      for (const f of ['type', 'status', 'progress', 'title', 'notes', 'owner', 'links', 'steps', 'proc', 'subboard', 'created', 'kind', 'verify', 'keywords', 'next', 'origen', 'rev', 'x', 'y', 'w', 'h']) {
        if (n[f] !== undefined) node[f] = n[f];
      }
      if (!existing) board.nodes.push(node);
      writeBoard(board);
      audit({ tool: 'crear_actualizar_casilla', key: board.key, node: node.id, before: before, after: nodeSummary(node) });
      return textResult({ ok: true, node });
    }
    case 'cambiar_estado': {
      const board = readBoard(args.key);
      const node = board.nodes.find((x) => x.id === args.id);
      if (!node) throw new Error('casilla no encontrada: ' + args.id);
      const before = node.status;
      node.status = args.status;
      writeBoard(board);
      audit({ tool: 'cambiar_estado', key: board.key, node: node.id, title: node.title, before: { status: before }, after: { status: node.status } });
      return textResult({ ok: true, id: node.id, title: node.title, status: node.status });
    }
    case 'gestionar_dependencia': {
      const board = readBoard(args.key);
      const has = (id) => board.nodes.some((x) => x.id === id);
      if (!has(args.from) || !has(args.to)) throw new Error('from/to deben ser casillas del mapa');
      if (args.from === args.to) throw new Error('una casilla no puede depender de sí misma');
      if (args.accion === 'anadir') {
        const e = board.edges.find((x) => x.from === args.from && x.to === args.to);
        if (e) { if (args.label !== undefined) e.label = args.label; }
        else board.edges.push({ id: 'dep-' + args.from + '-' + args.to, from: args.from, to: args.to, label: args.label || '' });
      } else {
        // Regla del proyecto: nada se borra de verdad. La conexión va a la papelera.
        const fuera = board.edges.filter((x) => x.from === args.from && x.to === args.to);
        board.edges = board.edges.filter((x) => !(x.from === args.from && x.to === args.to));
        if (fuera.length) {
          board.trash = (board.trash || []).concat(fuera.map((e) => ({
            edge: e, deletedAt: new Date().toISOString(), deletedBy: CLIENT.name || 'mcp',
          })));
        }
      }
      writeBoard(board);
      audit({ tool: 'gestionar_dependencia', key: board.key, accion: args.accion, from: args.from, to: args.to, label: args.label || '' });
      return textResult({ ok: true, accion: args.accion, from: args.from, to: args.to });
    }
    case 'promover_idea': {
      const board = readBoard(args.key);
      const idx = board.nodes.findIndex((x) => x.id === args.id);
      if (idx < 0) throw new Error('no existe la casilla ' + args.id);
      if (!/^[a-z0-9-]{2,64}$/.test(args.nueva)) throw new Error('la clave del tablero nuevo no es válida');
      if (args.nueva === board.key) throw new Error('el tablero nuevo no puede ser el mismo');
      const origen = board.nodes[idx];
      if (origen.subboard) throw new Error('esa casilla ya abre el tablero ' + origen.subboard);
      const hijo = {
        format: 'trail/1',
        key: args.nueva,
        title: args.titulo || origen.title,
        description: '',
        nodes: [],
        edges: [],
      };
      // Cada subpaso de la casilla pasa a ser una casilla del tablero nuevo.
      const pasos = Array.isArray(origen.steps) ? origen.steps : [];
      pasos.forEach((st, i) => {
        hijo.nodes.push({
          id: 'paso-' + (i + 1),
          type: 'task',
          status: st.done ? 'hecho' : 'idea',
          progress: st.done ? 100 : 0,
          title: String(st.text || st.title || 'Paso ' + (i + 1)).slice(0, 120),
          notes: '',
          owner: origen.owner || '',
          links: [],
          x: 120 + (i % 4) * 280,
          y: 120 + Math.floor(i / 4) * 160,
          created: new Date().toISOString().slice(0, 10),
        });
        if (i > 0) hijo.edges.push({ id: 'dep-paso-' + i + '-paso-' + (i + 1), from: 'paso-' + (i + 1), to: 'paso-' + i, label: '' });
      });
      const hv = validateRoute(hijo);
      if (!hv.ok) throw new Error('el tablero nuevo no valida: ' + hv.problems.join('; '));
      // La casilla original queda como puerta al tablero nuevo, sin sus subpasos.
      origen.subboard = args.nueva;
      origen.steps = [];
      writeBoard(hijo);
      writeBoard(board);
      audit({ tool: 'promover_idea', key: board.key, node: origen.id, tableroNuevo: args.nueva, pasos: pasos.length });
      return textResult({ ok: true, tablero: args.nueva, casillas: hijo.nodes.length, enlazada: origen.id });
    }
    case 'borrar_casilla': {
      const board = readBoard(args.key);
      const idx = board.nodes.findIndex((x) => x.id === args.id);
      if (idx < 0) throw new Error('no existe la casilla ' + args.id);
      const node = board.nodes[idx];
      const colgantes = board.edges.filter((e) => e.from === node.id || e.to === node.id);
      board.nodes.splice(idx, 1);
      board.edges = board.edges.filter((e) => e.from !== node.id && e.to !== node.id);
      board.trash = (board.trash || []).concat([{
        node, edges: colgantes, deletedAt: new Date().toISOString(), deletedBy: CLIENT.name || 'mcp',
      }]);
      writeBoard(board);
      audit({ tool: 'borrar_casilla', key: board.key, node: node.id, before: node, after: null, papelera: true });
      return textResult({ ok: true, aPapelera: true, id: node.id, title: node.title, conexiones: colgantes.length });
    }
    case 'analizar_mapa':
      return textResult(analyzeRoute(readBoard(args.key)));
    case 'proyectar_camino':
      return textResult(projectPath(readBoard(args.key), args.id));
    case 'historial_auditoria': {
      const limit = Math.min(500, Math.max(1, Math.floor(Number(args.limite) || 50)));
      const entries = readAudit(limit);
      return textResult({ ok: true, total: entries.length, limite: limit, entries });
    }
    case 'exportar_mapa': {
      const board = readBoard(args.key);
      return textResult(args.formato === 'json' ? JSON.stringify(board, null, 2) : toMarkdown(board));
    }
    default:
      throw new Error('herramienta desconocida: ' + name);
  }
}

// Despacha un mensaje JSON-RPC ya parseado y devuelve la respuesta, o null si
// no corresponde responder (notificaciones y respuestas entrantes).
export function handleMessage(msg) {
  if (typeof msg !== 'object' || msg === null || Array.isArray(msg) || msg.jsonrpc !== '2.0') {
    return { jsonrpc: '2.0', id: msg && msg.id !== undefined ? msg.id : null, error: { code: -32600, message: 'petición inválida' } };
  }
  if (typeof msg.method !== 'string') {
    // Respuesta o mensaje sin método: no se contesta.
    return null;
  }
  if (msg.method.startsWith('notifications/')) return null;
  const id = msg.id === undefined ? null : msg.id;
  try {
    if (msg.method === 'initialize') {
      setClient((msg.params && msg.params.clientInfo) || {});
      return { jsonrpc: '2.0', id, result: { protocolVersion: '2024-11-05', capabilities: { tools: {} }, serverInfo: { name: serverName, version: serverVersion } } };
    }
    if (msg.method === 'ping') return { jsonrpc: '2.0', id, result: {} };
    if (msg.method === 'tools/list') return { jsonrpc: '2.0', id, result: { tools: TOOLS_VISIBLES } };
    if (msg.method === 'tools/call') {
      const p = msg.params || {};
      try { return { jsonrpc: '2.0', id, result: callTool(p.name, p.arguments || {}) }; }
      catch (e) { return { jsonrpc: '2.0', id, result: errorResult(e.message) }; }
    }
    return { jsonrpc: '2.0', id, error: { code: -32601, message: 'método desconocido: ' + msg.method } };
  } catch (e) {
    return { jsonrpc: '2.0', id, error: { code: -32603, message: e.message } };
  }
}

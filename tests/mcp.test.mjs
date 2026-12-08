// mcp.test.mjs — el servidor MCP por stdio: proyección, auditoría y solo lectura.
//
// Se lanza el servidor real como proceso hijo y se le habla JSON-RPC por líneas,
// que es exactamente lo que hace un cliente MCP. Nada simulado.
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import readline from 'node:readline';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SERVER = join(root, 'server.mjs');
let dir;

before(() => { dir = mkdtempSync(join(tmpdir(), 'trail-mcp-')); });
after(() => { try { rmSync(dir, { recursive: true, force: true }); } catch { /* nada */ } });

function startServer(env) {
  const child = spawn(process.execPath, [SERVER], {
    env: { ...process.env, RUTA_BOARDS_DIR: dir, RUTA_AUDIT_LOG: join(dir, '.audit.log'), ...env },
    stdio: ['pipe', 'pipe', 'pipe']
  });
  const rl = readline.createInterface({ input: child.stdout });
  const pending = new Map();
  let seq = 0;
  rl.on('line', (line) => {
    let msg;
    try { msg = JSON.parse(line); } catch { return; }
    if (msg.id !== undefined && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    }
  });
  child.stderr.on('data', () => { /* el servidor avisa por stderr; no rompe la prueba */ });
  function rpc(method, params) {
    const id = ++seq;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
      setTimeout(() => {
        if (pending.has(id)) { pending.delete(id); reject(new Error('sin respuesta a ' + method)); }
      }, 4000).unref();
    });
  }
  async function tool(name, args) {
    const r = await rpc('tools/call', { name, arguments: args || {} });
    const text = r && r.content && r.content[0] ? r.content[0].text : '';
    if (r && r.isError) throw new Error(text);
    return text;
  }
  async function toolJson(name, args) { return JSON.parse(await tool(name, args)); }
  async function close() { child.stdin.end(); child.kill(); }
  return { rpc, tool, toolJson, close, child };
}

describe('servidor MCP', () => {
  test('proyecta el camino, escribe auditoría y la devuelve', async () => {
    const s = startServer({ TRAIL_AGENT: 'prueba-automatica' });
    try {
      await s.rpc('initialize', { protocolVersion: '2024-11-05', clientInfo: { name: 'cliente-test', version: '1.0.0' } });
      assert.equal((await s.rpc('ping')).content === undefined, true);

      const list = await s.rpc('tools/list');
      const names = list.tools.map((t) => t.name);
      assert.ok(names.includes('proyectar_camino'));
      assert.ok(names.includes('historial_auditoria'));

      await s.tool('crear_mapa', { key: 'prueba', title: 'Prueba' });
      await s.tool('crear_actualizar_casilla', { key: 'prueba', node: { id: 'a', title: 'Base', status: 'hecho', type: 'task' } });
      await s.tool('crear_actualizar_casilla', { key: 'prueba', node: { id: 'b', title: 'Paso', status: 'en-curso', type: 'task' } });
      await s.tool('gestionar_dependencia', { key: 'prueba', accion: 'anadir', from: 'b', to: 'a' });

      const p = await s.toolJson('proyectar_camino', { key: 'prueba', id: 'b' });
      assert.equal(p.ok, true);
      assert.deepEqual(p.prerequisites.map((n) => n.id), ['a']);
      assert.deepEqual(p.criticalPath.map((n) => n.id), ['a', 'b']);

      const audit = await s.toolJson('historial_auditoria', { limite: 10 });
      assert.ok(audit.entries.length >= 4);
      assert.equal(audit.entries[0].tool, 'gestionar_dependencia', 'la última escritura va primero');
      assert.equal(audit.entries[0].client, 'cliente-test');

      assert.ok(existsSync(join(dir, '.audit.log')));
      const rows = readFileSync(join(dir, '.audit.log'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
      assert.ok(rows.some((r) => r.tool === 'crear_actualizar_casilla' && r.after && r.after.title === 'Paso'));
      assert.ok(rows.some((r) => r.tool === 'gestionar_dependencia' && r.from === 'b' && r.to === 'a'));
    } finally { await s.close(); }
  });

  test('en modo solo lectura rechaza escribir pero deja consultar', async () => {
    const s = startServer({ TRAIL_MCP_READONLY: '1' });
    try {
      await s.rpc('initialize', { protocolVersion: '2024-11-05', clientInfo: { name: 'consulta' } });
      await assert.rejects(
        () => s.tool('crear_actualizar_casilla', { key: 'prueba', node: { id: 'z', title: 'No debe entrar' } }),
        /solo lectura/
      );
      const a = await s.toolJson('analizar_mapa', { key: 'prueba' });
      assert.equal(a.ok, true);
      const p = await s.toolJson('proyectar_camino', { key: 'prueba', id: 'b' });
      assert.equal(p.ok, true);
    } finally { await s.close(); }
  });
});

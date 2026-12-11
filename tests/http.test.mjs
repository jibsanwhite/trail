// http.test.mjs — el transporte HTTP del MCP de Trail.
//
// Se lanza el servidor real (http.mjs) como proceso hijo y se le habla HTTP,
// igual que un cliente remoto. Comprueba token obligatorio, salud sin token,
// el ciclo initialize → tools/list → tools/call y el modo solo lectura.
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { request } from 'node:http';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SERVER = join(root, 'http.mjs');
const TOKEN = 'token-de-prueba-0123456789abcdef';
let dir;

before(() => { dir = mkdtempSync(join(tmpdir(), 'trail-mcp-http-')); });
after(() => { try { rmSync(dir, { recursive: true, force: true }); } catch { /* nada */ } });

function board(key, title) {
  return {
    format: 'trail/1', key, title,
    nodes: [{ id: 'a', type: 'task', status: 'idea', progress: null, title: 'Primera', notes: '', owner: '', links: [], x: 0, y: 0 }],
    edges: []
  };
}

async function startServer(env) {
  const port = 18000 + Math.floor(Math.random() * 2000);
  const child = spawn(process.execPath, [SERVER], {
    env: {
      ...process.env,
      RUTA_BOARDS_DIR: dir,
      RUTA_AUDIT_LOG: join(dir, '.audit.log'),
      TRAIL_MCP_HOST: '127.0.0.1',
      TRAIL_MCP_PORT: String(port),
      TRAIL_MCP_TOKEN: TOKEN,
      ...env
    },
    stdio: ['ignore', 'ignore', 'pipe']
  });
  let stderr = '';
  child.stderr.on('data', (d) => { stderr += d.toString(); });
  const base = `http://127.0.0.1:${port}`;

  // Espera activa corta: el proceso avisa en stderr, pero sondeamos igual.
  const deadline = Date.now() + 5000;
  for (;;) {
    try {
      // Cualquier respuesta HTTP significa que ya escucha. /healthz puede
      // contestar 421 si la prueba restringe los Host permitidos.
      await fetch(base + '/healthz');
      break;
    } catch { /* aún no escucha */ }
    if (Date.now() > deadline) { child.kill(); throw new Error('el servidor HTTP no arrancó: ' + stderr); }
    await new Promise((r) => setTimeout(r, 50));
  }

  async function post(body, headers) {
    const r = await fetch(base + '/mcp', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(headers || {}) },
      body: typeof body === 'string' ? body : JSON.stringify(body)
    });
    const text = await r.text();
    return { status: r.status, json: text ? JSON.parse(text) : null };
  }
  const auth = { authorization: 'Bearer ' + TOKEN };
  let seq = 0;
  async function rpc(method, params) {
    const { status, json } = await post({ jsonrpc: '2.0', id: ++seq, method, params }, auth);
    assert.equal(status, 200, 'HTTP ' + status);
    if (json.error) throw new Error(json.error.message);
    return json.result;
  }
  async function toolJson(name, args) {
    const r = await rpc('tools/call', { name, arguments: args || {} });
    if (r.isError) throw new Error(r.content[0].text);
    return JSON.parse(r.content[0].text);
  }
  function close() { child.kill(); }
  return { base, post, rpc, toolJson, close, auth };
}

describe('MCP por HTTP', () => {
  test('exige token, publica salud sin token y responde el ciclo MCP', async () => {
    writeFileSync(join(dir, 'ejemplo.json'), JSON.stringify(board('ejemplo', 'Ejemplo'), null, 2));
    const s = await startServer();
    try {
      const salud = await fetch(s.base + '/healthz');
      assert.equal(salud.status, 200);
      const info = await salud.json();
      assert.equal(info.ok, true);
      assert.equal(info.readonly, false);

      const sinToken = await s.post({ jsonrpc: '2.0', id: 1, method: 'tools/list' });
      assert.equal(sinToken.status, 401);

      const tokenMalo = await s.post({ jsonrpc: '2.0', id: 1, method: 'tools/list' }, { authorization: 'Bearer otro-token-cualquiera' });
      assert.equal(tokenMalo.status, 401);

      const init = await s.rpc('initialize', { clientInfo: { name: 'prueba-http', version: '1.0' } });
      assert.equal(init.protocolVersion, '2024-11-05');
      assert.ok(init.serverInfo.name);

      const lista = await s.rpc('tools/list');
      assert.equal(lista.tools.length, 12);

      const mapas = await s.toolJson('listar_mapas');
      assert.equal(mapas.boards[0].key, 'ejemplo');

      const leido = await s.toolJson('leer_mapa', { key: 'ejemplo' });
      assert.equal(leido.title, 'Ejemplo');

      // Una escritura real por HTTP deja rastro en la auditoría.
      await s.toolJson('cambiar_estado', { key: 'ejemplo', id: 'a', status: 'en-curso' });
      const hist = await s.toolJson('historial_auditoria', { limite: 5 });
      assert.equal(hist.entries[0].tool, 'cambiar_estado');
      assert.equal(hist.entries[0].client, 'prueba-http');
    } finally { s.close(); }
  });

  test('una notificación no devuelve cuerpo y el JSON roto da -32700', async () => {
    const s = await startServer();
    try {
      const notif = await s.post({ jsonrpc: '2.0', method: 'notifications/initialized' }, s.auth);
      assert.equal(notif.status, 204);
      assert.equal(notif.json, null);

      const roto = await s.post('{no es json', s.auth);
      assert.equal(roto.status, 200);
      assert.equal(roto.json.error.code, -32700);

      const metodos = await s.post({ jsonrpc: '2.0', id: 9, method: 'no/existe' }, s.auth);
      assert.equal(metodos.json.error.code, -32601);

      const getMal = await fetch(s.base + '/mcp');
      assert.equal(getMal.status, 405);
    } finally { s.close(); }
  });

  test('TRAIL_MCP_READONLY bloquea escrituras también por HTTP', async () => {
    const s = await startServer({ TRAIL_MCP_READONLY: '1' });
    try {
      const salud = await (await fetch(s.base + '/healthz')).json();
      assert.equal(salud.readonly, true);

      const lectura = await s.toolJson('listar_mapas');
      assert.ok(Array.isArray(lectura.boards));

      const r = await s.rpc('tools/call', { name: 'cambiar_estado', arguments: { key: 'ejemplo', id: 'a', status: 'hecho' } });
      assert.equal(r.isError, true);
      assert.match(r.content[0].text, /solo lectura/);
    } finally { s.close(); }
  });

  test('rechaza Host ajeno, Origin de navegador y cuerpo text/plain', async () => {
    const s = await startServer();
    const puerto = Number(new URL(s.base).port);
    const init = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} });

    function crudo(cabeceras) {
      return new Promise((resolve, reject) => {
        const req = request(
          { host: '127.0.0.1', port: puerto, path: '/mcp', method: 'POST', headers: cabeceras },
          (res) => {
            let cuerpo = '';
            res.on('data', (d) => { cuerpo += d; });
            res.on('end', () => resolve({ status: res.statusCode, cuerpo }));
          }
        );
        req.on('error', reject);
        req.end(init);
      });
    }

    try {
      const hostAjeno = await crudo({
        host: 'evil.example', 'content-type': 'application/json',
        authorization: 'Bearer ' + TOKEN
      });
      assert.equal(hostAjeno.status, 421, 'un Host ajeno debe cortarse antes del token');

      const origenAjeno = await crudo({
        host: '127.0.0.1:' + puerto, origin: 'https://evil.example',
        'content-type': 'application/json', authorization: 'Bearer ' + TOKEN
      });
      assert.equal(origenAjeno.status, 403);

      const cuerpoSimple = await crudo({
        host: '127.0.0.1:' + puerto, 'content-type': 'text/plain',
        authorization: 'Bearer ' + TOKEN
      });
      assert.equal(cuerpoSimple.status, 415, 'un POST simple sin preflight no debe llegar al parser');

      const propio = await crudo({
        host: '127.0.0.1:' + puerto, 'content-type': 'application/json',
        authorization: 'Bearer ' + TOKEN
      });
      assert.equal(propio.status, 200);
      assert.equal(JSON.parse(propio.cuerpo).result.protocolVersion, '2024-11-05');
    } finally { s.close(); }
  });

  test('TRAIL_MCP_ALLOWED_HOSTS y ALLOWED_ORIGINS abren solo lo declarado', async () => {
    const s = await startServer({
      TRAIL_MCP_ALLOWED_HOSTS: 'mcp.ejemplo.test',
      TRAIL_MCP_ALLOWED_ORIGINS: 'https://panel.ejemplo.test'
    });
    const puerto = Number(new URL(s.base).port);
    const init = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} });

    function crudo(cabeceras) {
      return new Promise((resolve, reject) => {
        const req = request(
          { host: '127.0.0.1', port: puerto, path: '/mcp', method: 'POST', headers: cabeceras },
          (res) => {
            let cuerpo = '';
            res.on('data', (d) => { cuerpo += d; });
            res.on('end', () => resolve({ status: res.statusCode, cuerpo }));
          }
        );
        req.on('error', reject);
        req.end(init);
      });
    }

    try {
      const declarado = await crudo({
        host: 'mcp.ejemplo.test', origin: 'https://panel.ejemplo.test',
        'content-type': 'application/json', authorization: 'Bearer ' + TOKEN
      });
      assert.equal(declarado.status, 200);

      // Con lista explícita, loopback deja de estar permitido.
      const loopback = await crudo({
        host: '127.0.0.1:' + puerto, 'content-type': 'application/json',
        authorization: 'Bearer ' + TOKEN
      });
      assert.equal(loopback.status, 421);
    } finally { s.close(); }
  });

  test('sin token configurado el proceso no abre el puerto', async () => {
    const child = spawn(process.execPath, [SERVER], {
      env: { ...process.env, TRAIL_MCP_TOKEN: '', TRAIL_MCP_PORT: '18999' },
      stdio: ['ignore', 'ignore', 'pipe']
    });
    let stderr = '';
    child.stderr.on('data', (d) => { stderr += d.toString(); });
    const code = await new Promise((resolve) => child.on('exit', resolve));
    assert.notEqual(code, 0);
    assert.match(stderr, /TRAIL_MCP_TOKEN/);
  });
});

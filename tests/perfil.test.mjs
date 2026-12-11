// perfil.test.mjs — perfiles de herramientas del MCP (contexto más barato).
//
// Cada definición de herramienta viaja al modelo en cada turno; recortar la
// lista es la forma más directa de bajar ese coste sin tocar el resto.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SERVER = join(root, 'server.mjs');

const mapa = {
  format: 'trail/1',
  key: 'ejemplo',
  title: 'Ejemplo',
  nodes: [{ id: 'a', type: 'task', status: 'idea', progress: null, title: 'Primera', notes: '', owner: '', links: [], x: 0, y: 0 }],
  edges: []
};

async function conPerfil(env) {
  const dir = mkdtempSync(join(tmpdir(), 'trail-perfil-'));
  writeFileSync(join(dir, 'ejemplo.json'), JSON.stringify(mapa));
  const child = spawn(process.execPath, [SERVER], {
    env: { ...process.env, RUTA_BOARDS_DIR: dir, RUTA_AUDIT_LOG: join(dir, '.audit.log'), ...env },
    stdio: ['pipe', 'pipe', 'pipe']
  });

  const salida = [];
  child.stdout.on('data', (d) => salida.push(...d.toString().split('\n').filter(Boolean)));

  async function pedir(mensaje) {
    const antes = salida.length;
    child.stdin.write(JSON.stringify(mensaje) + '\n');
    const limite = Date.now() + 4000;
    for (;;) {
      if (salida.length > antes) return JSON.parse(salida[antes]);
      if (Date.now() > limite) throw new Error('sin respuesta del MCP');
      await new Promise((r) => setTimeout(r, 25));
    }
  }

  const init = await pedir({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { clientInfo: { name: 'perfil', version: '1' } } });
  assert.equal(init.result.protocolVersion, '2024-11-05');

  return {
    pedir,
    cerrar() {
      child.kill();
      try { rmSync(dir, { recursive: true, force: true }); } catch { /* nada */ }
    }
  };
}

describe('perfiles de herramientas', () => {
  test('por defecto publica las doce', async () => {
    const s = await conPerfil({});
    try {
      const r = await s.pedir({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
      assert.equal(r.result.tools.length, 12);
      const texto = JSON.stringify(r.result.tools);
      // Una definición recortada pesa menos en cada turno.
      // Doce herramientas con descripciones cortas: el techo se ajusta al catálogo
      // real, pero sigue impidiendo que las definiciones se desborden.
      assert.ok(texto.length < 4800, 'el listado completo no debe engordar: ' + texto.length);
    } finally { s.cerrar(); }
  });

  test('el perfil readonly deja solo consulta y rechaza escribir', async () => {
    const s = await conPerfil({ TRAIL_MCP_PROFILE: 'readonly' });
    try {
      const lista = await s.pedir({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
      const nombres = lista.result.tools.map((t) => t.name).sort();
      assert.deepEqual(nombres, ['analizar_mapa', 'exportar_mapa', 'historial_auditoria', 'leer_mapa', 'listar_mapas', 'proyectar_camino']);

      const escritura = await s.pedir({
        jsonrpc: '2.0', id: 3, method: 'tools/call',
        params: { name: 'cambiar_estado', arguments: { key: 'ejemplo', id: 'a', status: 'hecho' } }
      });
      assert.equal(escritura.result.isError, true);
      assert.match(escritura.result.content[0].text, /perfil/);

      const lectura = await s.pedir({
        jsonrpc: '2.0', id: 4, method: 'tools/call',
        params: { name: 'listar_mapas', arguments: {} }
      });
      assert.equal(lectura.result.isError, undefined);
      assert.equal(JSON.parse(lectura.result.content[0].text).boards[0].key, 'ejemplo');
    } finally { s.cerrar(); }
  });

  test('TRAIL_MCP_TOOLS fija una lista a mano', async () => {
    const s = await conPerfil({ TRAIL_MCP_TOOLS: 'leer_mapa,analizar_mapa' });
    try {
      const lista = await s.pedir({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
      assert.deepEqual(lista.result.tools.map((t) => t.name).sort(), ['analizar_mapa', 'leer_mapa']);

      const fuera = await s.pedir({
        jsonrpc: '2.0', id: 3, method: 'tools/call',
        params: { name: 'listar_mapas', arguments: {} }
      });
      assert.equal(fuera.result.isError, true);
    } finally { s.cerrar(); }
  });
});

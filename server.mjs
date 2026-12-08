// server.mjs — Transporte stdio del servidor MCP de Trail.
//
// JSON-RPC 2.0 por líneas sobre stdin/stdout. No abre puertos ni usa
// autenticación: el proceso lo lanza el cliente MCP en local (Claude Code,
// Codex, cualquier cliente con stdio). Toda la lógica —herramientas,
// validación y auditoría— vive en mcp-core.mjs, que comparte con el transporte
// HTTP de http.mjs.
//
// Uso con un cliente MCP (ejemplo Claude Code):
//   { "mcpServers": { "trail": { "command": "node", "args": ["/ruta/al/repo/server.mjs"] } } }
//
// Seguridad:
//   TRAIL_MCP_READONLY=1 deja el servidor en solo lectura.
//   Cada escritura queda en boards/.audit.log (JSON por línea) con el cliente
//   MCP que la hizo, el antes y el después. RUTA_AUDIT_LOG cambia el destino.
//   Para uso por red, usa http.mjs (token obligatorio), nunca expongas stdio.
import { handleMessage } from './mcp-core.mjs';

function write(payload) {
  process.stdout.write(JSON.stringify(payload) + '\n');
}

let buffer = '';
process.stdin.setEncoding('utf-8');
process.stdin.on('data', (chunk) => {
  buffer += chunk;
  let idx;
  while ((idx = buffer.indexOf('\n')) >= 0) {
    const line = buffer.slice(0, idx).trim();
    buffer = buffer.slice(idx + 1);
    if (!line) continue;
    let msg;
    try { msg = JSON.parse(line); } catch { write({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'JSON inválido' } }); continue; }
    const response = handleMessage(msg);
    if (response) write(response);
  }
});

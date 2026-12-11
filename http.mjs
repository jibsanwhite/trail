// http.mjs — Transporte HTTP del servidor MCP de Trail.
//
// Expone el mismo núcleo que server.mjs (mcp-core.mjs) por HTTP, con token
// obligatorio. Pensado para clientes remotos y para servirlo detrás de un
// proxy privado (Tailscale Serve), nunca en internet abierto.
//
// Variables de entorno:
//   TRAIL_MCP_TOKEN   Obligatoria. Token del cliente (Authorization: Bearer …).
//   TRAIL_MCP_HOST    Interfaz de escucha. Por defecto 127.0.0.1.
//   TRAIL_MCP_PORT    Puerto. Por defecto 8792.
//   TRAIL_MCP_MAX_BODY Tamaño máximo del cuerpo en bytes. Por defecto 1048576.
//   RUTA_BOARDS_DIR, RUTA_AUDIT_LOG, TRAIL_MCP_READONLY, TRAIL_AGENT  igual que en stdio.
//
// Rutas:
//   GET  /healthz  → 200 sin token: {ok, readonly, version}
//   POST /mcp      → JSON-RPC 2.0, requiere token
//
// Sin dependencias: solo Node (>= 18).
import { createServer } from 'node:http';
import { timingSafeEqual } from 'node:crypto';
import { handleMessage, serverName, serverVersion, isReadOnly } from './mcp-core.mjs';

const TOKEN = String(process.env.TRAIL_MCP_TOKEN || '');
const HOST = process.env.TRAIL_MCP_HOST || '127.0.0.1';
const PORT = Number(process.env.TRAIL_MCP_PORT || 8792);
const MAX_BODY = Number(process.env.TRAIL_MCP_MAX_BODY || 1048576);

// Lista explícita de Host permitidos. Vacía = loopback y *.ts.net (Tailscale Serve).
const ALLOWED_HOSTS = String(process.env.TRAIL_MCP_ALLOWED_HOSTS || '')
  .split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
// Orígenes de navegador permitidos. Vacía = ninguno: un post cross-site se rechaza.
const ALLOWED_ORIGINS = String(process.env.TRAIL_MCP_ALLOWED_ORIGINS || '')
  .split(',').map((s) => s.trim().toLowerCase().replace(/\/$/, '')).filter(Boolean);

if (!TOKEN || TOKEN.length < 16) {
  process.stderr.write('http.mjs: falta TRAIL_MCP_TOKEN (mínimo 16 caracteres); no se abre el puerto\n');
  process.exit(1);
}

const EXPECTED = Buffer.from('Bearer ' + TOKEN, 'utf-8');

function authorized(req) {
  const header = req.headers.authorization;
  if (typeof header !== 'string') return false;
  const given = Buffer.from(header, 'utf-8');
  if (given.length !== EXPECTED.length) return false;
  return timingSafeEqual(given, EXPECTED);
}

// Un Host que no es el nuestro es lo que necesita el DNS rebinding: la página
// cree hablar con su dominio y el navegador manda ese nombre al 127.0.0.1.
function hostAllowed(req) {
  const bruto = String(req.headers.host || '').toLowerCase();
  const nombre = bruto.replace(/:\d+$/, '');
  if (!nombre) return false;
  if (ALLOWED_HOSTS.length) {
    return ALLOWED_HOSTS.includes(bruto) || ALLOWED_HOSTS.includes(nombre);
  }
  return nombre === '127.0.0.1' || nombre === 'localhost' || nombre === '[::1]' ||
    nombre === '::1' || nombre.endsWith('.ts.net');
}

// Sin Origin vienen clientes de escritorio y CLI (los aceptamos). Con Origin
// viene un navegador, y solo pasa si su origen está declarado.
function originAllowed(req) {
  const origen = req.headers.origin;
  if (origen === undefined) return true;  // CLI y clientes de escritorio no mandan Origin
  if (typeof origen !== 'string' || origen === '' || origen === 'null') return false;
  return ALLOWED_ORIGINS.includes(origen.toLowerCase().replace(/\/$/, ''));
}

function jsonContentType(req) {
  const tipo = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
  return tipo === 'application/json' || /\+json$/.test(tipo);
}

function send(res, status, body, extraHeaders) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
    ...extraHeaders,
  });
  res.end(payload);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(Object.assign(new Error('cuerpo demasiado grande'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
    req.on('error', reject);
  });
}

const server = createServer(async (req, res) => {
  const url = (req.url || '/').split('?')[0];

  if (!hostAllowed(req)) {
    return send(res, 421, { error: 'host no permitido' });
  }
  if (!originAllowed(req)) {
    return send(res, 403, { error: 'origen no permitido' });
  }

  if (url === '/healthz' && (req.method === 'GET' || req.method === 'HEAD')) {
    return send(res, 200, { ok: true, server: serverName, version: serverVersion, readonly: isReadOnly });
  }
  if (url !== '/mcp') {
    return send(res, 404, { error: 'ruta no encontrada' });
  }
  if (req.method !== 'POST') {
    return send(res, 405, { error: 'usa POST /mcp' }, { allow: 'POST' });
  }
  if (!jsonContentType(req)) {
    return send(res, 415, { error: 'content-type debe ser application/json' });
  }
  if (!authorized(req)) {
    return send(res, 401, { error: 'token inválido o ausente' }, { 'www-authenticate': 'Bearer' });
  }

  let raw;
  try {
    raw = await readBody(req);
  } catch (e) {
    return send(res, e.status || 400, { error: e.message });
  }

  let msg;
  try {
    msg = JSON.parse(raw);
  } catch {
    return send(res, 200, { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'JSON inválido' } });
  }

  const response = handleMessage(msg);
  if (!response) return send(res, 204, {});  // notificación: sin cuerpo
  return send(res, 200, response);
});

server.listen(PORT, HOST, () => {
  process.stderr.write(`trail mcp http: escuchando en http://${HOST}:${PORT}/mcp (solo lectura: ${isReadOnly ? 'sí' : 'no'})\n`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(() => process.exit(0)));
}

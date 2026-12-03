// HTTP API for Navy Travels quotes. No external dependencies.
const http = require('node:http');
const crypto = require('node:crypto');
const { openDatabase } = require('./db');
const { validateQuote } = require('./validation');

const MAX_BODY_BYTES = 10 * 1024;

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function send(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    if (!String(req.headers['content-type'] || '').startsWith('application/json')) {
      reject(new HttpError(415, 'El cuerpo debe ser JSON.'));
      return;
    }
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new HttpError(413, 'La solicitud es demasiado grande.'));
        req.resume();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (size > MAX_BODY_BYTES) return;
      try {
        // fatal: reject invalid UTF-8 instead of storing replacement characters
        const text = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks));
        resolve(JSON.parse(text));
      } catch {
        reject(new HttpError(400, 'JSON inválido o con codificación distinta de UTF-8.'));
      }
    });
    req.on('error', reject);
  });
}

// Constant-time comparison of the bearer token against the configured admin token.
function isAdmin(req, adminToken) {
  if (!adminToken) return false;
  const match = /^Bearer (.+)$/.exec(req.headers.authorization || '');
  if (!match) return false;
  const given = crypto.createHash('sha256').update(match[1]).digest();
  const expected = crypto.createHash('sha256').update(adminToken).digest();
  return crypto.timingSafeEqual(given, expected);
}

function createApp({ dbPath, adminToken }) {
  const db = openDatabase(dbPath);

  async function handle(req, res) {
    const { pathname } = new URL(req.url, 'http://localhost');

    if (req.method === 'GET' && pathname === '/api/health') {
      return send(res, 200, { status: 'ok', database: db.ping() ? 'ok' : 'error' });
    }

    if (pathname === '/api/cotizaciones' && req.method === 'POST') {
      const { quote, errors, valid } = validateQuote(await readJson(req));
      if (!valid) return send(res, 400, { error: 'Datos inválidos.', errors });
      return send(res, 201, db.insertQuote(quote));
    }

    const one = /^\/api\/cotizaciones\/(\d+)$/.exec(pathname);
    if (req.method === 'GET' && (pathname === '/api/cotizaciones' || one)) {
      if (!isAdmin(req, adminToken)) return send(res, 401, { error: 'Se requiere el token de administrador.' });
      if (!one) {
        const items = db.listQuotes();
        return send(res, 200, { total: items.length, items });
      }
      const quote = db.getQuote(Number(one[1]));
      return quote ? send(res, 200, quote) : send(res, 404, { error: 'Cotización no encontrada.' });
    }

    return send(res, 404, { error: 'Ruta no encontrada.' });
  }

  const server = http.createServer((req, res) => {
    handle(req, res).catch((err) => {
      if (err instanceof HttpError) return send(res, err.status, { error: err.message });
      console.error(err);
      return send(res, 500, { error: 'Error interno del servidor.' });
    });
  });

  return { server, close: () => db.close() };
}

module.exports = { createApp };

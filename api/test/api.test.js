// Integration tests for the quotes API. Every value used here is synthetic.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../src/server');

const TOKEN = 'test-admin-token';
let tmpDir;
let dbPath;
let app;
let base;

async function start() {
  app = createApp({ dbPath, adminToken: TOKEN });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${app.server.address().port}`;
}

async function stop() {
  await new Promise((resolve) => app.server.close(resolve));
  app.close();
}

function futureDate(days = 30) {
  const d = new Date(Date.now() + days * 86400000);
  return d.toISOString().slice(0, 10);
}

function validQuote(overrides = {}) {
  return {
    service: 'Paquete turístico',
    name: 'Cliente Sintético',
    phone: '+51 900 000 001',
    email: 'cliente.sintetico@example.com',
    destination: 'Cusco',
    date: futureDate(),
    travelers: 2,
    message: 'Dato de prueba sintético',
    ...overrides,
  };
}

const post = (body, headers = { 'Content-Type': 'application/json' }) =>
  fetch(`${base}/api/cotizaciones`, { method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body) });
const list = (token = TOKEN) =>
  fetch(`${base}/api/cotizaciones`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });

before(async () => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'navy-api-'));
  dbPath = path.join(tmpDir, 'navy.db');
  await start();
});

after(async () => {
  await stop();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('GET /api/health reports the database is reachable', async () => {
  const res = await fetch(`${base}/api/health`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: 'ok', database: 'ok' });
});

test('POST registers a valid quote and returns it with an id', async () => {
  const res = await post(validQuote());
  assert.equal(res.status, 201);
  const body = await res.json();
  assert.ok(Number.isInteger(body.id) && body.id > 0);
  assert.equal(body.destination, 'Cusco');
  assert.equal(body.travelers, 2);
  assert.match(body.createdAt, /^\d{4}-\d{2}-\d{2}T/);
});

test('GET lists registered quotes for the admin, newest first', async () => {
  await post(validQuote({ destination: 'Arequipa' }));
  const res = await list();
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.ok(body.total >= 2);
  assert.equal(body.items[0].destination, 'Arequipa');
  assert.equal(body.items.length, body.total);
});

test('GET /api/cotizaciones/:id returns one quote, 404 when missing', async () => {
  const created = await (await post(validQuote({ destination: 'Iquitos' }))).json();
  const res = await fetch(`${base}/api/cotizaciones/${created.id}`, { headers: { Authorization: `Bearer ${TOKEN}` } });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).destination, 'Iquitos');
  const missing = await fetch(`${base}/api/cotizaciones/999999`, { headers: { Authorization: `Bearer ${TOKEN}` } });
  assert.equal(missing.status, 404);
});

test('querying quotes requires the admin token', async () => {
  assert.equal((await list(null)).status, 401);
  assert.equal((await list('wrong-token')).status, 401);
  const one = await fetch(`${base}/api/cotizaciones/1`);
  assert.equal(one.status, 401);
});

test('invalid quotes are rejected with field errors and nothing is stored', async () => {
  const before = (await (await list()).json()).total;
  const cases = [
    [{ email: 'no-es-correo' }, 'email'],
    [{ service: 'Nave espacial' }, 'service'],
    [{ travelers: 0 }, 'travelers'],
    [{ travelers: 100 }, 'travelers'],
    [{ date: '2020-01-01' }, 'date'],
    [{ name: '' }, 'name'],
    [{ phone: 'abc' }, 'phone'],
    [{ destination: '' }, 'destination'],
    [{ message: 'x'.repeat(1001) }, 'message'],
    [{ date: `${new Date().getFullYear() + 1}-02-31` }, 'date'],
    [{ travelers: '0x10' }, 'travelers'],
    [{ travelers: true }, 'travelers'],
    [{ travelers: [3] }, 'travelers'],
  ];
  for (const [override, field] of cases) {
    const res = await post(validQuote(override));
    assert.equal(res.status, 400, `expected 400 for ${field}`);
    const body = await res.json();
    assert.ok(body.errors[field], `expected an error for ${field}`);
  }
  const afterTotal = (await (await list()).json()).total;
  assert.equal(afterTotal, before);
});

test('malformed or oversized requests are rejected', async () => {
  assert.equal((await post('{not json')).status, 400);
  assert.equal((await post(validQuote(), { 'Content-Type': 'text/plain' })).status, 415);
  assert.equal((await post({ ...validQuote(), message: 'x'.repeat(20000) })).status, 413);
});

test('bodies that are not valid UTF-8 are rejected instead of stored corrupted', async () => {
  const json = JSON.stringify(validQuote({ destination: 'MXncora' }));
  const bytes = Buffer.from(json, 'utf8');
  bytes[bytes.indexOf('X')] = 0xe1; // "á" in Latin-1: an invalid UTF-8 sequence here
  const res = await fetch(`${base}/api/cotizaciones`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: bytes });
  assert.equal(res.status, 400);
  const ok = await post(validQuote({ destination: 'Máncora' }));
  assert.equal((await ok.json()).destination, 'Máncora');
});

test('unknown routes return 404', async () => {
  assert.equal((await fetch(`${base}/api/nada`)).status, 404);
});

test('quotes persist in the database across restarts', async () => {
  const created = await (await post(validQuote({ destination: 'Puno' }))).json();
  await stop();
  await start();
  const res = await fetch(`${base}/api/cotizaciones/${created.id}`, { headers: { Authorization: `Bearer ${TOKEN}` } });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).destination, 'Puno');
});

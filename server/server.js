// Сервер входу й результатів для сайту «Вчимо ПДР». Без сторонніх бібліотек.
// Зберігає лише ім'я, хеш пароля (scrypt), хеші ключів входу та прогрес. Один учень — один файл у DATA_DIR/users.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { promisify } = require('util');
const sync = require('./sync.js');
const scrypt = promisify(crypto.scrypt);

const PORT = Number(process.env.PORT) || 3000;
const DIR = path.join(process.env.DATA_DIR || path.join(__dirname, 'data'), 'users');
const ORIGINS = (process.env.ORIGINS || 'https://dimonchikk.github.io').split(',');
const MAX_BODY = 600 * 1024, MAX_USERS = 5000, SESSION_MS = 180 * 864e5, MAX_SESSIONS = 3;
// Ліміти на одну мережу: цілий клас може сидіти за однією адресою. Пароль від перебору захищає окремий ліміт на акаунт.
const REG_PER_NET = 60, LOGIN_PER_NET = 150, LOGIN_PER_USER = 10;
fs.mkdirSync(DIR, { recursive: true });
let userCount = fs.readdirSync(DIR).filter(f => f.endsWith('.json')).length;

const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const fail = (code, error) => Object.assign(new Error(error), { code });
const uid = name => sha(name.toLowerCase()).slice(0, 32);
const file = id => path.join(DIR, id + '.json');

async function load(id) {
  try { return JSON.parse(await fs.promises.readFile(file(id), 'utf8')); }
  catch (e) { if (e.code === 'ENOENT') return null; throw e; }
}
async function store(id, u) { // запис через тимчасовий файл, щоб збій не зіпсував дані
  const tmp = file(id) + '.' + crypto.randomBytes(4).toString('hex') + '.tmp';
  await fs.promises.writeFile(tmp, JSON.stringify(u), { mode: 0o600 });
  await fs.promises.rename(tmp, file(id));
}

// Дії з одним обліковим записом ідуть по черзі
const queues = new Map();
function lock(id, fn) {
  const p = (queues.get(id) || Promise.resolve()).then(fn, fn), tail = p.catch(() => {});
  queues.set(id, tail);
  tail.then(() => { if (queues.get(id) === tail) queues.delete(id); });
  return p;
}

// Не більше двох обчислень хешу одночасно: пам'ять на хостингу обмежена
let hashing = 0; const waiting = [];
async function hash(password, salt) {
  if (waiting.length > 50) throw fail(503, 'busy');
  if (hashing >= 2) await new Promise(r => waiting.push(r)); else hashing++;
  try { return (await scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 })).toString('hex'); }
  finally { const next = waiting.shift(); if (next) next(); else hashing--; }
}
const same = (a, b) => crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));

// Обмеження частоти
const hits = new Map();
function limit(k, max, ms) {
  const now = Date.now(); let h = hits.get(k);
  if (!h || h.end < now) hits.set(k, h = { n: 0, end: now + ms });
  if (++h.n > max) throw fail(429, 'too_many');
}
setInterval(() => { const n = Date.now(); for (const [k, h] of hits) if (h.end < n) hits.delete(k); }, 6e4).unref();
// Адреса клієнта: остання в ланцюжку, яку додав не наш власний проксі
const ipOf = req => String(req.headers['x-forwarded-for'] || '').split(',').map(x => x.trim()).filter(x => x && !/^(127\.|::1$|::ffff:127\.)/.test(x)).pop() || 'local';

function body(req) {
  return new Promise((ok, no) => {
    let n = 0; const parts = [];
    req.on('data', c => { n += c.length; if (n > MAX_BODY) { no(fail(413, 'too_big')); req.pause(); } else parts.push(c); });
    req.on('end', () => {
      try { const v = JSON.parse(Buffer.concat(parts).toString('utf8') || '{}'); if (!v || typeof v !== 'object') throw 0; ok(v); }
      catch (e) { no(fail(400, 'bad_json')); }
    });
    req.on('error', no);
  });
}
function creds(b) {
  const name = String(b.name || '').normalize('NFC').trim(), password = String(b.password || '');
  if (!/^[\p{L}\p{N}_.\-]{3,24}$/u.test(name)) throw fail(400, 'bad_name');
  if (password.length < 8 || password.length > 200) throw fail(400, 'bad_password');
  return { name, password, id: uid(name) };
}
function open(u, id) { // новий ключ входу; на диску лежить тільки його хеш
  const secret = crypto.randomBytes(32).toString('hex'), now = Date.now();
  u.sessions = (u.sessions || []).filter(s => s.end > now).slice(-(MAX_SESSIONS - 1));
  u.sessions.push({ h: sha(secret), end: now + SESSION_MS });
  return id + '.' + secret;
}
async function auth(req) {
  const m = /^Bearer ([0-9a-f]{32})\.([0-9a-f]{64})$/.exec(req.headers.authorization || '');
  if (!m) throw fail(401, 'signed_out');
  const h = sha(m[2]);
  const check = u => { if (!u || !u.sessions.some(s => s.h === h && s.end > Date.now())) throw fail(401, 'signed_out'); return u; };
  check(await load(m[1]));
  return { id: m[1], h, check };
}
const DUMMY = crypto.randomBytes(16).toString('hex');

const routes = {
  async '/register'(req) {
    const c = creds(await body(req)), ip = ipOf(req);
    limit('reg:' + ip, REG_PER_NET, 36e5); limit('reg', 300, 36e5);
    if (await load(c.id)) throw fail(409, 'name_taken');
    const salt = crypto.randomBytes(16).toString('hex'), pw = await hash(c.password, salt);
    return lock(c.id, async () => {
      if (await load(c.id)) throw fail(409, 'name_taken');
      if (userCount >= MAX_USERS) throw fail(503, 'full');
      const u = { name: c.name, salt, pw, created: Date.now(), sessions: [], state: sync.clean({}) }, token = open(u, c.id);
      await store(c.id, u); userCount++;
      return { name: u.name, token };
    });
  },
  async '/login'(req) {
    const c = creds(await body(req));
    limit('in:' + ipOf(req), LOGIN_PER_NET, 9e5); limit('in:' + c.id, LOGIN_PER_USER, 9e5);
    const u = await load(c.id), got = await hash(c.password, u ? u.salt : DUMMY);
    if (!u || !same(got, u.pw)) throw fail(403, 'wrong');
    return lock(c.id, async () => {
      const v = await load(c.id); if (!v) throw fail(403, 'wrong');
      const token = open(v, c.id); await store(c.id, v);
      return { name: v.name, token };
    });
  },
  async '/sync'(req) {
    const a = await auth(req); limit('sync:' + a.id, 120, 6e4);
    const b = await body(req);
    return lock(a.id, async () => {
      const u = a.check(await load(a.id));
      u.state = sync.merge(b.state, u.state); u.seen = Date.now();
      await store(a.id, u);
      return { name: u.name, state: u.state };
    });
  },
  async '/logout'(req) {
    const a = await auth(req);
    return lock(a.id, async () => {
      const u = a.check(await load(a.id));
      u.sessions = u.sessions.filter(s => s.h !== a.h); await store(a.id, u);
      return { ok: true };
    });
  },
  async '/delete'(req) {
    const a = await auth(req), b = await body(req); limit('del:' + a.id, 10, 9e5);
    const u = a.check(await load(a.id));
    if (!same(await hash(String(b.password || '').slice(0, 200), u.salt), u.pw)) throw fail(403, 'wrong');
    return lock(a.id, async () => {
      a.check(await load(a.id));
      await fs.promises.unlink(file(a.id)); userCount--;
      return { ok: true };
    });
  },
};

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin, head = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', Vary: 'Origin' };
  if (ORIGINS.includes(origin)) Object.assign(head, { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'POST, GET', 'Access-Control-Max-Age': '86400' });
  const send = (code, v) => { if (res.headersSent) return; res.writeHead(code, head); res.end(v === undefined ? undefined : JSON.stringify(v)); };
  try {
    const p = new URL(req.url, 'http://x').pathname.replace(/^\/api\/pdr(?=\/)/, '');
    if (req.method === 'OPTIONS') return send(204);
    if (p === '/health') return send(200, { ok: true, net: ipOf(req) !== 'local' }); // net: чи бачить сервер адреси відвідувачів
    const fn = Object.prototype.hasOwnProperty.call(routes, p) && routes[p];
    if (!fn) return send(404, { error: 'not_found' });
    if (req.method !== 'POST') return send(405, { error: 'method' });
    limit('all:' + ipOf(req), 3000, 6e4);
    send(200, await fn(req));
  } catch (e) {
    if (typeof e.code === 'number') { if (e.code === 413) head.Connection = 'close'; return send(e.code, { error: e.message }); }
    console.error('Помилка:', e.code || '', e.message); send(500, { error: 'server' });
  }
});
server.requestTimeout = 30000;
server.listen(PORT, '127.0.0.1', () => console.log('Сервер ПДР слухає 127.0.0.1:' + PORT));

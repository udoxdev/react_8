// Creator IT Academy — React, урок 8 «Вхід і захищені сторінки»: урок у рівнях із живим прогресом для адміна.
// Без сторонніх бібліотек: потрібен лише Node.js 18+.
// Запуск:  node server.js                 (порт 3000, PIN адміна 1234)
//          PORT=8080 ADMIN_PIN=5678 node server.js
// Нове: режим фокусу (адмін блокує сторінку учнів, поки пояснює) і сторінка всіх завдань /tasks для адміна.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { LEVELS, MAX, quizPoints } = require('./public/levels.js');

const PORT = Number(process.env.PORT) || 3000;
const PIN = String(process.env.ADMIN_PIN || process.env.TEACHER_PIN || '1234');
const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'progress.json');
const UPLOADS = path.join(DATA_DIR, 'uploads');
const PUBLIC = path.join(__dirname, 'public');
const LV = Object.fromEntries(LEVELS.map((l, i) => [l.id, { ...l, idx: i }]));
const MAX_FILES_PER_LEVEL = 6;

// ---------- зберігання в JSON ----------
fs.mkdirSync(UPLOADS, { recursive: true });
const FOCUS_OFF = { on: false, level: null, msg: '', t: 0 };
let db = { students: {}, focus: { ...FOCUS_OFF } };
try {
  db = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  if (!db.students) db.students = {};
  if (!db.focus) db.focus = { ...FOCUS_OFF };
} catch (e) { if (e.code !== 'ENOENT') console.error('Не вдалося прочитати progress.json:', e.message); }

let saveTimer = null;
function saveSoon() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const tmp = DATA_FILE + '.tmp';
    fs.writeFile(tmp, JSON.stringify(db, null, 2), err => {
      if (err) return console.error('Помилка запису:', err.message);
      fs.rename(tmp, DATA_FILE, e => e && console.error('Помилка запису:', e.message));
    });
  }, 300);
}

// ---------- допоміжне ----------
const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, max);
const int = (v, lo, hi) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo; };
const validId = id => /^[a-z0-9-]{6,40}$/i.test(id);

// Бали рахуються тільки за зараховані рівні (тест пройдено або адмін прийняв фото) + бонус адміна.
function recount(s) {
  s.lv = s.lv || {}; s.bonus = s.bonus || 0;
  let sum = 0, done = 0, pending = 0;
  for (const l of LEVELS) {
    const r = s.lv[l.id]; if (!r) continue;
    if (r.st === 'approved' || r.st === 'passed') { sum += r.pts || 0; done++; }
    if (r.st === 'pending') pending++;
  }
  s.points = sum; s.total = Math.max(0, sum + s.bonus); s.doneCount = done; s.pendingCount = pending;
  s.finished = LEVELS.every(l => s.lv[l.id] && s.lv[l.id].st !== 'returned');
  s.online = learners.has(s.id);
  if (!s.online) s.away = false;
  return s;
}

function readBody(req, limit = 20000) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(Object.assign(new Error('too big'), { big: true })); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}
function send(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}
const adminOk = (req, url) => (url.searchParams.get('pin') || req.headers['x-admin-pin']) === PIN;

// ---------- живі оновлення (Server-Sent Events) ----------
const admins = new Set();
const learners = new Map(); // id учня → набір з'єднань
function meta() { return { focus: db.focus, now: Date.now(), max: MAX }; }
function toAdmins(event, data) { const m = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`; for (const r of admins) r.write(m); }
function toStudent(s) {
  const set = learners.get(s.id); if (!set) return;
  const m = `event: me\ndata: ${JSON.stringify(s)}\n\n`; for (const r of set) r.write(m);
}
function changed(s, extra, quiet) { s.lastSeen = Date.now(); recount(s); saveSoon(); toAdmins('student', s); if (!quiet) toStudent(s); if (extra) toAdmins(extra.event, extra.data); }
function broadcastMeta() {
  const m = `event: meta\ndata: ${JSON.stringify(meta())}\n\n`;
  for (const r of admins) r.write(m);
  for (const set of learners.values()) for (const r of set) r.write(m);
}
setInterval(() => {
  for (const r of admins) r.write(': ping\n\n');
  for (const set of learners.values()) for (const r of set) r.write(': ping\n\n');
}, 25000);
function openStream(req, res, first) {
  res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
  res.write(first);
}

// ---------- файли ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.zip': 'application/zip' };
function serveFile(res, file, cache = 'no-cache') {
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Не знайдено'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': cache });
    res.end(buf);
  });
}
function uploadPath(id, f) {
  if (!validId(id) || !/^[\w.-]{1,80}$/.test(f)) return null;
  return path.join(UPLOADS, id, f);
}
function saveImage(id, levelId, dataUrl, n) {
  const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ''));
  if (!m) throw new Error('Це не схоже на зображення');
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > 4 * 1024 * 1024) throw new Error('Фото завелике (більше 4 МБ)');
  const ext = m[1] === 'jpeg' ? 'jpg' : m[1];
  const f = `${levelId}-${Date.now()}-${n}-${crypto.randomBytes(3).toString('hex')}.${ext}`;
  fs.mkdirSync(path.join(UPLOADS, id), { recursive: true });
  fs.writeFileSync(path.join(UPLOADS, id, f), buf);
  return f;
}

function getStudent(id) { const s = db.students[clean(id, 40)]; return s ? recount(s) : null; }

// ---------- маршрути ----------
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const p = url.pathname;
  try {
    // ---- учень ----
    if (req.method === 'GET' && p === '/api/ping') return send(res, 200, { ok: true, ...meta() });

    if (req.method === 'GET' && p === '/api/stream') { // учень бачить, що адмін зарахував або повернув
      const id = clean(url.searchParams.get('id'), 40);
      const s = getStudent(id);
      openStream(req, res, `event: meta\ndata: ${JSON.stringify(meta())}\n\n` + (s ? `event: me\ndata: ${JSON.stringify(s)}\n\n` : ''));
      if (!learners.has(id)) learners.set(id, new Set());
      learners.get(id).add(res);
      if (s) toAdmins('student', recount(s));
      req.on('close', () => {
        const set = learners.get(id); if (set) { set.delete(res); if (!set.size) learners.delete(id); }
        const st = db.students[id]; if (st) toAdmins('student', recount(st));
      });
      return;
    }

    if (req.method === 'POST' && p === '/api/hello') { // реєстрація або оновлення імені та прізвища
      const b = await readBody(req); const id = clean(b.id, 40);
      if (!validId(id)) return send(res, 400, { error: 'bad id' });
      const first = clean(b.first, 30).replace(/\s+/g, ' '), last = clean(b.last, 30).replace(/\s+/g, ' ');
      if (first.length < 2) return send(res, 400, { error: 'Введи ім’я' });
      if (last.length < 2) return send(res, 400, { error: 'Введи прізвище' });
      const s = db.students[id] || (db.students[id] = { id, firstSeen: Date.now(), lv: {}, bonus: 0, log: [], pos: { level: null, phase: 'map' } });
      s.first = first; s.last = last; s.name = first + ' ' + last;
      changed(s);
      return send(res, 200, { ok: true, me: s });
    }

    if (req.method === 'POST' && p === '/api/attn') { // під час фокусу: учень дивиться на сторінку чи перемкнувся
      const b = await readBody(req); const s = getStudent(b.id);
      if (!s) return send(res, 404, { error: 'unknown' });
      const away = !!b.away;
      if (away !== !!s.away) { s.away = away; s.awayAt = Date.now(); changed(s, null, true); }
      return send(res, 200, { ok: true });
    }

    if (req.method === 'POST' && p === '/api/where') { // де учень зараз
      const b = await readBody(req); const s = getStudent(b.id);
      if (!s) return send(res, 404, { error: 'unknown' });
      const lvl = b.level == null ? null : int(b.level, 0, LEVELS.length - 1);
      const phase = ['map', 'read', 'task', 'final'].includes(b.phase) ? b.phase : 'map';
      s.pos = { level: lvl, phase, t: Date.now() };
      changed(s, null, true); // позиція потрібна лише адміну
      return send(res, 200, { ok: true });
    }

    if (req.method === 'POST' && p === '/api/quiz') { // тест рівня пройдено
      const b = await readBody(req); const s = getStudent(b.id); const L = LV[b.level];
      if (!s) return send(res, 404, { error: 'unknown' });
      if (!L || L.type !== 'quiz') return send(res, 400, { error: 'bad level' });
      const r = s.lv[L.id];
      if (r && r.st === 'passed') return send(res, 200, { ok: true, me: s, already: true }); // перша спроба зараховується
      const mist = int(b.mistakes, 0, 99);
      s.lv[L.id] = { st: 'passed', pts: quizPoints(L.points, mist), mist, at: Date.now() };
      changed(s);
      return send(res, 200, { ok: true, me: s });
    }

    if (req.method === 'POST' && p === '/api/upload') { // скрін або фото виконаного етапу
      let b;
      try { b = await readBody(req, 14 * 1024 * 1024); }
      catch (e) { return send(res, 413, { error: e.big ? 'Завеликі файли. Надішли менше фото за раз.' : 'bad request' }); }
      const s = getStudent(b.id); const L = LV[b.level];
      if (!s) return send(res, 404, { error: 'Спершу введи ім’я' });
      if (!L || L.type !== 'photo') return send(res, 400, { error: 'bad level' });
      const imgs = Array.isArray(b.images) ? b.images.slice(0, 3) : [];
      if (!imgs.length) return send(res, 400, { error: 'Додай хоча б одне фото' });
      const r = s.lv[L.id] || { st: 'none', files: [] };
      if (r.st === 'approved') return send(res, 409, { error: 'Цей рівень уже зараховано' });
      r.files = r.files || [];
      const t = Date.now(), note = clean(b.note, 300);
      try { imgs.forEach((d, i) => r.files.push({ f: saveImage(s.id, L.id, d, i), t, note: i === 0 ? note : '' })); }
      catch (e) { return send(res, 400, { error: e.message }); }
      while (r.files.length > MAX_FILES_PER_LEVEL) r.files.shift();
      r.st = 'pending'; r.at = t; r.pts = 0; r.comment = r.comment || '';
      s.lv[L.id] = r;
      changed(s, { event: 'submit', data: { id: s.id, name: s.name, level: L.id, t } });
      return send(res, 200, { ok: true, me: s });
    }

    if (req.method === 'GET' && p === '/api/me') {
      const s = getStudent(url.searchParams.get('id'));
      return s ? send(res, 200, { ok: true, me: s }) : send(res, 404, { error: 'unknown' });
    }

    if (req.method === 'GET' && p === '/api/file') { // учень бачить свої фото
      const id = clean(url.searchParams.get('id'), 40), f = clean(url.searchParams.get('f'), 80);
      const s = getStudent(id); const fp = uploadPath(id, f);
      const own = s && fp && Object.values(s.lv).some(r => (r.files || []).some(x => x.f === f));
      if (!own) { res.writeHead(404); return res.end(); }
      return serveFile(res, fp, 'private, max-age=86400');
    }

    // ---- адмін (потрібен PIN) ----
    if (p.startsWith('/api/admin/')) {
      if (!adminOk(req, url)) return send(res, 401, { error: 'Невірний PIN' });
      const all = () => Object.values(db.students).map(recount);
      if (req.method === 'GET' && p === '/api/admin/students') return send(res, 200, { students: all(), ...meta() });
      if (req.method === 'GET' && p === '/api/admin/stream') {
        openStream(req, res, `event: all\ndata: ${JSON.stringify(all())}\n\nevent: meta\ndata: ${JSON.stringify(meta())}\n\n`);
        admins.add(res); req.on('close', () => admins.delete(res));
        return;
      }
      if (req.method === 'GET' && p === '/api/admin/file') {
        const fp = uploadPath(clean(url.searchParams.get('id'), 40), clean(url.searchParams.get('f'), 80));
        if (!fp) { res.writeHead(404); return res.end(); }
        return serveFile(res, fp, 'private, max-age=86400');
      }
      if (req.method === 'POST' && p === '/api/admin/review') { // зарахувати / повернути / скинути рівень
        const b = await readBody(req); const s = getStudent(b.id); const L = LV[b.level];
        if (!s || !L) return send(res, 404, { error: 'Не знайдено' });
        const r = s.lv[L.id] || { st: 'none', files: [] };
        const now = Date.now();
        if (b.action === 'approve') {
          r.st = L.type === 'quiz' ? 'passed' : 'approved';
          r.pts = int(b.points == null ? L.points : b.points, 0, L.points);
          r.comment = clean(b.comment, 300); r.reviewedAt = now;
        } else if (b.action === 'return') {
          if (L.type !== 'photo') return send(res, 400, { error: 'Тест повернути не можна — скиньте його' });
          r.st = 'returned'; r.pts = 0; r.comment = clean(b.comment, 300) || 'Доробити і надіслати ще раз'; r.reviewedAt = now;
        } else if (b.action === 'reset') {
          delete s.lv[L.id]; changed(s); return send(res, 200, { ok: true, me: s });
        } else return send(res, 400, { error: 'bad action' });
        s.lv[L.id] = r;
        changed(s);
        return send(res, 200, { ok: true, me: s });
      }
      if (req.method === 'POST' && p === '/api/admin/bonus') { // бонусні бали (+ / −)
        const b = await readBody(req); const s = getStudent(b.id);
        if (!s) return send(res, 404, { error: 'Не знайдено' });
        s.log = s.log || [];
        if (b.undo) { const last = s.log.pop(); if (!last) return send(res, 409, { error: 'Немає що скасовувати' }); s.bonus -= last.d; }
        else { const d = int(b.delta, -10, 10); if (!d) return send(res, 400, { error: 'bad delta' }); s.bonus += d; s.log.push({ d, t: Date.now() }); if (s.log.length > 50) s.log.shift(); }
        changed(s);
        return send(res, 200, { ok: true, me: s });
      }
      if (req.method === 'POST' && p === '/api/admin/focus') { // режим фокусу: увімкнути / вимкнути
        const b = await readBody(req);
        db.focus = b.on
          ? { on: true, level: b.level == null || b.level === '' ? null : int(b.level, 0, LEVELS.length - 1), msg: clean(b.msg, 140), t: Date.now() }
          : { ...FOCUS_OFF, t: Date.now() };
        saveSoon(); broadcastMeta();
        return send(res, 200, { ok: true, ...meta() });
      }
      if (req.method === 'POST' && p === '/api/admin/delete') {
        const b = await readBody(req); const id = clean(b.id, 40);
        delete db.students[id]; saveSoon(); toAdmins('remove', { id });
        return send(res, 200, { ok: true });
      }
      if (req.method === 'POST' && p === '/api/admin/reset') { // очистити список учнів (копія даних зберігається)
        const stamp = new Date().toISOString().replace(/[:.]/g, '-');
        try { fs.copyFileSync(DATA_FILE, path.join(DATA_DIR, `progress-${stamp}.json`)); } catch (e) {}
        db.students = {};
        saveSoon(); toAdmins('all', all());
        return send(res, 200, { ok: true });
      }
      return send(res, 404, { error: 'not found' });
    }

    // ---- статичні файли ----
    if (req.method === 'GET') {
      if (p === '/' || p === '/index.html') return serveFile(res, path.join(PUBLIC, 'index.html'));
      if (p === '/admin' || p === '/admin.html' || p === '/teacher') return serveFile(res, path.join(PUBLIC, 'admin.html'));
      if (p === '/tasks') return serveFile(res, path.join(PUBLIC, 'index.html')); // усі завдання для адміна (потрібен PIN)
      if (p === '/levels.js') return serveFile(res, path.join(PUBLIC, 'levels.js'));
      const m = /^\/img\/([\w.-]+)$/.exec(p);
      if (m) return serveFile(res, path.join(PUBLIC, 'img', m[1]), 'public, max-age=86400');
      const d = /^\/files\/([\w.-]+\.zip)$/.exec(p); // каркас для завантаження
      if (d) {
        res.setHeader('Content-Disposition', `attachment; filename="${d[1]}"`);
        return serveFile(res, path.join(PUBLIC, 'files', d[1]));
      }
    }
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Не знайдено');
  } catch (e) {
    send(res, 400, { error: 'bad request' });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  const ips = Object.values(os.networkInterfaces()).flat().filter(i => i && i.family === 'IPv4' && !i.internal).map(i => i.address);
  console.log('\n✅ Сервер уроку Creator IT Academy запущено\n');
  for (const ip of ips.length ? ips : ['localhost']) {
    console.log(`   Учні:  http://${ip}:${PORT}`);
    console.log(`   Адмін: http://${ip}:${PORT}/admin   (PIN: ${PIN})`);
    console.log(`   Завдання для адміна: http://${ip}:${PORT}/tasks\n`);
  }
  console.log(`   Дані: ${DATA_FILE}`);
  console.log(`   Фото учнів: ${UPLOADS}`);
  console.log('   Зупинити сервер: Ctrl + C\n');
});

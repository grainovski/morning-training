// Приложението за Android с имитация на моста и на Google Drive. store.doc е файлът, hook(вид) забавя заявка.
const ROOT = require('path').resolve(__dirname, '../..'),
  PAGE = require('url').pathToFileURL(ROOT + '/dist/index.html').href;
const { createHash } = require('crypto');
exports.phone = async (b, store, hook = async () => {}) => {
  const c = await b.newContext({
    viewport: { width: 390, height: 844 },
    userAgent: 'Mozilla/5.0 (Linux; Android 14; wv) Chrome/140 Mobile',
  });
  await c.addInitScript(() => {
    window.AndroidVoice = { ready: () => true, speak() {}, stop() {} };
    window.AndroidApp = {
      token: (id, e, s) =>
        setTimeout(() => MTapp.token(id, { email: e || 'a@example.com', token: 't'.repeat(30) + '|' + s }), 5),
      drop() {},
      open() {},
      version: () => '12 1.12',
      save(name, text) {
        window._saved = { name, text };
        setTimeout(() => MTapp.saved(true), 5);
      },
      returned() {
        const r = window._ret || '';
        window._ret = '';
        return r;
      },
    };
  });
  const headers = {
      'access-control-allow-origin': '*',
      'access-control-allow-headers': '*',
      'access-control-allow-methods': '*',
    },
    json = (r, o) => r.fulfill({ headers, json: o }).catch(() => {}),
    file = () => ({ id: 'f', md5Checksum: createHash('md5').update(JSON.stringify(store.doc)).digest('hex') });
  await c.route(/^https:/, async (r) => {
    const q = r.request(),
      u = q.url(),
      m = q.method();
    if (m === 'OPTIONS') return r.fulfill({ status: 204, headers });
    if (u.includes('/tokeninfo'))
      return json(r, { expires_in: '3600', scope: decodeURIComponent(q.postData()).split('|')[1].replace(/\+/g, ' ') });
    if (u.includes('userinfo')) return json(r, { sub: '1', email: 'a@example.com', given_name: 'А' });
    if (u.includes('/upload/')) {
      const t = q.postData();
      await hook('write');
      store.writes = (store.writes ?? 0) + 1;
      store.doc = JSON.parse(m === 'PATCH' ? t : t.slice(t.indexOf('{"v"'), t.lastIndexOf('}') + 1));
      return json(r, file());
    }
    if (u.includes('alt=media')) {
      const d = structuredClone(store.doc);
      await hook('read');
      return json(r, d);
    }
    if (u.includes('/drive/')) return json(r, { files: store.doc ? [file()] : [] });
    return r.abort();
  });
  const p = await c.newPage(),
    errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => /Content Security Policy/.test(m.text()) && errs.push(m.text()));
  const ready = () => p.waitForFunction(() => !document.getElementById('make').disabled, null, { timeout: 90000 }),
    at = (s) => p.waitForFunction((x) => document.body.dataset.screen === x, s),
    reload = async () => {
      await p.reload();
      await ready();
    };
  await p.goto(PAGE);
  await ready();
  return { c, p, errs, ready, reload, at };
};

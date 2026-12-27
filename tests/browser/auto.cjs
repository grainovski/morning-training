// Тихото обновяване на Withings и myAir при отваряне и връщане: уеб версия с ключ и приложението за Android, с имитация
const ROOT = require('path').resolve(__dirname, '../..'),
  assert = require('assert'),
  fs = require('fs'),
  crypto = require('crypto'),
  chromium = require('./chrome.cjs');
const SCRIPT = 'https://script.google.com/macros/s/AKfycbTESTTESTTESTTESTTEST/exec',
  KEY = 'k'.repeat(64),
  cors = {
    'access-control-allow-origin': '*',
    'access-control-allow-headers': '*',
    'access-control-allow-methods': '*',
  },
  sha = (t) => crypto.createHash('sha256').update(t).digest('base64');
/** Публикуваната страница с пробен Google клиент. */
const web = () => {
  const html = fs.readFileSync(ROOT + '/docs/index.html', 'utf8'),
    old = html.match(/<script>(window\.MT_CONFIG=.*?)<\/script>/)[1],
    now = old.replace(/"clientId":"[^"]*"/, '"clientId":"test.apps.googleusercontent.com"');
  return html.replace(old, () => now).replace(sha(old), () => sha(now));
};
(async () => {
  const b = await chromium.launch(),
    errs = [];
  /** Отваря приложението с данни отпреди ago минути. */
  const open = async (native, { ago = 600, key = '', signed = true } = {}) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }),
      s = { calls: [], tokens: 0, prompts: 0, air: 'ok', wit: 'ok', net: true, hold: null, doc: null };
    await c.exposeFunction('_tok', () => {
      s.tokens++;
      return s.net;
    });
    await c.addInitScript(
      ({ native, ago, key, SCRIPT }) => {
        if (native) {
          window.AndroidVoice = { ready: () => true, speak() {}, stop() {} };
          window.AndroidApp = {
            token: (id) =>
              _tok().then((ok) =>
                MTapp.token(id, ok ? { email: 'a@x.bg', token: 't'.repeat(30) } : { error: 'offline' }),
              ),
            drop() {},
            open() {},
            version: () => '14 1.14',
            returned: () => '',
          };
        }
        if (localStorage.getItem('mt.user') || sessionStorage.getItem('seeded')) return;
        sessionStorage.setItem('seeded', '1');
        const at = Date.now() - ago * 6e4,
          set = (k, v) => localStorage.setItem('mt.u.1.' + k, JSON.stringify(v));
        localStorage.setItem('mt.user', JSON.stringify({ sub: '1', email: 'a@x.bg', name: 'А' }));
        set('wurl', SCRIPT);
        set('wurlAt', 1);
        set('health', { kg: [[at, 85]], bp: [], steps: {}, sleep: [], sleepAt: at, at });
        set('air', { nights: [], at });
        if (key) set('bkey', { url: SCRIPT, key });
      },
      { native, ago, key, SCRIPT },
    );
    await c.route(/^https:/, async (r) => {
      const q = r.request(),
        u = q.url(),
        json = (o) => r.fulfill({ headers: cors, json: o });
      if (u === 'https://u.example/') return r.fulfill({ contentType: 'text/html', body: web() });
      // от адрес, а не от файл: при натоварена машина Chrome понякога губи паметта на файлова страница при презареждане
      if (u === 'https://n.example/') return r.fulfill({ contentType: 'text/html', path: ROOT + '/dist/index.html' });
      if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
      if (u.includes('accounts.google.com/gsi'))
        return r.fulfill({
          contentType: 'text/javascript',
          body: `window.google={accounts:{oauth2:{initTokenClient:c=>({requestAccessToken(){window._prompts=(window._prompts||0)+1;setTimeout(()=>c.callback({access_token:'t'.repeat(30),expires_in:3600,scope:c.scope}))}}),hasGrantedAllScopes:()=>true,revoke(){}}}}`,
        });
      if (!s.net) return r.abort();
      if (u.startsWith(SCRIPT)) {
        if (q.method() === 'GET') return r.fulfill({ body: 'x' });
        const d = JSON.parse(q.postData());
        s.calls.push(d.action);
        await s.hold;
        if (!d.token && d.key !== KEY) return json({ error: 'owner' });
        if (d.action === 'key') return json(s.old ? { error: 'action' } : { key: KEY });
        if (d.action === 'myair')
          return json(
            s.air === 'ok'
              ? { nights: [[new Date(Date.now() - 864e5).toISOString().slice(0, 10), 432, 1.8, 6, 92]], at: Date.now() }
              : { error: s.air },
          );
        return json(
          s.wit === 'ok'
            ? { kg: [[Date.now() - 1000, 81.3]], bp: [], steps: {}, sleep: [], cm: 178, cmAt: 1, at: Date.now() }
            : { error: s.wit },
        );
      }
      if (u.includes('/tokeninfo'))
        return json({ expires_in: '3600', scope: 'openid https://www.googleapis.com/auth/drive.appdata' });
      if (u.includes('userinfo')) return json({ sub: '1', email: 'a@x.bg', given_name: 'А' });
      if (u.includes('/upload/')) {
        const t = q.postData();
        s.doc = JSON.parse(q.method() === 'PATCH' ? t : t.slice(t.indexOf('{"v"'), t.lastIndexOf('}') + 1));
        return json({ id: 'f' });
      }
      if (u.includes('alt=media')) return json(s.doc);
      if (u.includes('/drive/')) return json({ files: s.doc ? [{ id: 'f' }] : [] });
      return r.abort();
    });
    const p = await c.newPage();
    p.on('pageerror', (e) => errs.push(e.message));
    const ready = () => p.waitForFunction(() => !document.getElementById('make').disabled);
    Object.assign(s, {
      p,
      ready,
      msg: () => p.textContent('#dashmsg'),
      kg: () => p.evaluate(() => MT.st.health.kg.at(-1)[1]),
      scr: () => p.evaluate(() => document.body.dataset.screen),
      reload: async () => {
        s.calls.length = 0;
        await p.reload();
        await ready();
        await p.waitForTimeout(500);
      },
      // скриване и показване, както при смяна на приложението; min: колко минути по-късно
      back: async (min) => {
        s.calls.length = 0;
        await p.evaluate((m) => {
          const now = Date.now;
          window._shift = (window._shift || 0) + m * 6e4;
          if (!window._real) {
            window._real = now;
            Date.now = () => window._real.call(Date) + window._shift;
          }
          document.dispatchEvent(new Event('visibilitychange'));
        }, min);
        await p.waitForTimeout(500);
      },
      close: () => c.close(),
    });
    await p.goto(native ? 'https://n.example/' : 'https://u.example/');
    await ready();
    await p.waitForTimeout(500);
    return s;
  };
  const both = (s) => assert.deepEqual([...s.calls].sort(), ['data', 'myair']);
  const jobs = {
    async 'Android: отваряне, връщане, паузи'() {
      const s = await open(true);
      both(s);
      assert.equal(await s.kg(), 81.3);
      assert.equal(s.doc.air.nights.length, 1, 'стига и до Drive');
      assert.match(await s.msg(), /^Withings: .*myAir: /);
      await s.reload();
      assert.deepEqual(s.calls, [], 'веднага пак: без заявки');
      await s.back(6);
      assert.deepEqual(s.calls, ['data'], 'след 6 минути само Withings');
      await s.back(40);
      both(s);
      await s.close();
    },
    async 'Android: без интернет, после с интернет'() {
      const s = await open(true, { ago: 1 });
      s.net = false;
      await s.back(120);
      assert.deepEqual(s.calls, []);
      assert.equal(await s.kg(), 85);
      assert.match(await s.msg(), /^Withings: /);
      s.net = true;
      await s.p.evaluate(() => dispatchEvent(new Event('online')));
      await s.p.waitForTimeout(500);
      both(s);
      await s.close();
    },
    async 'myAir иска код: само един опит, без смяна на екрана'() {
      const s = await open(true, { ago: 1 });
      s.air = 'm-code';
      await s.back(120);
      both(s);
      assert.equal(await s.scr(), 'home');
      assert.match(await s.msg(), /код от имейла.*Withings: /);
      await s.back(1500);
      assert.deepEqual(s.calls, ['data'], 'не праща втори код');
      await s.p.evaluate(() => (Date.now = window._real));
      await s.reload();
      assert.match(await s.msg(), /код от имейла/, 'обяснението остава');
      s.air = 'ok';
      await s.p.click('#nav [data-go=vitals]');
      await s.p.click('#airget');
      await s.p.waitForFunction(() => !document.getElementById('airget').disabled);
      await s.p.click('#nav [data-go=home]');
      assert(!/код/.test(await s.msg()));
      await s.back(60);
      both(s);
      await s.close();
    },
    async 'временна грешка: последните данни остават'() {
      const s = await open(true, { ago: 1 });
      s.air = 'm-down';
      s.wit = 'withings';
      await s.back(120);
      assert.equal(await s.kg(), 85);
      assert.match(await s.msg(), /не успях.*Withings: /);
      await s.back(31);
      assert.deepEqual(s.calls, ['data']);
      await s.close();
    },
    async 'уеб с ключ: само, без прозорец на Google'() {
      const s = await open(false, { key: KEY });
      both(s);
      assert.equal(await s.kg(), 81.3);
      assert.equal(await s.p.evaluate(() => window._prompts || 0), 0);
      assert.equal(await s.p.evaluate(() => localStorage.getItem('mt.u.1.dirty')), null);
      await s.close();
    },
    async 'уеб без ключ: веднъж с бутона, после само; изход трие ключа'() {
      const s = await open(false);
      assert.deepEqual(s.calls, []);
      assert.equal(await s.p.evaluate(() => window._prompts || 0), 0);
      await s.p.click('#refresh');
      await s.p.waitForFunction(() => localStorage.getItem('mt.u.1.bkey'));
      await s.p.waitForFunction(() => !document.getElementById('refresh').disabled);
      await s.p.waitForTimeout(300);
      assert(!JSON.stringify(s.doc).includes(KEY), 'ключът не отива в Drive');
      await s.p.evaluate(() => {
        for (const k of ['health', 'air']) {
          const v = JSON.parse(localStorage.getItem('mt.u.1.' + k));
          v.at -= 36e5;
          localStorage.setItem('mt.u.1.' + k, JSON.stringify(v));
        }
        localStorage.removeItem('mt.u.1.auto');
      });
      await s.reload();
      both(s);
      assert.equal(await s.p.evaluate(() => window._prompts || 0), 0);
      await s.p.click('#logout');
      assert.equal(await s.p.evaluate(() => localStorage.getItem('mt.u.1.bkey')), null);
      await s.close();
    },
    async 'уеб с невалиден ключ: маха го и не показва грешка за профила'() {
      const s = await open(false, { key: 'x'.repeat(64) });
      assert.equal(await s.p.evaluate(() => localStorage.getItem('mt.u.1.bkey')), null);
      assert(!/собственик/.test(await s.msg()));
      assert.equal(await s.kg(), 85);
      await s.close();
    },
    async 'изход по време на обновяване: данните не отиват другаде; въвеждането не се трие'() {
      let go;
      const s = await open(false, { key: KEY, ago: 1 });
      s.hold = new Promise((r) => (go = r));
      await s.p.click('#nav [data-go=vitals]');
      await s.p.fill('#kg2', '77');
      await s.back(120);
      assert.equal(s.calls.length, 2);
      go();
      await s.p.waitForTimeout(400);
      assert.equal(await s.p.inputValue('#kg2'), '77');
      assert.equal(await s.kg(), 81.3);
      s.hold = new Promise((r) => (go = r));
      await s.back(120);
      await s.p.click('#nav [data-go=home]');
      await s.p.click('#logout');
      go();
      await s.p.waitForTimeout(400);
      assert.equal(await s.p.evaluate(() => MT.st.health.kg.length), 0);
      assert.equal(await s.p.evaluate(() => localStorage.getItem('mt.health')), null);
      await s.close();
    },
  };
  for (const [name, f] of Object.entries(jobs))
    try {
      await f();
      console.log('✓', name);
    } catch (e) {
      console.log('ПАДНА', name, e.stack.slice(0, 500));
      process.exitCode = 1;
    }
  console.log('грешки', errs);
  await b.close();
})();

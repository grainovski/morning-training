// Самостоятелното приложение за Android: страница от файл с имитация на моста AndroidApp. Без вход, напомняния, вход, тиха синхронизация, данни отпреди входа, Withings, грешки
const ROOT = require('path').resolve(__dirname, '../..'),
  PAGE = require('url').pathToFileURL(ROOT + '/dist/index.html').href,
  OUT = process.env.OUT || require('fs').mkdtempSync(require('path').join(require('os').tmpdir(), 'mt-')),
  assert = require('assert'),
  chromium = require('./chrome.cjs'),
  seed = require('./seed.cjs');
const SCRIPT = 'https://script.google.com/macros/s/AKfycbTESTTESTTESTTESTTEST/exec';
(async () => {
  const b = await chromium.launch(),
    errs = [];
  try {
    const c = await b.newContext({
      viewport: { width: 390, height: 844 },
      userAgent: 'Mozilla/5.0 (Linux; Android 14; wv) Chrome/140 Mobile',
    });
    let doc = null,
      left = 3600,
      drop = 0,
      err = '',
      lack = false,
      ver = null,
      vers = 0,
      posts = [];
    await c.exposeFunction('_native', (kind, ...a) => {
      if (kind === 'drop') {
        drop++;
        left = 3600;
        return;
      }
      calls.push([kind, ...a]);
      if (kind === 'token')
        return err
          ? { email: a[1], error: err }
          : { email: a[1] || 'a@example.com', token: 't'.repeat(30) + '|' + a[2] };
    });
    const calls = [];
    await c.addInitScript(() => {
      window.AndroidVoice = { ready: () => true, speak() {}, stop() {} };
      window.AndroidApp = {
        token(id, e, s, q) {
          _native('token', id, e, s, q).then((r) => MTapp.token(id, r));
        },
        drop() {
          _native('drop');
        },
        remind(x) {
          _native('remind', x);
          return x ? Date.now() + 36e5 : 0;
        },
        canNotify: () => localStorage.getItem('_can') === '1',
        askNotify() {
          _native('ask');
          localStorage.setItem('_can', '1');
          setTimeout(() => MTapp.notified(), 20);
        },
        open(u) {
          _native('open', u);
        },
        version: () => '10 1.10',
        returned() {
          const r = window._ret || '';
          window._ret = '';
          return r;
        },
      };
    });
    const cors = {
      'access-control-allow-origin': '*',
      'access-control-allow-headers': '*',
      'access-control-allow-methods': '*',
    };
    const json = (r, o, status = 200) => r.fulfill({ status, headers: cors, json: o });
    await c.route(/^https:/, async (r) => {
      const q = r.request(),
        u = q.url(),
        m = q.method();
      if (m === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
      if (u.includes('/tokeninfo')) {
        const s = decodeURIComponent(q.postData()).split('|')[1].replace(/\+/g, ' ');
        return json(r, { expires_in: String(left), scope: lack ? 'openid' : s });
      }
      if (u.endsWith('/android/version.json')) {
        vers++;
        return ver ? json(r, ver) : r.abort();
      }
      if (u.includes('userinfo')) return json(r, { sub: '1', email: 'a@example.com', given_name: 'А' });
      if (u.includes('/revoke')) return json(r, {});
      if (u.startsWith(SCRIPT)) {
        const d = JSON.parse(q.postData());
        posts.push(d);
        return json(
          r,
          d.action === 'connect'
            ? { url: 'https://account.withings.com/oauth2_user/authorize2?x=1', state: 'S1' }
            : d.action === 'code'
              ? d.state === 'S1' && d.code === 'C1'
                ? { ok: true }
                : { error: 'state' }
              : { kg: [[Date.now() - 1e6, 80.5]], bp: [], steps: {}, cm: 180, cmAt: 1, at: Date.now(), sleep: [] },
        );
      }
      if (u.includes('/upload/')) {
        const t = q.postData();
        doc = JSON.parse(m === 'PATCH' ? t : t.slice(t.indexOf('{"v"'), t.lastIndexOf('}') + 1));
        return json(r, { id: 'f' });
      }
      if (u.includes('alt=media')) return json(r, doc);
      if (u.includes('/drive/')) return json(r, { files: doc ? [{ id: 'f' }] : [] });
      return r.abort();
    });
    const p = await c.newPage();
    p.on('pageerror', (x) => errs.push(x.message));
    const ready = () => p.waitForFunction(() => !document.getElementById('make').disabled),
      scr = () => p.evaluate(() => document.body.dataset.screen),
      cnt = () => p.evaluate(() => MT.st.log.length),
      vis = (s) => p.isVisible(s);
    await p.goto(PAGE);
    await p.evaluate(seed, 'full');
    await p.reload();
    await ready();
    const n = await cnt();
    assert.equal(await scr(), 'login');
    await p.screenshot({ path: OUT + '/a_login.png' });
    await p.click('#nologin');
    assert.equal(await scr(), 'home');
    assert(n > 10);
    await p.reload();
    await ready();
    assert.equal(await scr(), 'home');
    await p.click('#nav [data-go=log]');
    assert(await vis('#incard'));
    await p.screenshot({ path: OUT + '/a_log.png' });
    await p.click('#ingo');
    assert(await p.evaluate(() => androidBack()));
    assert.equal(await scr(), 'home');
    await p.click('#nav [data-go=log]');
    await p.click('#ingo');
    for (const [e, t] of [
      ['android:UNREGISTERED_ON_API_CONSOLE', /Google Cloud/],
      ['closed', /затворен/],
      ['offline', /интернет/],
      ['nogoogle', /без вход/],
      ['android:x', /настройките/],
    ]) {
      err = e;
      await p.click('#glogin');
      await p.waitForFunction(() => !document.getElementById('glogin').disabled);
      assert.match(await p.textContent('#loginerr'), t);
    }
    err = '';
    lack = true;
    await p.click('#glogin');
    await p.waitForFunction(() => !document.getElementById('glogin').disabled);
    assert.match(await p.textContent('#loginerr'), /Drive/);
    lack = false;
    drop = 0;
    left = 100;
    await p.click('#glogin');
    await p.waitForSelector('#ask:not([hidden])');
    assert.equal(drop, 1);
    console.log(await p.textContent('#asktext'));
    await p.screenshot({ path: OUT + '/a_ask.png' });
    await p.click('#askyes');
    assert.equal(await cnt(), n);
    await p.waitForTimeout(400);
    assert.equal(doc.log.length, n);
    calls.length = 0;
    doc.log = doc.log.slice(1);
    doc.log.push({ ...doc.log[0], id: 12345, u: 12345 });
    await p.reload();
    await ready();
    await p.waitForTimeout(500);
    assert.equal(calls.find((x) => x[0] === 'token')[4], true, 'тихо');
    assert.equal(await cnt(), n + 1);
    assert(!(await vis('#ask')));
    await p.click('#nav [data-go=prog]');
    const said = () => p.textContent('#remmsg'),
      plans = () => calls.filter((x) => x[0] === 'remind').map((x) => x[1]);
    assert.match(await said(), /10 минути преди/);
    assert(plans().every((x) => x === ''));
    await p.click('#remgo');
    await p.waitForFunction(() => /Следващото/.test(document.getElementById('remmsg').textContent));
    assert(calls.some((x) => x[0] === 'ask'));
    assert(!(await vis('#remgo')));
    await p.fill('#ptime', '08:15');
    await p.waitForTimeout(100);
    assert.equal(JSON.parse(plans().at(-1)).time, '08:15');
    await p.locator('#remcard').screenshot({ path: OUT + '/a_remind.png' });
    await p.evaluate(() => {
      localStorage.setItem('_can', '0');
      MTapp.notified();
    });
    assert.match(await said(), /спрени/);
    assert(await vis('#remgo'));
    await p.click('#remoff');
    await p.waitForTimeout(50);
    assert.equal(plans().at(-1), '');
    // който е ползвал календара, получава напомнянията включени и една молба за разрешение
    await p.evaluate(() => {
      localStorage.removeItem('mt.u.1.remind');
      localStorage.setItem('mt.u.1.cal', '{"id":"c1","u":1,"at":1}');
    });
    calls.length = 0;
    await p.reload();
    await ready();
    await p.waitForTimeout(100);
    assert.equal(calls.filter((x) => x[0] === 'ask').length, 1);
    assert.equal(JSON.parse(plans()[0]).week.length, 7);
    assert(!calls.some((x) => x[0] === 'token' && /calendar/.test(x[3])));
    await p.evaluate(() => localStorage.setItem('_can', '0'));
    await p.reload();
    await ready();
    await p.waitForTimeout(100);
    assert.equal(calls.filter((x) => x[0] === 'ask').length, 1, 'пита веднъж');
    await p.click('#nav [data-go=vitals]');
    await p.evaluate(() => {
      for (const d of document.querySelectorAll('details')) d.open = true;
    });
    await p.fill('#wurl', SCRIPT);
    await p.click('#wconn');
    await p.waitForTimeout(400);
    assert(calls.some((x) => x[0] === 'open' && x[1].startsWith('https://account.withings.com/')));
    await p.evaluate(() => {
      window._ret = JSON.stringify({ code: 'C1', state: 'BAD' });
      MTapp.returned();
    });
    await p.waitForTimeout(100);
    assert.match(await p.textContent('#wmsg'), /не е започната/);
    await p.evaluate(() => {
      window._ret = JSON.stringify({ code: 'C1', state: 'S1' });
      MTapp.returned();
    });
    await p.waitForFunction(() => /Обновено/.test(document.getElementById('wmsg').textContent));
    assert.equal(await p.evaluate(() => localStorage.getItem('mt.withings')), null);
    await p.click('#nav [data-go=home]');
    await p.click('#logout');
    await p.waitForTimeout(50);
    assert.equal(plans().at(-1), '', 'след изход не напомня');
    assert.equal(await scr(), 'login');
    await p.click('#nologin');
    assert.equal(await cnt(), n);
    await p.click('#nav [data-go=log]');
    await p.click('#ingo');
    await p.click('#glogin');
    await p.waitForFunction(() => document.body.dataset.screen === 'home');
    await p.waitForTimeout(200);
    assert(!(await vis('#ask')), 'не пита пак');
    await p.click('#nav [data-go=log]');
    await p.click('#wipe');
    await p.click('#askyes');
    await p.waitForFunction(() => document.body.dataset.screen === 'login');
    assert(
      await p.evaluate(() =>
        [...document.querySelectorAll('a')].some(
          (a) => a.href === 'https://grainovski.github.io/morning-training/privacy.html',
        ),
      ),
    );
    // нова версия: без интернет, същата, по-нова, „По-късно“, повредена
    const open = async (v) => {
      ver = v;
      await p.reload();
      await ready();
      await p.waitForTimeout(250);
      if ((await scr()) === 'login') await p.click('#nologin');
      return vis('#newver');
    };
    assert.equal(await open(null), false);
    assert.equal(await open({ code: 10, name: '1.10' }), false);
    assert.equal(await open({ code: 11, name: '<b>' }), false);
    assert.equal(await open('x'), false);
    assert.equal(await open({ code: 11, name: '1.11' }), true);
    await p.screenshot({ path: OUT + '/a_new.png' });
    await p.click('#newget');
    await p.waitForTimeout(50);
    assert.equal(calls.at(-1)[1], 'https://grainovski.github.io/morning-training/android/morning-training.apk?v=11');
    await p.screenshot({ path: OUT + '/a_new2.png' });
    await p.click('#newlater');
    assert(!(await vis('#newver')));
    assert.equal(await open({ code: 11, name: '1.11' }), false);
    assert.equal(await open({ code: 12, name: '1.12' }), true);
    assert(vers >= 7);
    for (const t of ['home', 'login']) {
      if (t === 'login') {
        await p.click('#nav [data-go=log]');
        await p.click('#ingo');
      }
      await p.click('#' + t + ' [data-about]');
      assert.equal(await scr(), 'about');
      const x = await p.textContent('#about');
      for (const w of [
        `Версия ${require('../../package.json').version.replace(/\.0$/, '')} от `,
        '© 2026 Георги Райновски',
        'Claude Code',
        '24 декември 2026',
      ])
        assert(x.includes(w), w);
      await p.screenshot({ path: OUT + '/a_about.png', fullPage: true });
      if (t === 'home') await p.click('#aboutback');
      else assert(await p.evaluate(() => androidBack()));
      assert.equal(await scr(), t);
    }
    // страницата за връщане от Withings в браузъра на телефона
    const w = await c.newPage();
    await c.route('https://t.example/**', (r) =>
      r.fulfill({ contentType: 'text/html', path: ROOT + '/docs/withings.html' }),
    );
    await w.goto('https://t.example/withings.html?code=C1&state=S1');
    assert.match(
      await w.getAttribute('#b', 'href'),
      /^intent:\/\/withings\?code=C1&state=S1#Intent;scheme=bgmorningtraining;package=bg\.morningtraining;end$/,
    );
    assert(!w.url().includes('C1'));
    // бутонът „Назад“ в уеб версията на телефон
    const e = await b.newContext({ userAgent: 'Mozilla/5.0 (Linux; Android 14) Chrome/140 Mobile' }),
      g = await e.newPage();
    await e.route('https://u.example/**', (r) =>
      r.fulfill({ contentType: 'text/html', path: ROOT + '/dist/index.html' }),
    );
    await g.goto('https://u.example/');
    await g.waitForFunction(() => !document.getElementById('make').disabled);
    await g.click('#nav [data-go=log]');
    await g.goBack();
    await g.waitForTimeout(100);
    assert.equal(await g.evaluate(() => document.body.dataset.screen), 'home');
    console.log('грешки', errs);
  } catch (x) {
    console.error('ПАДНА', x.stack.slice(0, 600));
    process.exitCode = 1;
  }
  await b.close();
})();

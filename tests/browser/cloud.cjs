const ROOT = require('path').resolve(__dirname, '../..'),
  PAGE = require('url').pathToFileURL(ROOT + '/dist/index.html').href,
  OUT = process.env.OUT || require('fs').mkdtempSync(require('path').join(require('os').tmpdir(), 'mt-'));
// вход и Drive с имитация на Google (истински клиент още няма)
const chromium = require('./chrome.cjs');
const fs = require('fs'),
  http = require('http'),
  path = require('path'),
  assert = require('assert');
const R = ROOT + '/docs';
const sha = (t) => require('crypto').createHash('sha256').update(t).digest('base64');
/** Сменя номера на Google клиента с пробен и контролната сума на този скрипт в защитата на страницата. */
function withClient(html) {
  const old = html.match(/<script>(window\.MT_CONFIG=.*?)<\/script>/)[1],
    now = old.replace(/"clientId":"[^"]*"/, '"clientId":"test.apps.googleusercontent.com"');
  return html.replace(old, () => now).replace(sha(old), () => sha(now));
}
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0];
  if (f === '/') f = '/index.html';
  try {
    let d = fs.readFileSync(R + f);
    if (f === '/index.html') d = withClient(d.toString());
    r.writeHead(200, {
      'content-type':
        { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png' }[path.extname(f)] || 'application/json',
    });
    r.end(d);
  } catch {
    r.writeHead(404);
    r.end();
  }
});
srv
  .listen(0, '127.0.0.1', async () => {
    const url = `http://localhost:${srv.address().port}/`,
      b = await chromium.launch(),
      errs = [];
    const drive = {};
    const cals = {},
      wcalls = [];
    let calN = 0,
      calmode = 'off',
      wmode = 'login',
      wstate = 'bad',
      emode = '',
      smode = 'old',
      amode = 'setup';
    const ymd = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
    let who = 'A',
      mode = 'ok',
      calls = [];
    const mk = async () => {
      const c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
      await c.route('https://accounts.google.com/gsi/client', (r) =>
        r.fulfill({
          contentType: 'text/javascript',
          body: `window.google={accounts:{oauth2:{initTokenClient:c=>({requestAccessToken(){window.__cfg=c;fetch('https://openidconnect.googleapis.com/mode?s='+encodeURIComponent(c.scope)).then(r=>r.text()).then(m=>m==='closed'?c.error_callback({type:'popup_closed'}):c.callback({access_token:'tok',expires_in:3600,scope:m}))}}),hasGrantedAllScopes:r=>r.scope!=='noscope',revoke:(t,f)=>f({successful:true})}}}`,
        }),
      );
      await c.route(/account\.withings\.com/, (r) =>
        r.fulfill({ status: 302, headers: { location: url + 'withings.html?code=SECRETCODE&state=' + wstate } }),
      );
      await c.route(/script\.google\.com/, async (r) => {
        if (emode === 'net') return r.abort();
        if (r.request().method() === 'GET') return r.fulfill({ body: 'x' });
        if (emode === 'html') return r.fulfill({ contentType: 'text/html', body: '<html>' });
        if (emode === 'old' || emode === 'setup')
          return r.fulfill({
            headers: { 'access-control-allow-origin': '*' },
            body: JSON.stringify(emode === 'old' ? { error: 'action' } : { error: 'setup' }),
          });
        const q = JSON.parse(r.request().postData());
        wcalls.push(q.action);
        const H = { 'access-control-allow-origin': '*' };
        const o =
          q.action === 'code'
            ? q.code === 'SECRETCODE' && q.state === 'good'
              ? { ok: true }
              : { error: 'state' }
            : q.token !== 'tok'
              ? { error: 'owner' }
              : q.action === 'connect'
                ? { url: 'https://account.withings.com/oauth2_user/authorize2?x=1', state: 'good' }
                : q.action === 'myair'
                  ? amode === 'ok' || q.code === '123456'
                    ? ((amode = 'ok'),
                      {
                        nights: [
                          [ymd(2), 390, 2.4, 8, 88],
                          [ymd(1), 432, 1.8, 6.5, 92],
                        ],
                        at: Date.now(),
                      })
                    : { error: amode === 'code' && q.code ? 'm-badcode' : 'm-' + amode }
                  : q.action === 'data'
                    ? wmode === 'login'
                      ? { error: 'login' }
                      : {
                          ...(smode === 'old'
                            ? {}
                            : {
                                sleep:
                                  smode === 'null'
                                    ? null
                                    : smode === 'none'
                                      ? []
                                      : [
                                          [ymd(2), 405, 70, 250, 85, 0],
                                          [ymd(1), 432, 80, 260, 92, 81],
                                        ],
                              }),
                          kg: [
                            [Date.now() - 1000, 81.3],
                            [Date.now() - 35 * 864e5, 83],
                          ],
                          bp: [[Date.now() - 1000, 164, 92, 66]],
                          steps: { [new Date(Date.now() - 864e5).toISOString().slice(0, 10)]: 8200 },
                          cm: 178,
                          cmAt: 1700000000000,
                          at: Date.now(),
                        }
                    : { ok: true };
        r.fulfill({ headers: H, contentType: 'application/json', body: JSON.stringify(o) });
      });
      await c.route(/googleapis\.com/, async (r) => {
        const q = r.request(),
          u = new URL(q.url()),
          cors = {
            'access-control-allow-origin': '*',
            'access-control-allow-headers': '*',
            'access-control-allow-methods': '*',
          };
        if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
        calls.push(q.method() + ' ' + u.pathname);
        const J = (o) => r.fulfill({ headers: cors, contentType: 'application/json', body: JSON.stringify(o) });
        if (u.pathname.startsWith('/calendar/v3/calendars')) {
          const [, , , , cid, , eid] = u.pathname.split('/'),
            m = q.method();
          if (calmode === 'off') return r.fulfill({ status: 403, headers: cors, body: '{}' });
          if (!cid) {
            const id = 'c' + ++calN;
            cals[id] = {};
            return J({ id });
          }
          if (!cals[cid]) return r.fulfill({ status: 404, headers: cors, body: '{}' });
          if (u.pathname.endsWith('/events')) {
            if (m === 'GET') return J({ items: Object.entries(cals[cid]).map(([id, e]) => ({ id, ...e })) });
            cals[cid]['e' + ++calN] = JSON.parse(q.postData());
            return J({});
          }
          if (eid) {
            if (m === 'PUT') cals[cid][eid] = JSON.parse(q.postData());
            else delete cals[cid][eid];
            return m === 'PUT' ? J({}) : r.fulfill({ status: 204, headers: cors });
          }
          if (m === 'DELETE') {
            delete cals[cid];
            return r.fulfill({ status: 204, headers: cors });
          }
          return J({ id: cid });
        }
        if (u.pathname === '/mode')
          return r.fulfill({ headers: cors, body: mode === 'ok' ? 'ok ' + (u.searchParams.get('s') ?? '') : mode });
        if (mode === 'down') return r.fulfill({ status: 500, headers: cors, body: '' });
        if (u.pathname === '/v1/userinfo') return J({ sub: 's' + who, email: who + '@example.com', name: who });
        if (q.method() === 'POST') {
          const t = q.postDataBuffer().toString();
          drive[who] = JSON.parse(t.split('\r\n\r\n')[2].split('\r\n--')[0]);
          assert(t.includes('appDataFolder'));
          return J({ id: 'f' });
        }
        if (q.method() === 'PATCH') {
          drive[who] = JSON.parse(q.postData());
          return J({ id: 'f' });
        }
        if (q.method() === 'DELETE') {
          delete drive[who];
          return r.fulfill({ status: 204, headers: cors });
        }
        if (u.searchParams.get('alt')) return J(drive[who]);
        return J({ files: drive[who] ? [{ id: 'f' }] : [] });
      });
      const p = await c.newPage();
      p.on('pageerror', (e) => errs.push(e.message));
      await p.goto(url);
      await p.waitForFunction(() => !document.getElementById('make').disabled);
      return p;
    };
    const scr = (p) => p.evaluate(() => document.body.dataset.screen),
      run = (p) =>
        p.evaluate(() => {
          document.querySelector('[data-kind=power]').click();
          document.getElementById('make').click();
          document.getElementById('start').click();
          while (MT.st.playing) MT.step(1);
        });
    const p = await mk();
    assert.equal(await scr(p), 'login');
    await p.screenshot({ path: OUT + '/c_login.jpg', type: 'jpeg' });
    for (const m of ['closed', 'noscope', 'down']) {
      mode = m;
      await p.click('#glogin');
      await p.waitForFunction(
        () => document.getElementById('loginerr').textContent && !document.getElementById('glogin').disabled,
      );
      console.log(m, await scr(p), await p.textContent('#loginerr'));
    }
    mode = 'ok';
    await p.click('#glogin');
    await p.waitForFunction(() => document.body.dataset.screen === 'home');
    console.log('вход', await p.textContent('#who'), await p.evaluate(() => __cfg.scope));
    await run(p);
    await p.fill('#kg1', '82');
    await p.click('#kg1ok');
    await p.click('[data-feel="3"]');
    await p.waitForTimeout(700);
    assert.equal(drive.A.log.length, 1);
    assert.equal(drive.A.log[0].feel, 3);
    assert.equal(drive.A.kg, 82);
    await p.screenshot({ path: OUT + '/c_done.jpg', type: 'jpeg', fullPage: true });
    const p2 = await mk();
    await p2.click('#glogin');
    await p2.waitForFunction(() => document.body.dataset.screen === 'home');
    assert.equal(await p2.evaluate(() => MT.st.log.length + '/' + MT.st.kg), '1/82');
    await p2.click('#weekcard');
    await p2.click('[data-walk="30"]');
    await p2.waitForTimeout(500);
    assert.equal(drive.A.log.length, 2);
    await p.click('#tolog');
    await p.click('#syncbtn');
    await p.waitForTimeout(500);
    assert.equal(await p.evaluate(() => MT.st.log.length), 2);
    await p.screenshot({ path: OUT + '/c_log.jpg', type: 'jpeg', fullPage: true });
    await p.click('.ent button');
    await p.click('#askyes');
    await p.waitForTimeout(500);
    await p2.click('#syncbtn');
    await p2.waitForTimeout(500);
    assert.equal(await p2.evaluate(() => MT.st.log.filter((e) => !e.del).length), 1);
    console.log('две устройства: да');
    await p.reload();
    await p.waitForFunction(() => !document.getElementById('make').disabled);
    assert.equal(await scr(p), 'home');
    assert.equal(await p.evaluate(() => MT.st.log.filter((e) => !e.del).length), 1);
    await p.click('[data-go=prog]');
    assert.equal(await scr(p), 'prog');
    await p.waitForTimeout(400);
    await p.click('#calgo');
    await p.waitForFunction(() => /API/.test(document.getElementById('calmsg').textContent));
    console.log(await p.textContent('#calmsg'));
    calmode = 'on';
    const E = () =>
      Object.values(cals).map((c) =>
        Object.values(c).map((e) => (e.recurrence?.[0] ?? '--').slice(-2) + ' ' + e.summary),
      );
    await p.click('#calgo');
    await p.waitForFunction(() => /Готово/.test(document.getElementById('calmsg').textContent));
    console.log(E());
    assert.equal(E().length, 1);
    assert.equal(E()[0].length, 6);
    await p.click('#calgo');
    await p.waitForTimeout(500);
    assert.equal(E()[0].length, 6);
    await p.selectOption('#pd1', 'rest');
    await p.selectOption('#pd6', 'walk');
    await p.fill('#ptime', '08:15');
    await p.waitForTimeout(300);
    console.log(await p.textContent('#calmsg'));
    await p.screenshot({ path: OUT + '/c_prog.jpg', type: 'jpeg', fullPage: true });
    await p.click('#calgo');
    await p.waitForTimeout(700);
    console.log(E());
    assert.equal(E()[0].length, 6);
    assert(Object.values(Object.values(cals)[0]).every((e) => /T08:15/.test(e.start.dateTime)));
    // повторение следващата седмица
    await p.click('[data-go=home]');
    await run(p);
    const rm = () => p.textContent('#repmsg'),
      ids = () => p.evaluate(() => JSON.stringify([MT.st.done.ex.m, MT.st.done.kit, MT.st.done.ex.n]));
    console.log(await rm(), '|', await p.textContent('#repgo'));
    const want = await ids();
    await p.click('#repgo');
    await p.waitForFunction(() => !/Обновяване/.test(document.getElementById('repmsg').textContent));
    console.log(await rm());
    console.log(E());
    const ex = Object.values(Object.values(cals)[0]);
    console.log(
      ex.map((e) => e.recurrence?.[1]).filter(Boolean),
      ex.filter((e) => !e.recurrence).map((e) => e.start.dateTime + ' ' + e.summary),
    );
    await p.screenshot({ path: OUT + '/c_rep.jpg', type: 'jpeg', fullPage: true });
    await p2.click('#syncbtn');
    await p2.waitForTimeout(500);
    assert.equal(await p2.evaluate(() => MT.st.reps.length), 1);
    await p.click('#tolog');
    console.log('дневник:', await p.textContent('#hist .ent'));
    await p.screenshot({ path: OUT + '/c_log.jpg', type: 'jpeg', fullPage: true });
    await p.click('[data-go=prog]');
    console.log(await p.textContent('#repcard'));
    await p.evaluate(() => {
      const N = Date;
      window.__N = N;
      const sh = 7 * 864e5;
      window.Date = class extends N {
        constructor(...a) {
          a.length ? super(...a) : super(N.now() + sh);
        }
        static now() {
          return N.now() + sh;
        }
      };
    });
    await p.click('[data-go=home]');
    console.log('след седмица:', await p.textContent('#now'));
    assert(await p.isVisible('#repoff'));
    await p.click('#startnow');
    await p.evaluate(() => {
      while (MT.st.playing) MT.step(1);
    });
    assert.equal(await ids(), want);
    await p.click('#home2');
    assert(!(await p.isVisible('#repoff')));
    await p.evaluate(() => {
      window.Date = __N;
      MT.st.log.at(-1);
    });
    await p.click('[data-go=prog]');
    await p.click('#replist button');
    await p.waitForFunction(
      () =>
        /отменено/.test(document.getElementById('repcal').textContent) &&
        !/Обновяване/.test(document.getElementById('repcal').textContent),
    );
    console.log(await p.textContent('#repcal'));
    assert(!Object.values(Object.values(cals)[0]).some((e) => !e.recurrence || e.recurrence[1]));
    await p2.click('#syncbtn');
    await p2.waitForTimeout(500);
    assert.equal(await p2.evaluate(() => MT.st.prog.time + MT.st.cal.id), '08:15' + Object.keys(cals)[0]);
    await p.click('[data-go=vitals]');
    const G = 'https://script.google.com/macros/s/AKfycbxAAAAAAAAAAAAAAAAAAAAA/exec',
      msg = async (v) => {
        await p.fill('#wurl', v);
        await p.click('#wconn');
        await p.waitForFunction(() => !document.getElementById('wconn').disabled);
        console.log(
          v.slice(-22) || '(празно)',
          '→',
          await p.textContent('#wmsg'),
          '| поле:',
          await p.inputValue('#wurl'),
        );
      };
    for (const v of [
      '',
      'https://evil.com/exec',
      'https://grainovski.github.io/morning-training/withings.html',
      G.replace('exec', 'dev'),
      'https://script.google.com/home/projects/abc/edit',
    ])
      await msg(v);
    for (const e of ['net', 'html', 'old', 'setup']) {
      emode = e;
      await msg(G);
    }
    emode = '';
    await p.evaluate(() => MT.expire());
    await msg(' ' + G.replace('/s/', '/u/0/s/') + '?x=1 ');
    assert.equal(await p.inputValue('#wurl'), G);
    const conn = async () => {
      const [pop] = await Promise.all([p.waitForEvent('popup'), p.click('#wconn')]);
      await pop.waitForURL(/withings\.html$/);
      await pop.waitForFunction(() => !/приема отговора|Свързване/.test(document.getElementById('t').textContent));
      console.log(
        'връщане:',
        pop.url().split('/').pop(),
        await pop.evaluate(() => history.length + ' ' + document.getElementById('t').textContent),
      );
      await pop.close();
    };
    await conn();
    wstate = 'good';
    wmode = 'ok';
    await conn();
    await p.waitForFunction(() => /Обновено/.test(document.getElementById('wmsg').textContent));
    console.log('данните дойдоха сами');
    wmode = 'login';
    await p.click('#wget');
    await p.waitForTimeout(300);
    console.log(await p.textContent('#wmsg'));
    wmode = 'ok';
    await p.click('#wget');
    await p.waitForFunction(() => /Обновено/.test(document.getElementById('wmsg').textContent));
    assert(/обновете скрипта/.test(await p.textContent('#sleepnote')));
    for (const m of ['null', 'none', 'data']) {
      smode = m;
      await p.click('#wget');
      await p.waitForFunction(
        () => !document.getElementById('wget').disabled && /Обновено/.test(document.getElementById('wmsg').textContent),
      );
      console.log('сън', m, '|', await p.textContent('#wmsg'), '|', await p.textContent('#sleepnote'));
    }
    assert(/7 ч 12 мин/.test(await p.textContent('#health')));
    console.log(await p.textContent('#health'), '|', await p.textContent('#bmi'), await p.textContent('#bmitext'));
    const air = async (sel) => {
      await p.click(sel);
      await p.waitForFunction(() => !document.getElementById('airget').disabled);
      console.log('myAir', amode, '|', await p.textContent('#airmsg'), '| код:', await p.isVisible('#aircode'));
    };
    console.log(await p.textContent('#airmsg'));
    for (const m of ['setup', 'login', 'code']) {
      amode = m;
      await air('#airget');
    }
    await p.fill('#aircode', '111');
    await air('#aircodego');
    assert(await p.isVisible('#aircode'));
    await p.fill('#aircode', ' 123 456 ');
    await air('#aircodego');
    assert(!(await p.isVisible('#aircode')));
    console.log(await p.textContent('#air'));
    await p.screenshot({ path: OUT + '/c_body.jpg', type: 'jpeg', fullPage: true });
    await p.click('[data-go=home]');
    console.log(await p.textContent('#bpnote'));
    {
      const n = wcalls.length;
      amode = 'down';
      await p.click('#refresh');
      await p.waitForFunction(() => !document.getElementById('refresh').disabled);
      console.log('обнови:', wcalls.slice(n).join(), '|', await p.textContent('#dashmsg'));
      amode = 'code';
      await p.click('#refresh');
      await p.waitForFunction(() => document.body.dataset.screen === 'vitals');
      assert(await p.isVisible('#aircode'));
      amode = 'ok';
      await p.click('[data-go=home]');
      await p.click('#refresh');
      await p.waitForFunction(() => !document.getElementById('refresh').disabled);
      console.log(await p.textContent('#dashmsg'), '|', await p.textContent('#tiles'));
    }
    await p.screenshot({ path: OUT + '/c_home.jpg', type: 'jpeg', fullPage: true });
    await p.waitForTimeout(300);
    who = 'B';
    await p.click('#logout');
    assert.equal(await scr(p), 'login');
    await p.waitForFunction(() => window.google);
    await p.click('#glogin');
    await p.waitForFunction(() => document.body.dataset.screen === 'home');
    assert.equal(await p.evaluate(() => MT.st.log.length), 0);
    console.log('втори човек: празен дневник');
    who = 'A';
    await p2.click('#wipe');
    await p2.click('#askyes');
    await p2.waitForFunction(() => document.body.dataset.screen === 'login');
    assert(!drive.A);
    assert.equal(Object.keys(cals).length, 0);
    assert(wcalls.includes('disconnect'));
    assert(wcalls.includes('myairoff'));
    console.log('изтриване: да', await p2.evaluate(() => Object.keys(localStorage)));
    // офлайн със service worker
    const c = await b.newContext(),
      o = await c.newPage();
    await o.goto(url);
    await o.evaluate(() => navigator.serviceWorker.ready);
    await o.waitForTimeout(800);
    await c.setOffline(true);
    await o.reload();
    await o.waitForFunction(() => !document.getElementById('make').disabled);
    console.log('без интернет се отваря:', await scr(o));
    console.log('грешки', errs);
    await b.close();
    srv.close();
  })
  .on('error', console.log);
process.on('unhandledRejection', (e) => {
  console.log('ПАДНА', e.message);
  process.exit(1);
});

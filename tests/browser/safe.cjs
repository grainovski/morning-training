// Нищо не се губи: прекъсната тренировка, съобщения по време на тренировка, синхронизация, копие, 3D сцена
const chromium = require('./chrome.cjs'),
  { phone } = require('./phone.cjs'),
  assert = require('assert'),
  fs = require('fs');
const T = Date.now() - 3 * 864e5;
const entry = (id, o) => ({
  id,
  kind: 'power',
  level: 'mid',
  kit: [],
  sec: 900,
  mm: 60,
  str: true,
  bal: true,
  aer: 2,
  full: true,
  feel: 0,
  u: id,
  ...o,
});
const state = (p) =>
  p.evaluate(() => ({
    screen: document.body.dataset.screen,
    playing: MT.st.playing,
    sec: Object.values(MT.st.acc || {}).reduce((a, b) => a + b, 0),
    i: MT.st.i,
    log: MT.st.log.length,
    ask: document.getElementById('ask').hidden ? '' : document.getElementById('ask').textContent,
  }));
const go = (p, n) =>
  p.evaluate((n) => {
    for (let i = 0; i < n; i++) MT.step(1);
  }, n);
const near = (a, b, d, t) => assert(Math.abs(a - b) <= d, `${t}: ${a} вместо ${b}`);

async function run(b, all) {
  const x = await phone(b, {}),
    { p } = x;
  all.push(x);
  await p.click('#nologin');
  // продължаване
  await p.click('#startnow');
  await go(p, 400);
  const was = await state(p);
  assert.equal(was.screen, 'player');
  await x.reload();
  let s = await state(p);
  assert.match(s.ask, /беше прекъсната/);
  assert.equal(s.log, 0);
  await p.click('#askyes');
  s = await state(p);
  assert(s.playing && s.screen === 'player');
  assert.equal(s.i, was.i);
  near(s.sec, was.sec, 12, 'запазено време');
  // запис на направеното
  await go(p, 30);
  await x.reload();
  assert.equal(await p.textContent('#askno'), 'Запиши дотук');
  await p.click('#askno');
  await x.at('done');
  s = await state(p);
  assert.equal(s.log, 1);
  const e = await p.evaluate(() => MT.st.log[0]);
  near(e.sec, was.sec + 30, 24, 'записано време');
  assert.equal(e.full, false);
  await x.reload();
  assert.equal((await state(p)).ask, '');
  // под 3 минути: само продължаване или отказ
  await p.click('#startnow');
  await go(p, 40);
  await x.reload();
  assert.equal(await p.textContent('#askno'), 'Откажи я');
  await p.click('#askno');
  await x.reload();
  s = await state(p);
  assert.equal(s.ask + s.log, '1');
  // стара прекъсната тренировка и повреден запис
  await p.click('#startnow');
  await go(p, 400);
  const run = await p.evaluate(() => {
    const k = Object.keys(localStorage).find((k) => /^mt\..*run$/.test(k)),
      r = JSON.parse(localStorage[k]);
    MT.st.playing = false;
    localStorage[k] = JSON.stringify({ ...r, at: r.at - 2 * 864e5, t: r.t - 2 * 864e5 });
    return k;
  });
  await x.reload();
  assert.match((await state(p)).ask, /Да запиша ли направеното/);
  await p.click('#askyes');
  await x.at('done');
  assert.equal((await state(p)).log, 2);
  await p.evaluate((k) => (localStorage[k] = '{"at":"x","main":[1]}'), run);
  await x.reload();
  assert.equal((await state(p)).ask, '');
  assert.equal(await p.evaluate((k) => localStorage[k] ?? null, run), null);
}

async function messages(b, all) {
  const x = await phone(b, {}),
    { p, c } = x;
  all.push(x);
  await p.click('#glogin');
  await x.at('home');
  const U = 'https://script.google.com/macros/s/AKfycbTESTTESTTESTTESTTEST/exec';
  await p.evaluate((u) => {
    localStorage.setItem('mt.u.1.wurl', JSON.stringify(u));
    localStorage.setItem('mt.u.1.air', JSON.stringify({ nights: [['2026-12-24', 400, 2, 3, 90]], at: Date.now() }));
  }, U);
  let open;
  await c.route(U, async (r) => {
    await new Promise((k) => (open = k));
    r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: { error: 'm-code' } });
  });
  await x.reload();
  await p.waitForTimeout(500);
  await p.click('#refresh');
  await p.waitForTimeout(400);
  await p.click('#startnow');
  await go(p, 300);
  open();
  await p.waitForTimeout(600);
  let s = await state(p);
  assert(s.playing && s.screen === 'player', 'кодът от myAir прекъсна тренировката');
  await p.evaluate(() => {
    window._ret = '{"code":"x","state":"y"}';
    MTapp.returned();
  });
  await p.waitForTimeout(200);
  s = await state(p);
  assert(s.playing && s.screen === 'player', 'връщането от Withings прекъсна тренировката');
  await p.evaluate(() => MT.finish(false));
  assert.match(await p.textContent('#donelater'), /Withings/);
}

async function picture(b, all) {
  const x = await phone(b, {}),
    { p } = x;
  all.push(x);
  await p.click('#nologin');
  await p.click('#startnow');
  await go(p, 30);
  await p.click('#play');
  await p.waitForTimeout(500);
  const n = await p.evaluate(async () => {
    const r = MT.S().renderer,
      f = r.render;
    let n = 0;
    r.render = (...a) => (n++, f.apply(r, a));
    await new Promise((ok) => setTimeout(ok, 3000));
    r.render = f;
    return n;
  });
  assert(n <= 4, 'на пауза за 3 с се рисува ' + n + ' пъти');
  // яркостта след връщане на загубена 3D сцена
  const light = () =>
    p.evaluate(async () => {
      await new Promise((k) => setTimeout(k, 1500));
      const S = MT.S(),
        g = S.renderer.getContext();
      S.renderer.render(S.scene, S.camera);
      const w = g.drawingBufferWidth,
        h = g.drawingBufferHeight,
        d = new Uint8Array(w * h * 4);
      g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, d);
      let sum = 0;
      for (let i = 0; i < d.length; i += 4) sum += d[i] + d[i + 1] + d[i + 2];
      return sum / (w * h * 3);
    });
  const before = await light();
  await p.evaluate(async () => {
    const e = MT.S().renderer.getContext().getExtension('WEBGL_lose_context');
    e.loseContext();
    await new Promise((k) => setTimeout(k, 500));
    e.restoreContext();
  });
  near(await light(), before, 3, 'яркост след връщане');
  assert(before > 30);
}

async function sync(b, all) {
  const store = {
    doc: { v: 3, log: [entry(T, { hr: 120 }), { id: T + 1, kind: 'yoga', sec: 900, u: T + 1 }], mood: { a: 1 } },
  };
  let hold = null;
  const A = await phone(b, store),
    B = await phone(b, store, async (k) => hold && k === hold.kind && (await new Promise((r) => hold.go.push(r))));
  all.push(A, B);
  for (const x of [A, B]) {
    await x.p.click('#glogin');
    await x.at('home');
    await x.p.waitForTimeout(400);
  }
  assert.equal(store.doc.log.find((e) => e.id === T).hr, 120);
  assert.equal(store.doc.log.filter((e) => e.kind === 'yoga').length, 1);
  assert.deepEqual(store.doc.mood, { a: 1 });
  const walk = async (x) => {
      await x.p.click('#nav [data-go=log]');
      await x.p.click('[data-walk]');
    },
    walks = () => store.doc.log.filter((e) => e.kind === 'walk').length;
  // друго устройство записва, докато това чете
  for (const kind of ['read', 'write']) {
    const n = walks();
    hold = { kind, go: [] };
    await walk(B);
    await B.p.waitForTimeout(400);
    await walk(A);
    await A.p.waitForTimeout(700);
    const go = hold.go;
    hold = null;
    go.forEach((f) => f());
    await B.p.waitForTimeout(kind === 'read' ? 1500 : 6500); // при write загубата се открива с проверката след 4 с
    assert.equal(walks(), n + 2, 'загубен запис при ' + kind);
  }
  // без промяна няма излишен запис
  await A.p.waitForTimeout(5000);
  const n = store.writes;
  await A.p.click('#syncbtn');
  await A.p.waitForTimeout(800);
  assert.equal(store.writes, n);
  // файл, който само по-нова версия може да променя
  store.doc = { ...store.doc, need: 99 };
  await walk(A);
  await A.p.waitForTimeout(800);
  assert.equal(store.writes, n);
  assert.match(await A.p.textContent('#sync'), /Обновете приложението/);
  // увиснала връзка: ясно съобщение вместо вечно чакане
  delete store.doc.need;
  hold = { kind: 'read', go: [] };
  await walk(B);
  await B.p.waitForFunction(() => /не отговори навреме/.test(document.getElementById('sync').textContent), null, {
    timeout: 40000,
  });
  assert.equal(await B.p.isDisabled('#syncbtn'), false);
  hold = null;
  await B.p.click('#syncbtn');
  await B.p.waitForTimeout(800);
  assert.match(await B.p.textContent('#sync'), /инхронизиран/);
}

async function copy(b, all) {
  const x = await phone(b, {}),
    y = await phone(b, {});
  all.push(x, y);
  for (const { p } of [x, y]) {
    await p.click('#nologin');
    await p.click('#nav [data-go=log]');
  }
  await x.p.click('[data-walk]');
  await x.p.click('#bksave');
  await x.p.waitForFunction(() => /записано/.test(document.getElementById('bkmsg').textContent));
  const f = await x.p.evaluate(() => window._saved);
  assert.match(f.name, /^Сутрешна тренировка \d{4}-\d\d-\d\d\.json$/);
  const give = (text) =>
    y.p.setInputFiles('#bkfile', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(text) });
  await give('{"a":1}');
  await y.p.waitForFunction(() => /не е копие/.test(document.getElementById('bkmsg').textContent));
  for (let i = 0; i < 2; i++) {
    await give(f.text);
    await y.p.waitForSelector('#askyes', { state: 'visible' });
    await y.p.click('#askyes');
    assert.equal((await state(y.p)).log, 1);
  }
  assert.match(await y.p.textContent('#bkmsg'), /вече бяха тук/);
  if (process.env.OUT) await y.p.screenshot({ path: process.env.OUT + '/copy.png', fullPage: true });
}

(async () => {
  const b = await chromium.launch(),
    all = [];
  for (const f of [run, messages, picture, sync, copy]) {
    await f(b, all);
    console.log(f.name, 'добре');
    await Promise.all(all.map((x) => x.c.close().catch(() => {})));
  }
  console.log(
    'грешки',
    all.flatMap((x) => x.errs),
  );
  await b.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});

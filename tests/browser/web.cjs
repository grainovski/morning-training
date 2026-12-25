// Уеб версията: защитата пуска своя код, новата версия идва от сървъра въпреки кеша и се предлага с бутон
const chromium = require('./chrome.cjs'),
  assert = require('assert'),
  fs = require('fs'),
  http = require('http'),
  R = require('path').resolve(__dirname, '../../docs');
let v = 1;
const TYPE = { html: 'text/html', js: 'text/javascript', png: 'image/png', webmanifest: 'application/manifest+json' };
const srv = http.createServer((q, r) => {
  const f = q.url.split('?')[0].slice(1) || 'index.html';
  let d;
  try {
    d = fs.readFileSync(R + '/' + f);
  } catch {
    r.writeHead(404);
    return r.end();
  }
  if (f === 'sw.js') d = d.toString().replace(/mt-[0-9a-f]+/, (m) => m + v);
  if (f === 'index.html') d = d.toString().replace(/<title>/, `<title>v${v} `);
  r.writeHead(200, { 'content-type': TYPE[f.split('.').pop()], 'cache-control': 'max-age=600' }); // като GitHub Pages
  r.end(d);
});
srv
  .listen(0, '127.0.0.1', async () => {
    const b = await chromium.launch(),
      c = await b.newContext({ viewport: { width: 390, height: 844 } }),
      errs = [];
    await c.route(/^https:/, (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
    const p = await c.newPage(),
      url = `http://localhost:${srv.address().port}/`;
    p.on('pageerror', (e) => errs.push(e.message));
    p.on('console', (m) => /Content Security Policy/.test(m.text()) && errs.push(m.text()));
    const ready = () => p.waitForFunction(() => !document.getElementById('make').disabled, null, { timeout: 90000 });
    await p.goto(url);
    await ready();
    await p.waitForFunction(() => navigator.serviceWorker.controller);
    await p.waitForTimeout(500);
    assert(await p.isHidden('#newver'), 'първото отваряне не е обновяване');
    v = 2;
    await p.reload(); // още старата страница, новата се тегли отзад
    await ready();
    await p.waitForFunction(() => !document.getElementById('newver').hidden);
    if (process.env.OUT) await p.screenshot({ path: process.env.OUT + '/newver.png' });
    await p.evaluate(() => document.getElementById('newget').click());
    await p.waitForFunction(() => /^v2 /.test(document.title));
    await ready();
    assert(await p.isHidden('#newver'));
    assert.equal((await p.evaluate(() => caches.keys())).length, 1);
    // чужд код и чужд адрес се спират
    errs.length = 0;
    const blocked = await p.evaluate(async () => {
      const s = document.createElement('script');
      s.textContent = 'window.bad = 1';
      document.body.append(s);
      return [
        window.bad ?? 0,
        await fetch('https://example.com/').then(
          () => 1,
          () => 0,
        ),
      ];
    });
    assert.deepEqual(blocked, [0, 0]);
    // без интернет
    srv.closeAllConnections();
    await c.setOffline(true);
    const extra = errs.filter((e) => !/Content Security Policy/.test(e));
    await p.reload();
    await ready();
    console.log('грешки', extra);
    await b.close();
    srv.close();
  })
  .on('error', (e) => {
    throw e;
  });
process.on('unhandledRejection', (e) => {
  console.error(e);
  process.exit(1);
});

const ROOT = require('path').resolve(__dirname, '../..'),
  PAGE = require('url').pathToFileURL(ROOT + '/dist/index.html').href,
  OUT = process.env.OUT || require('fs').mkdtempSync(require('path').join(require('os').tmpdir(), 'mt-'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const c = await b.newContext({ viewport: { width: 390, height: 700 }, isMobile: true, hasTouch: true });
  const p = await c.newPage();
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => m.type() == 'error' && errs.push(m.text().slice(0, 200)));
  p.on('request', (r) => {
    if (/^https?:/.test(r.url())) errs.push('NET ' + r.url());
  });
  await p.goto(PAGE);
  await p.waitForFunction(() => !document.getElementById('make').disabled);
  const r = await p.evaluate(async () => {
    const o = [];
    const q = (i) => document.getElementById(i);
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let k = 0; k < 8; k++) {
      q('nokit').click();
      ['chair', 'db', 'bench'].forEach((n, i) => {
        if ((k >> i) & 1) document.querySelector(`[data-kit=${n}]`).click();
      });
      document.querySelector('[data-kind=power]').click();
      q('make').click();
      o.push(
        [
          MT.st.kit.join('+') || 'без',
          q('plansum').textContent.split(' ·')[0],
          MT.st.main.map((i) => MT.INFO[i].n).join(', '),
        ].join(' | '),
      );
      if (k === 7) {
        q('start').click();
        let s = 0,
          sides = 0;
        const seen = new Set();
        while (MT.st.playing && s < 3000) {
          MT.step(1);
          s++;
          seen.add(MT.st.shown);
          if (MT.st.side) sides++;
        }
        o.push(
          'секунди до край: ' +
            s +
            ' упражнения: ' +
            seen.size +
            ' втора страна сек: ' +
            sides +
            ' екран: ' +
            document.body.dataset.screen,
        );
        o.push(q('donesum').textContent, q('week').textContent);
      }
    }
    o.push('предложение: ' + MT.st.kind + ' ' + q('kindnote').textContent);
    q('home2').click();
    document.querySelector('[data-kind=tai]').click();
    q('make').click();
    o.push(q('plansum').textContent);
    q('start').click();
    {
      let s = 0;
      while (MT.st.playing) {
        MT.step(1);
        s++;
      }
      o.push('тай чи сек ' + s + ' ' + q('donesum').textContent);
    }
    q('home2').click();
    q('make').click();
    q('start').click();
    q('back').click();
    o.push('диалог: ' + !q('quit').hidden + ' пауза: ' + MT.st.paused);
    q('quitno').click();
    o.push('продължава: ' + !MT.st.paused);
    o.push('назад: ' + androidBack() + ' ' + !q('quit').hidden);
    q('quityes').click();
    o.push(document.body.dataset.screen);
    const t0 = performance.now();
    q('start').click();
    const a = MT.st.t;
    await wait(3000);
    o.push('таймер за 3 с: ' + MT.st.t.toFixed(1));
    return o;
  });
  console.log(r.join('\n'));
  console.log('грешки', errs);
  await b.close();
})().catch((e) => {
  console.log(e.message);
  process.exit(1);
});

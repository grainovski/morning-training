const ROOT = require('path').resolve(__dirname, '../..'),
  PAGE = require('url').pathToFileURL(ROOT + '/dist/index.html').href,
  OUT = process.env.OUT || require('fs').mkdtempSync(require('path').join(require('os').tmpdir(), 'mt-'));
const chromium = require('./chrome.cjs');
(async () => {
  const b = await chromium.launch();
  let wrong = 0;
  const sizes = [
      [360, 640],
      [390, 844],
      [320, 568],
      [412, 915],
      [740, 360],
      [1366, 768],
      [1920, 1080],
    ],
    one = async ([w, h]) => {
      const p = await b.newPage({ viewport: { width: w, height: h } });
      await p.addInitScript(require('./seed.cjs'), 'full');
      await p.goto(PAGE);
      await p.waitForFunction(() => !document.getElementById('make').disabled);
      const r = await p.evaluate(() => {
        const q = (i) => document.getElementById(i),
          bad = [];
        let mn = 1e9;
        q('make').click();
        q('start').click();
        for (const id of Object.keys(MT.INFO)) {
          MT.st.tl[1] = { id, part: 'Кръг 1 от 2', prep: 5, work: 40 };
          if (MT.EX[id]?.guide) Object.assign(MT.st.tl[1], MT.lead(id, 60, true), { part: 'Тай Чи' });
          MT.st.i = 0;
          q('fwd').click();
          MT.step(5.1);
          MT.step(3);
          const inf = document.querySelector('.info');
          for (const e of document.querySelectorAll('#player button,#name,#steps,#beat,#beat>*,#warn,.clock,.meta')) {
            if (e.closest('#quit') || e.hidden) continue;
            const r = e.getBoundingClientRect();
            if (r.right > innerWidth + 1 || r.left < 0 || r.bottom > innerHeight + 1)
              bad.push(id + ':' + (e.id || e.className));
          }
          // големият надпис не бива да е по-висок от мястото си и да закрива друго
          if (document.querySelector('#beat').scrollHeight > document.querySelector('.how').clientHeight + 1)
            bad.push(id + ':beat');
          mn = Math.min(mn, document.querySelector('.view').clientHeight);
        }
        MT.st.i = 0;
        q('back').click();
        q('quityes').click();
        const ov = [];
        q('home2').click();
        for (const k of ['tai', 'power']) {
          document.querySelector(`[data-kind=${k}]`).click();
          if (document.documentElement.scrollWidth > innerWidth) ov.push('home ' + k);
        }
        q('make').click();
        if (document.documentElement.scrollWidth > innerWidth) ov.push('plan');
        q('edit').click();
        q('weekcard').click();
        document.querySelector('[data-walk="60"]').click();
        for (const e of document.querySelectorAll('#log *'))
          if (e.getBoundingClientRect().right > innerWidth + 1) ov.push(e.id || e.className || e.tagName);
        for (const t of ['home', 'vitals']) {
          document.querySelector(`[data-go=${t}]`).click();
          for (const e of document.querySelectorAll(`#${t} *,#nav *`))
            if (e.getBoundingClientRect().right > innerWidth + 1)
              ov.push(t + ':' + (e.id || e.className.baseVal || e.className || e.tagName));
        }
        document.querySelector('[data-go=prog]').click();
        for (const e of document.querySelectorAll('#prog *'))
          if (e.getBoundingClientRect().right > innerWidth + 1) ov.push(e.id || e.className || e.tagName);
        bad.push(...ov);
        return { minView: mn, bad: bad.slice(0, 8), n: bad.length };
      });
      console.log(w, h, JSON.stringify(r));
      wrong += r.n;
      await p.close();
    };
  await Promise.all(
    [0, 1, 2].map(async () => {
      while (sizes.length) await one(sizes.shift());
    }),
  );
  await b.close();
  process.exitCode = wrong ? 1 : 0;
})().catch((e) => {
  console.error(e);
  process.exit(1);
});

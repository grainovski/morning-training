const ROOT = require('path').resolve(__dirname, '../..'),
  PAGE = require('url').pathToFileURL(ROOT + '/dist/index.html').href,
  OUT = process.env.OUT || require('fs').mkdtempSync(require('path').join(require('os').tmpdir(), 'mt-'));
const { chromium } = require('playwright'),
  seed = require('./seed.cjs');
(async () => {
  const b = await chromium.launch();
  await Promise.all(
    [
      [320, 568],
      [390, 844],
      [1366, 768],
    ].map(async ([w, h]) => {
      const p = await b.newPage({ viewport: { width: w, height: h } });
      p.on('pageerror', (e) => console.log(e.message));
      await p.addInitScript(seed, 'full');
      await p.goto(PAGE);
      await p.waitForFunction(() => !document.getElementById('make').disabled);
      const over = async (n) => {
        const o = await p.evaluate(() =>
          [...document.querySelectorAll('main:not([hidden]) *')]
            .filter((e) => e.getBoundingClientRect().right > innerWidth + 1)
            .map((e) => e.id || e.className || e.tagName),
        );
        if (o.length) console.log(w, n, o.slice(0, 5));
      };
      const sh = async (n) => {
        await over(n);
        await p.screenshot({ path: `${OUT}/r_${n}_${w}.png` });
      };
      await p.evaluate(() => {
        document.querySelector('[data-kind=power]').click();
        document.getElementById('startnow').click();
        while (MT.st.playing) MT.step(1);
      });
      await p.click('#repgo');
      await p.locator('#repblock').scrollIntoViewIfNeeded();
      await sh('done');
      await p.click('#tolog');
      await p.locator('#hist .ent').first().scrollIntoViewIfNeeded();
      await sh('log');
      await p.click('[data-go=prog]');
      await p.locator('#repcard').scrollIntoViewIfNeeded();
      await sh('prog');
      await p.evaluate(() => {
        const N = Date,
          sh = 7 * 864e5;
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
      await sh('home');
    }),
  );
  await b.close();
})();

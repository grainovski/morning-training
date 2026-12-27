const ROOT = require('path').resolve(__dirname, '../..'),
  PAGE = require('url').pathToFileURL(ROOT + '/dist/index.html').href,
  OUT = process.env.OUT || require('fs').mkdtempSync(require('path').join(require('os').tmpdir(), 'mt-'));
const chromium = require('./chrome.cjs'),
  seed = require('./seed.cjs');
(async () => {
  const b = await chromium.launch(),
    errs = [];
  // по две страници наведнъж: шест 3D сцени със софтуерно рисуване понякога не се зареждат за 30 секунди
  const jobs = [
      ['full', 390, 844],
      ['full', 1366, 768],
      ['some', 390, 844],
      ['old', 390, 844],
      ['none', 1366, 768],
      ['full', 320, 568],
    ],
    one = async ([m, w, h]) => {
      const p = await b.newPage({ viewport: { width: w, height: h } });
      p.on('pageerror', (e) => errs.push(e.message));
      await p.addInitScript(seed, m);
      await p.goto(PAGE);
      await p.waitForFunction(() => !document.getElementById('make').disabled);
      await p.screenshot({ path: `${OUT}/d_${m}_${w}.png`, fullPage: w < 700 });
      if (m === 'full' && w !== 320) {
        await p.click('[data-go=vitals]');
        await p.screenshot({ path: `${OUT}/dv_${w}.png` });
        await p.click('[data-go=prog]');
        await p.screenshot({ path: `${OUT}/dp_${w}.png` });
        await p.click('[data-go=home]');
        await p.click('#startnow');
        console.log('едно докосване:', await p.evaluate(() => document.body.dataset.screen + ' ' + MT.st.playing));
      }
      await p.close();
    };
  await Promise.all(
    [0, 1].map(async () => {
      while (jobs.length) await one(jobs.shift());
    }),
  );
  console.log(errs);
  await b.close();
})();

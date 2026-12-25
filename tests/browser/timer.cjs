const ROOT = require('path').resolve(__dirname, '../..'),
  PAGE = require('url').pathToFileURL(ROOT + '/dist/index.html').href,
  OUT = process.env.OUT || require('fs').mkdtempSync(require('path').join(require('os').tmpdir(), 'mt-'));
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(),
    p = await b.newPage({ viewport: { width: 390, height: 700 } });
  await p.goto(PAGE);
  await p.waitForFunction(() => !document.getElementById('make').disabled);
  console.log(
    await p.evaluate(async () => {
      document.getElementById('make').click();
      document.getElementById('start').click();
      await new Promise((r) => setTimeout(r, 1500));
      const a = MT.st.t,
        t = performance.now();
      await new Promise((r) => setTimeout(r, 3000));
      return (
        'брояч ' +
        (MT.st.t - a).toFixed(2) +
        ' с, часовник ' +
        ((performance.now() - t) / 1000).toFixed(2) +
        ' с, фаза ' +
        MT.st.phase
      );
    }),
  );
  await b.close();
})();

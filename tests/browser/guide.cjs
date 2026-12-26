// Водените движения на екрана за телефон: гласът, надписът и фигурата се сменят в един и същи момент.
const ROOT = require('path').resolve(__dirname, '../..'),
  PAGE = require('url').pathToFileURL(ROOT + '/dist/index.html').href,
  OUT = process.env.OUT || require('fs').mkdtempSync(require('path').join(require('os').tmpdir(), 'mt-'));
const assert = require('assert/strict');
const chromium = require('./chrome.cjs');
(async () => {
  const b = await chromium.launch(),
    p = await b.newPage({ viewport: { width: 390, height: 800 } }),
    errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => {
    window.said = [];
    window.AndroidVoice = { ready: () => true, speak: (t) => said.push([t, window.MT?.st.t]), stop() {} };
  });
  await p.goto(PAGE);
  await p.waitForFunction(() => !document.getElementById('make').disabled);
  const open = (id, learn = true, round = 1) =>
    p.evaluate(
      ([id, learn, round]) => {
        const st = MT.st;
        if (document.getElementById('player').hidden) {
          document.getElementById('make').click();
          document.getElementById('start').click();
        }
        st.paused = false;
        st.tl[1] = { id, part: 'Тай Чи', prep: 5, round, ...MT.lead(id, 60, learn) };
        st.i = 0;
        document.getElementById('fwd').click();
        said.length = 0;
        MT.step(5.01);
      },
      [id, learn, round],
    );
  const text = () =>
    p.evaluate(() => ['phase', 'cue', 'then'].map((i) => document.getElementById(i).textContent).join(' | '));
  // всеки такт: казаното е това, което пише, и е казано в началото на такта
  for (const id of ['tcMane', 'tcRooster', 'tcClouds', 'qgBow']) {
    await open(id);
    const r = await p.evaluate(() => {
      const beats = MT.st.tl[1].script.beats,
        out = [];
      while (MT.st.i === 1 && MT.st.phase === 'work') {
        const k = Math.floor(MT.st.t / 4);
        if (document.getElementById('cue').textContent !== beats[k].say) out.push(`${k}: ${beats[k].say}`);
        MT.step(0.05);
      }
      return { out, said: said.slice(0, beats.length), beats: beats.map((x) => x.say) };
    });
    assert.deepEqual(r.out, [], id);
    assert.deepEqual(
      r.said.map((x) => x[0]),
      r.beats,
      id,
    );
    r.said.forEach(([, t], i) => assert(t - i * 4 < 0.1 && t - i * 4 >= 0, `${id}: казано в ${t}`));
  }
  // гледана отзад, фигурата стъпва на другата страна и думите се сменят
  await open('tcMane');
  assert.match(await text(), /надясно/);
  await p.click('#view');
  await p.click('#view');
  await p.waitForTimeout(200);
  assert.match(await text(), /наляво/);
  // снимки
  for (const [id, t, learn] of [
    ['tcMane', 6.5, true],
    ['tcMane', 39.5, true],
    ['tcRooster', 7.3, false],
    ['qgHeaven', 3.5, false],
  ]) {
    await open(id, learn);
    await p.evaluate((t) => {
      MT.step(t);
      MT.st.paused = true;
    }, t);
    await p.waitForTimeout(1300);
    await p.screenshot({ path: `${OUT}/guide-${id}-${t}.png` });
    console.log(await text());
  }
  await b.close();
  console.log('грешки', errs, OUT);
  process.exitCode = errs.length ? 1 : 0;
})().catch((e) => {
  console.error(e);
  process.exit(1);
});

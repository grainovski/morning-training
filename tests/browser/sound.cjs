// Звук: свири всяко парче без колонки и мери сила, изкривяване и ритъм; после минава през тренировка с имитиран български глас и без глас
const ROOT = require('path').resolve(__dirname, '../..'),
  PAGE = require('url').pathToFileURL(ROOT + '/dist/index.html').href,
  OUT = process.env.OUT || require('fs').mkdtempSync(require('path').join(require('os').tmpdir(), 'mt-')),
  fs = require('fs');
const chromium = require('./chrome.cjs'),
  assert = require('assert'),
  { buildSync } = require('esbuild');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=user-gesture-required'] });
  const errs = [];
  const lib = buildSync({
    stdin: {
      contents:
        "export * from './src/music.js';export {EX} from './src/exercises.js';export {INFO} from './src/info.js';export {cycle} from './src/poses.js'",
      resolveDir: ROOT,
    },
    bundle: true,
    write: false,
    format: 'iife',
    globalName: 'L',
  }).outputFiles[0].text;
  const measure = async () => {
    const p = await b.newPage();
    p.on('pageerror', (e) => errs.push(e.message));
    await p.addScriptTag({ content: lib });
    for (const id of ['march', 'armOpen', 'squat', 'row', 'plank', 'tcClouds', 'breathe']) {
      const r = await p.evaluate(async (id) => {
        const sr = 44100,
          T = 24,
          c = new OfflineAudioContext(2, sr * T, sr),
          m = L.player(c),
          f = L.INFO[id],
          pc = L.compose({ id, g: f.g, cycle: L.cycle(L.EX[f.use ?? id].keys) / (f.slow ?? 1), day: '2026-12-24' });
        m.play(pc, { run: false });
        m.fill(T);
        const t0 = performance.now(),
          buf = await c.startRendering(),
          ms = performance.now() - t0,
          d = buf.getChannelData(0);
        let pk = 0,
          sq = 0,
          bad = 0;
        for (const x of d) {
          pk = Math.max(pk, Math.abs(x));
          sq += x * x;
          if (!isFinite(x)) bad++;
        }
        let quiet = 0;
        for (let i = 1; i < T - 1; i += 0.5) {
          let s = 0;
          for (let j = 0; j < sr / 2; j++) s += d[((i * sr) | 0) + j] ** 2;
          if (Math.sqrt(s / (sr / 2)) < 0.003) quiet++;
        }
        const pcm = new Int16Array(d.length);
        for (let i = 0; i < d.length; i++) pcm[i] = Math.max(-1, Math.min(1, d[i])) * 32767;
        let s = '';
        const u = new Uint8Array(pcm.buffer);
        for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
        return {
          id,
          style: pc.style,
          bpm: +pc.bpm.toFixed(1),
          peak: +pk.toFixed(3),
          rmsDb: +(20 * Math.log10(Math.sqrt(sq / d.length))).toFixed(1),
          quiet,
          bad,
          ms: Math.round(ms),
          pcm: btoa(s),
        };
      }, id);
      fs.writeFileSync(`${OUT}/${id}.pcm`, Buffer.from(r.pcm, 'base64'));
      delete r.pcm;
      console.log(JSON.stringify(r));
      assert(r.peak < 0.98 && r.peak > 0.03 && !r.bad && !r.quiet);
    }
  };
  const run = async (voice) => {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } });
    p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript((v) => {
      window.__said = [];
      const vs = v ? [{ lang: 'bg-BG', name: 't' }] : [{ lang: 'en-US', name: 'e' }];
      Object.defineProperty(window, 'speechSynthesis', {
        value: { getVoices: () => vs, speak: (u) => __said.push(u.text), cancel() {} },
      });
      window.SpeechSynthesisUtterance = function (t) {
        this.text = t;
      };
      window.__osc = 0;
      const o = AudioContext.prototype.createOscillator;
      AudioContext.prototype.createOscillator = function () {
        window.__osc++;
        return o.call(this);
      };
    }, voice);
    await p.goto(PAGE);
    await p.waitForFunction(() => !document.getElementById('make').disabled);
    await p.evaluate(() => document.querySelector('[data-kind=power]').click());
    await p.click('#startnow');
    const s = () =>
      p.evaluate(() => ({
        on: !!MT.audio().band?.on,
        state: MT.audio().ac?.state,
        osc: __osc,
        cap: document.getElementById('cheer').hidden ? '' : document.getElementById('cheer').textContent,
        said: __said.length,
      }));
    await p.waitForTimeout(700);
    let a = await s();
    assert(a.on && a.state === 'running' && a.osc > 0);
    await p.evaluate(() => {
      MT.step(8.1);
      for (let i = 0; i < 30; i++) MT.step(0.5);
    });
    a = await s();
    assert(a.cap, 'няма надпис');
    await p.screenshot({ path: `${OUT}/s_cap_${voice}.png` });
    const cap = a.cap,
      said = await p.evaluate(() => __said);
    if (voice) console.log(said);
    else assert(!said.length);
    await p.click('#play');
    await p.waitForTimeout(150);
    assert(!(await s()).on);
    await p.click('#play');
    assert((await s()).on);
    await p.click('#sound');
    await p.screenshot({ path: `${OUT}/s_dlg_${voice}.png` });
    assert.equal(await p.isVisible('#novoice'), !voice);
    await p.click('#music');
    assert(!(await s()).on);
    await p.click('#music');
    assert((await s()).on);
    await p.click('[data-vol="1"]');
    await p.click('#music');
    await p.click('#cheers');
    await p.click('#soundok');
    const n = (await s()).osc;
    const all = await p.evaluate(() => {
      __said.length = 0;
      const caps = new Set();
      while (MT.st.playing) {
        MT.step(0.5);
        const c = document.getElementById('cheer');
        if (!c.hidden) caps.add(c.textContent);
      }
      return { caps: [...caps], said: [...__said] };
    });
    assert(!all.caps.length);
    if (voice) {
      assert(all.said.length > 30);
      assert(!all.said.some((x) => /зад гърба|последното/.test(x)));
    }
    await p.reload();
    await p.waitForFunction(() => !document.getElementById('make').disabled);
    assert.deepEqual(await p.evaluate(() => [MT.st.voice, MT.st.cheer, MT.st.music, MT.st.vol]), [
      true,
      false,
      false,
      1,
    ]);
    await p.evaluate(() => {
      MT.st.cheer = true;
    });
    await p.click('#startnow');
    const c2 = await p.evaluate(() => {
      const caps = [];
      let l = '';
      while (MT.st.playing) {
        MT.step(0.5);
        const c = document.getElementById('cheer');
        const t = c.hidden ? '' : c.textContent;
        if (t && t !== l) caps.push(t);
        l = t;
      }
      return caps;
    });
    console.log(voice ? 'с глас' : 'без глас', c2.length, 'реплики,', new Set(c2).size, 'различни');
    assert(c2.length > 25);
    await p.close();
  };
  const fit = async () => {
    for (const [w, h] of [
      [320, 568],
      [740, 360],
      [1366, 768],
    ]) {
      const p = await b.newPage({ viewport: { width: w, height: h } });
      await p.addInitScript(() => {
        Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => [], speak() {}, cancel() {} } });
      });
      await p.goto(PAGE);
      await p.waitForFunction(() => !document.getElementById('make').disabled);
      await p.click('#startnow');
      await p.evaluate(() => {
        MT.step(8.1);
        for (let i = 0; i < 30; i++) MT.step(0.5);
      });
      await p.screenshot({ path: `${OUT}/s_play_${w}.png` });
      await p.click('#sound');
      await p.screenshot({ path: `${OUT}/s_dlg_${w}.png` });
      const bad = await p.evaluate(() =>
        [...document.querySelectorAll('#sounds button')]
          .filter((e) => {
            const r = e.getBoundingClientRect();
            return (
              r.right > innerWidth || r.left < 0 || r.bottom > innerHeight || r.top < 0 || e.scrollWidth > e.clientWidth
            );
          })
          .map((e) => e.id || e.textContent),
      );
      console.log(w, h, bad);
      await p.close(); // отворената страница продължава да рисува и бави следващите
    }
  };
  for (const part of [measure, () => run(true), () => run(false), fit]) await part();
  await b.close();
  console.log('грешки', errs);
})().catch((e) => {
  console.error('ПАДНА', e.message);
  process.exit(1);
});

// Музиката: измисля се и се свири на място от приложението, без записи и без чужди мелодии. Темпото следва движението.
/** Видовете музика. bpm е желаното темпо, bars е колко такта трае един акорд. */
export const STYLES = {
  march: {
    name: 'Походка',
    bpm: 110,
    bars: 1,
    prog: [
      [0, 5, 3, 4],
      [0, 3, 0, 4],
      [0, 4, 5, 3],
    ],
  },
  light: {
    name: 'Лека',
    bpm: 94,
    bars: 1,
    prog: [
      [0, 5, 1, 4],
      [0, 2, 3, 4],
      [3, 0, 3, 4],
    ],
  },
  drive: {
    name: 'Ритмична',
    bpm: 118,
    bars: 1,
    prog: [
      [5, 3, 0, 4],
      [0, 4, 5, 3],
      [5, 0, 3, 4],
    ],
  },
  groove: {
    name: 'Плавен ритъм',
    bpm: 104,
    bars: 1,
    prog: [
      [1, 4, 0, 5],
      [0, 5, 3, 4],
      [5, 1, 3, 4],
    ],
  },
  steady: {
    name: 'Равномерна',
    bpm: 86,
    bars: 1,
    prog: [
      [5, 3, 0, 4],
      [5, 1, 3, 4],
      [0, 2, 5, 3],
    ],
  },
  tai: {
    name: 'Тай Чи',
    bpm: 60,
    bars: 2,
    prog: [
      [0, 5, 0, 1],
      [5, 0, 1, 5],
      [0, 1, 5, 0],
    ],
  },
  calm: {
    name: 'Спокойна',
    bpm: 54,
    bars: 2,
    prog: [
      [0, 3, 0, 4],
      [3, 0, 1, 4],
      [0, 5, 3, 0],
    ],
  },
};
const GROUP = {
  warm: 'light',
  legs: 'drive',
  calf: 'drive',
  hinge: 'steady',
  push: 'groove',
  pull: 'groove',
  arms: 'groove',
  core: 'steady',
  cool: 'calm',
  qi: 'tai',
  shift: 'tai',
  step: 'tai',
};
const OWN = { march: 'march', dbMarch: 'march', birdDog: 'steady', bridge: 'steady' }; // бавните упражнения от лег са с по-спокоен ритъм
export const styleOf = (id, g) => OWN[id] ?? GROUP[g] ?? 'light';

const hash = (s) => {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
};
const random = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Парчето за едно упражнение. cycle: секунди за едно повторение; в него влизат цял брой удари, затова музиката и движението вървят заедно. */
export function compose({ id, g, cycle, round = 1, day = '' }) {
  const style = styleOf(id, g),
    s = STYLES[style],
    beats = Math.max(1, Math.round((cycle * s.bpm) / 60)),
    rnd = random(hash(`${id}|${round}|${day}`)),
    pick = (a) => a[Math.floor(rnd() * a.length)];
  const quick = !['tai', 'calm'].includes(style),
    spots = quick ? [0, 2, 3, 4, 6, 8, 10, 11, 12, 14] : [0, 4, 8, 12],
    want = quick ? 5 : 2;
  const motif = () => {
    const at = new Set([pick([0, 0, 2])]);
    while (at.size < want) at.add(pick(spots));
    let d = Math.floor(rnd() * 3);
    return [...at]
      .sort((a, b) => a - b)
      .map((i) => {
        d = Math.max(-1, Math.min(5, d + pick([-1, -1, 0, 1, 1, 2])));
        return [i, d];
      });
  };
  const a = motif(),
    b = motif();
  return {
    style,
    bpm: (60 * beats) / cycle,
    beats,
    key: 55 + pick([0, 2, 3, 5, 7]),
    prog: pick(s.prog),
    bars: s.bars,
    lines: [a, b, a, motif()],
  };
}
const MAJOR = [0, 2, 4, 5, 7, 9, 11],
  PENTA = [0, 2, 4, 7, 9],
  deg = (n) => MAJOR[((n % 7) + 7) % 7] + 12 * Math.floor(n / 7),
  pen = (n) => PENTA[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5);
/** Нотите в една шестнайсетина k от началото: { i: инструмент, m: височина, d: шестнайсетини, v: сила }. full = false: без ударни, за почивката. */
export function notesAt(p, k, full = true) {
  const i = k % 16,
    bar = Math.floor(k / 16),
    span = p.bars,
    root = p.prog[Math.floor(bar / span) % 4],
    out = [],
    add = (ins, m, d, v) => out.push({ i: ins, m, d, v }),
    low = p.key - 12,
    chord = [0, 2, 4].map((x) => {
      let m = p.key + deg(root + x);
      while (m > p.key + 9) m -= 12;
      return m;
    });
  const bass = low + (deg(root) > 6 ? deg(root) - 12 : deg(root)),
    beat = i % 4 === 0,
    S = p.style;
  if (i === 0 && bar % span === 0)
    for (const m of chord) add('pad', m, 16 * span, S === 'calm' || S === 'tai' ? 0.16 : 0.085);
  const line = p.lines[bar % 4],
    fit = (d) => p.key + 12 + pen(d);
  if (S === 'tai') {
    for (const [at, d] of line) if (at === i && bar % 4 !== 3) add('string', fit(d), 12, 0.24);
    if (i === 0 && bar % 2 === 0) add('low', bass, 28, 0.2);
    if (i === 8 && bar % 4 === 3) add('bell', p.key + 24 + pen(0), 24, 0.07);
    return out;
  }
  if (S === 'calm') {
    for (const [at, d] of line) if (at === i && bar % 2 === 0) add('keys', fit(d), 14, 0.15);
    if (i === 0 && bar % 2 === 0) add('low', bass, 30, 0.17);
    if (i % 4 === 2 && bar % 2) add('keys', chord[(i >> 2) % 3] + 12, 8, 0.06);
    return out;
  }
  for (const [at, d] of line)
    if (at === i && (full || bar % 2 === 0))
      add(S === 'steady' ? 'keys' : 'pluck', fit(d), 3, S === 'steady' ? 0.15 : 0.17);
  if (S === 'drive' || S === 'march') {
    if (i % 2 === 0) add('pluck', chord[(i / 2) % 3] + 12, 2, 0.055);
  } else if (S === 'light' || S === 'groove') {
    if (i === 4 || i === 12) for (const m of chord) add('pluck', m + 12, 2, 0.05);
  }
  if (!full) {
    if (i === 0) add('bass', bass, 12, 0.16);
    return out;
  }
  if (S === 'drive') {
    if (i % 4 === 2 || i === 0) add('bass', bass, 2, 0.26);
    if (beat) add('kick', 0, 1, 0.5);
    if (i === 4 || i === 12) add('clap', 0, 1, 0.16);
    if (i % 4 === 2) add('hat', 0, 1, 0.085);
    else if (i % 2) add('hat', 0, 1, 0.02);
  }
  if (S === 'march') {
    if (i % 8 === 0) add('bass', bass, 3, 0.25);
    if (i % 8 === 4) add('bass', bass + 7, 3, 0.2);
    if (i % 8 === 0) add('kick', 0, 1, 0.42);
    if (i % 8 === 4) add('clap', 0, 1, 0.11);
    if (i % 2 === 0) add('shaker', 0, 1, beat ? 0.05 : 0.03);
  }
  if (S === 'groove') {
    if ([0, 6, 10].includes(i)) add('bass', bass + (i === 10 ? 7 : 0), 3, 0.24);
    if (i === 0 || i === 8 || i === 10) add('kick', 0, 1, i === 10 ? 0.25 : 0.45);
    if (i === 4 || i === 12) add('clap', 0, 1, 0.13);
    if (i % 2 === 0) add('shaker', 0, 1, i % 4 === 2 ? 0.06 : 0.03);
  }
  if (S === 'light') {
    if (i === 0 || i === 8) add('bass', bass + (i ? 7 : 0), 5, 0.2);
    if (i === 0) add('kick', 0, 1, 0.3);
    if (i % 4 === 2) add('shaker', 0, 1, 0.045);
  }
  if (S === 'steady') {
    if (i === 0 || i === 8) {
      add('bass', bass, 6, 0.22);
      add('kick', 0, 1, i ? 0.25 : 0.36);
    }
    if (i === 4 || i === 12) add('tick', 0, 1, 0.07);
  }
  return out;
}

const hz = (m) => 440 * 2 ** ((m - 69) / 12);
/** Свирачът. play започва ново парче с плавен преход, stop го заглушава, duck снижава музиката, докато се говори. */
export function player(ctx, out = ctx.destination) {
  const main = ctx.createGain(),
    duckG = ctx.createGain(),
    comp = ctx.createDynamicsCompressor(),
    wet = ctx.createConvolver(),
    wetG = ctx.createGain();
  main.gain.value = 0.6;
  comp.threshold.value = -16;
  comp.ratio.value = 3;
  wetG.gain.value = 0.5;
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate),
    ir = ctx.createBuffer(2, Math.round(ctx.sampleRate * 1.8), ctx.sampleRate),
    rnd = random(7);
  {
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1;
  }
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    let y = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / d.length;
      y += (0.5 - 0.38 * t) * (rnd() * 2 - 1 - y);
      d[i] = y * (1 - t) ** 3;
    }
  }
  wet.buffer = ir;
  duckG.connect(main);
  wet.connect(wetG).connect(duckG);
  main.connect(comp).connect(out);
  let cur = null,
    timer = 0;
  const env = (g, t, v, att, end) => {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + att);
    g.gain.exponentialRampToValueAtTime(0.0001, end);
  };
  const tone = (bus, t, m, type, v, att, end, { cut, send = 0, det = 0, pan = 0 } = {}) => {
    const o = ctx.createOscillator(),
      g = ctx.createGain();
    let n = o;
    o.type = type;
    o.frequency.value = hz(m);
    o.detune.value = det;
    if (cut) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(cut[0], t);
      f.frequency.exponentialRampToValueAtTime(cut[1], end);
      n.connect(f);
      n = f;
    }
    n.connect(g);
    env(g, t, v, att, end);
    n = g;
    if (pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      n.connect(p);
      n = p;
    }
    n.connect(bus.dry);
    if (send) {
      const s = ctx.createGain();
      s.gain.value = send;
      n.connect(s).connect(bus.wet);
    }
    o.start(t);
    o.stop(end + 0.02);
    return o;
  };
  const hiss = (bus, t, v, len, type, freq, q = 0.8) => {
    const s = ctx.createBufferSource(),
      f = ctx.createBiquadFilter(),
      g = ctx.createGain();
    s.buffer = noise;
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    env(g, t, v, 0.002, t + len);
    s.connect(f).connect(g).connect(bus.dry);
    s.start(t, (t * 7.3) % 0.7, len + 0.05);
  };
  const VOICE = {
    pad: (b, t, m, d, v) => {
      for (const s of [-1, 1]) {
        const o = ctx.createOscillator(),
          f = ctx.createBiquadFilter(),
          g = ctx.createGain(),
          att = Math.min(1.1, d * 0.3);
        o.type = 'sawtooth';
        o.frequency.value = hz(m);
        o.detune.value = 6 * s;
        f.type = 'lowpass';
        f.frequency.value = 750;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(v * 0.5, t + att);
        g.gain.setValueAtTime(v * 0.5, t + d - 0.05);
        g.gain.linearRampToValueAtTime(0.0001, t + d + 0.9);
        o.connect(f).connect(g);
        g.connect(b.dry);
        g.connect(b.wet);
        o.start(t);
        o.stop(t + d + 0.95);
      }
    },
    pluck: (b, t, m, d, v) =>
      tone(b, t, m, 'triangle', v, 0.004, t + Math.max(0.3, d * 1.6), {
        cut: [3800, 700],
        send: 0.3,
        pan: ((m % 5) - 2) * 0.14,
      }),
    keys: (b, t, m, d, v) => {
      tone(b, t, m, 'sine', v, 0.008, t + Math.max(0.9, d * 1.3), { send: 0.5 });
      tone(b, t, m + 12, 'sine', v * 0.22, 0.004, t + 0.5, { send: 0.3 });
    },
    string: (b, t, m, d, v) => {
      const o = tone(b, t, m, 'triangle', v, 0.006, t + Math.max(1.6, d), { cut: [3200, 420], send: 0.7 });
      o.detune.setValueAtTime(-35, t);
      o.detune.linearRampToValueAtTime(0, t + 0.09);
      tone(b, t, m + 12, 'sine', v * 0.2, 0.004, t + 0.7, { send: 0.5 });
    },
    bell: (b, t, m, d, v) => {
      for (const [x, a] of [
        [0, 1],
        [12.1, 0.45],
        [19.2, 0.25],
      ])
        tone(b, t, m + x, 'sine', v * a, 0.004, t + 2.8, { send: 0.9 });
    },
    low: (b, t, m, d, v) => tone(b, t, m, 'triangle', v, 0.12, t + d, { cut: [500, 260], send: 0.2 }),
    bass: (b, t, m, d, v) => tone(b, t, m, 'triangle', v, 0.008, t + d + 0.06, { cut: [900, 260] }),
    kick: (b, t, m, d, v) => {
      const o = tone(b, t, 45, 'sine', v, 0.002, t + 0.2);
      o.frequency.setValueAtTime(130, t);
      o.frequency.exponentialRampToValueAtTime(48, t + 0.09);
    },
    clap: (b, t, m, d, v) => {
      hiss(b, t, v, 0.13, 'bandpass', 1700);
      hiss(b, t + 0.012, v * 0.6, 0.09, 'bandpass', 2300);
    },
    hat: (b, t, m, d, v) => hiss(b, t, v, 0.045, 'highpass', 7500),
    shaker: (b, t, m, d, v) => hiss(b, t, v, 0.07, 'bandpass', 5600),
    tick: (b, t, m, d, v) => tone(b, t, 84, 'sine', v, 0.001, t + 0.06, { send: 0.3 }),
  };
  const drop = (c, fade) => {
    if (!c) return;
    const t = ctx.currentTime;
    for (const g of [c.dry, c.send]) {
      g.gain.cancelScheduledValues(t);
      g.gain.setTargetAtTime(0, t, Math.max(0.01, fade / 4));
    }
    setTimeout(
      () => {
        c.dry.disconnect();
        c.wet.disconnect();
        c.send.disconnect();
      },
      fade * 1000 + 300,
    );
  };
  /** Подрежда нотите до момента until. */
  const fill = (until) => {
    for (;;) {
      const t = cur.t0 + cur.k * cur.s;
      if (t >= until) return;
      if (t >= ctx.currentTime - 0.02)
        for (const n of notesAt(cur.p, cur.k, cur.full))
          VOICE[n.i](cur.bus, Math.max(t, ctx.currentTime), n.m, n.d * cur.s, n.v);
      cur.k++;
    }
  };
  return {
    /** phase: колко секунди от повторението вече са минали; така и след пауза ударът пада на движението. */
    play(p, { full = true, phase = 0, fade = 0.25, run = true } = {}) {
      drop(cur, fade);
      const dry = ctx.createGain(),
        wetIn = ctx.createGain(),
        send = ctx.createGain(),
        t = ctx.currentTime,
        s = 15 / p.bpm;
      dry.connect(duckG);
      wetIn.connect(send).connect(wet);
      for (const g of [dry, send]) {
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(full ? 1 : 0.8, t + (full && !phase ? 0.02 : 0.4));
      }
      cur = {
        p,
        full,
        s,
        t0: t + 0.06 - phase,
        k: Math.max(0, Math.ceil(phase / s - 1e-6)),
        dry,
        wet: wetIn,
        send,
        bus: { dry, wet: wetIn },
      };
      clearInterval(timer);
      if (run) {
        fill(t + 0.5);
        timer = setInterval(() => cur && fill(ctx.currentTime + 0.5), 120);
      }
    },
    fill,
    stop(fade = 0.4) {
      clearInterval(timer);
      drop(cur, fade);
      cur = null;
    },
    get on() {
      return !!cur;
    },
    volume(v) {
      main.gain.setTargetAtTime(v, ctx.currentTime, 0.05);
    },
    duck(sec) {
      const t = ctx.currentTime,
        g = duckG.gain;
      g.cancelScheduledValues(t);
      g.setTargetAtTime(0.32, t, 0.07);
      g.setTargetAtTime(1, t + sec, 0.25);
    },
  };
}

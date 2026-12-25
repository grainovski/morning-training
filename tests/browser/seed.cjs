module.exports = (mode) => {
  if (localStorage.getItem('mt.log')) return;
  const D = 864e5,
    now = Date.now(),
    set = (k, v) => localStorage.setItem('mt.' + k, JSON.stringify(v)),
    d = (n) => {
      const x = new Date(now - n * D);
      return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
    },
    e = (n, kind, aer) => ({
      id: now - n * D - 36e5,
      kind,
      level: kind === 'power' ? 'mid' : kind,
      kit: [],
      sec: kind === 'walk' ? aer * 60 : 930,
      mm: kind === 'walk' ? aer * 4.5 : 62,
      str: kind === 'power',
      bal: kind !== 'walk',
      aer,
      full: true,
      feel: 0,
      u: now,
    });
  if (mode === 'none') return;
  if (mode === 'some') {
    set('kg', 81.4);
    set('cm', 180);
    set('kgAt', now - 12 * D);
    set('log', [e(1, 'tai', 13)]);
    return;
  }
  const off = mode === 'old' ? 40 : 0,
    log = [];
  for (let w = 0; w < 6; w++)
    for (const [n, k, a] of [
      [1, 'tai', 13],
      [2, 'walk', 30 + w * 6],
      [3, 'power', 2],
      [5, 'power', 2],
      [6, 'walk', 45],
    ])
      log.push(e(n + w * 7, k, a));
  set('log', log);
  set('kg', 81.4);
  set('cm', 180);
  set('kgAt', now - (1 + off) * D);
  set('kit', ['chair', 'db']);
  set('prog', {
    days: ['power', 'tai', 'power', 'tai', 'power', 'walk', 'rest'],
    time: '07:30',
    minutes: 15,
    walk: 20,
    u: 1,
  });
  const s = (i, a, b) => a + Math.round(((Math.sin(i * 2.3) + 1) / 2) * (b - a));
  set('health', {
    kg: Array.from({ length: 24 }, (_, i) => [
      now - (1 + off + (23 - i) * 3.6) * D,
      +(83.1 - i * 0.07 + Math.sin(i * 1.7) * 0.2).toFixed(1),
    ]),
    bp: Array.from({ length: 12 }, (_, i) => [
      now - (1 + off + (11 - i) * 3) * D,
      s(i, 124, 137),
      s(i + 4, 76, 86),
      64,
    ]),
    steps: Object.fromEntries(Array.from({ length: 20 }, (_, i) => [d(i + off), s(i, 4900, 9100)])),
    sleep: Array.from({ length: 20 }, (_, i) => [d(i + off), s(i, 372, 451), 70, 240, 80, 79]).reverse(),
    sleepAt: now - off * D,
    at: now - off * D,
  });
  set('air', {
    nights: Array.from({ length: 20 }, (_, i) => [d(i + 1 + off), s(i, 350, 430), 1.9, 5, 91])
      .filter((_, i) => i !== 4)
      .reverse(),
    at: now - off * D,
  });
};

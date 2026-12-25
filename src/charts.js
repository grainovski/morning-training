// Малки графики за началния екран. Приемат само числа и готови надписи, връщат SVG. Без цветове за „добро“ и „лошо“.
const X = 360,
  Y = 116,
  H = Y + 24,
  N = '#173b52',
  M = '#5f8ba1',
  r1 = (n) => Math.round(n * 10) / 10;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const wrap = (label, ends, right, body) =>
  `<svg viewBox="0 0 ${X} ${H}" role="img" aria-label="${esc(label)}">${body}<text x="0" y="${Y + 19}">${esc(ends[0])}</text><text x="${right}" y="${Y + 19}" text-anchor="end">${esc(ends[1])}</text></svg>`;
/** Стълбчета от нула; null е ден без данни. items: [[стойност, надпис при посочване]]; last: последното е по-тъмно. */
export function bars(items, ends, label, last = true) {
  const max = Math.max(1, ...items.map((i) => i[0] ?? 0)),
    w = X / items.length,
    b = Math.min(34, w * 0.62);
  return wrap(
    label,
    ends,
    X,
    items
      .map(([v, t], i) => {
        if (!v) return '';
        const h = Math.max(3, (v / max) * (Y - 4)),
          k = Math.min(4, h / 2, b / 2),
          x = i * w + (w - b) / 2;
        return `<path d="M${r1(x)} ${Y}v${r1(k - h)}q0 ${-k} ${k} ${-k}h${r1(b - 2 * k)}q${k} 0 ${k} ${k}v${r1(h - k)}z" fill="${last && i === items.length - 1 ? N : M}"><title>${esc(t)}</title></path>`;
      })
      .join('') + `<path d="M0 ${Y}h${X}" stroke="#b9ced9"/>`,
  );
}
/** Две кръгли деления, между които се чете скалата. */
export function ticks(lo, hi, steps) {
  for (const s of steps) {
    const a = Math.ceil(lo / s) * s,
      z = Math.floor(hi / s) * s;
    if (z > a) return [r1(a), r1(z)];
  }
  return [r1(lo), r1(hi)];
}
const grid = (t, y, unit) =>
  t
    .map(
      (g) =>
        `<path d="M0 ${r1(y(g))}H${X - 52}" stroke="#d6e6ee"/><text x="${X}" y="${r1(y(g)) + 5}" text-anchor="end">${esc(String(g).replace('.', ',') + unit)}</text>`,
    )
    .join('');
/** Линия във времето: [[момент, стойност, надпис]]. */
export function line(pts, ends, label, unit = '') {
  const v = pts.map((p) => p[1]),
    mid = (Math.min(...v) + Math.max(...v)) / 2,
    span = Math.max(2, (Math.max(...v) - Math.min(...v)) * 1.25),
    lo = mid - span / 2,
    hi = mid + span / 2,
    t0 = pts[0][0],
    dt = pts.at(-1)[0] - t0 || 1;
  const x = (t) => 7 + ((t - t0) / dt) * (X - 74),
    y = (n) => Y - 8 - ((n - lo) / (hi - lo)) * (Y - 16),
    q = pts.map((p) => [r1(x(p[0])), r1(y(p[1]))]),
    e = q.at(-1);
  return wrap(
    label,
    ends,
    X - 56,
    grid(ticks(lo, hi, [10, 5, 2, 1, 0.5]), y, unit) +
      `<path d="M${q.map((p) => p.join(' ')).join('L')}" fill="none" stroke="${N}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${e[0]}" cy="${e[1]}" r="5.5" fill="${N}" stroke="#f7fafb" stroke-width="2"/>` +
      pts
        .map(
          (p, i) =>
            `<circle cx="${q[i][0]}" cy="${q[i][1]}" r="11" fill="transparent"><title>${esc(p[2])}</title></circle>`,
        )
        .join(''),
  );
}
/** Обхват за всяко измерване: [[горно, долно, надпис]]. */
export function ranges(items, ends, label) {
  const lo = Math.min(...items.map((i) => i[1])) - 8,
    hi = Math.max(...items.map((i) => i[0])) + 8,
    y = (n) => Y - ((n - lo) / (hi - lo)) * Y,
    w = (X - 56) / items.length;
  return wrap(
    label,
    ends,
    X - 56,
    grid(ticks(lo, hi, [50, 25, 10]), y, '') +
      items
        .map(
          ([a, b, t], i) =>
            `<rect x="${r1(i * w + w / 2 - 5)}" y="${r1(y(a))}" width="10" height="${r1(Math.max(4, y(b) - y(a)))}" rx="5" fill="${i === items.length - 1 ? N : M}"><title>${esc(t)}</title></rect>`,
        )
        .join(''),
  );
}

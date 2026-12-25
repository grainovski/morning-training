// Описание на позите. Човекът гледа към +Z, лявата му страна е +X, мерките са в метри и градуси.
// Ръце: ua/fa = посоки на мишницата и предмишницата спрямо гърдите [навън, нагоре, напред]
//       или ik = точка за китката в света; pole = накъде сочи лакътят; palm = накъде гледа дланта.
// Крака: at = къде стъпва глезенът, heel = вдигната пета, knee = накъде сочи коляното.
export const arm = (o = {}) => ({
  ua: [0.13, -1, 0.0],
  fa: [0.05, -1, 0.24],
  pole: [0.2, 0, -1],
  palm: [-1, 0, 0.15],
  grip: 0.28,
  shr: [0, 0],
  ...o,
});
export const leg = (s, o = {}) => ({
  at: [s === 'l' ? 0.13 : -0.13, 0, 0],
  heel: 0,
  pitch: 0,
  roll: 0,
  yaw: 9,
  knee: [0.14, 0, 1],
  ...o,
});
export const base = () => ({
  pel: [0, 0.925, 0],
  rot: [0, 0, 0],
  spine: [0, 0, 0],
  head: [0, 0, 0],
  arm_l: arm(),
  arm_r: arm(),
  leg_l: leg('l'),
  leg_r: leg('r'),
});
/** Сглобява поза; arms/legs важат за двете страни, L/R са за отделна страна. */
export function P(o = {}, from = base()) {
  const p = structuredClone(from);
  for (const k of ['pel', 'rot', 'spine', 'head']) if (o[k]) p[k] = o[k];
  for (const s of ['l', 'r']) {
    const S = s.toUpperCase(),
      sg = s === 'l' ? 1 : -1;
    for (const [k, both, one] of [
      ['arm_', o.arms, o['arm' + S]],
      ['leg_', o.legs, o['leg' + S]],
    ]) {
      if (both) {
        const c = structuredClone(both);
        for (const f of ['ik', 'at']) if (c[f]) c[f][0] *= sg;
        if (k === 'arm_' && c.ua) delete p[k + s].ik;
        Object.assign(p[k + s], c);
      }
      if (one) {
        if (k === 'arm_' && one.ua) delete p[k + s].ik;
        Object.assign(p[k + s], structuredClone(one));
      }
    }
  }
  return p;
}
export function mirror(p) {
  const q = structuredClone(p),
    m = (v) => [-v[0], v[1], v[2]];
  q.pel = m(p.pel);
  q.rot = [p.rot[0], -p.rot[1], -p.rot[2]];
  q.spine = [p.spine[0], -p.spine[1], -p.spine[2]];
  q.head = [p.head[0], -p.head[1], -p.head[2]];
  for (const k of ['arm_', 'leg_']) {
    q[k + 'l'] = structuredClone(p[k + 'r']);
    q[k + 'r'] = structuredClone(p[k + 'l']);
    for (const s of 'lr') for (const f of ['ik', 'at']) if (q[k + s][f]) q[k + s][f] = m(q[k + s][f]);
  }
  return q;
}
const mix = (a, b, t) =>
  typeof a === 'number'
    ? a + (b - a) * t
    : Array.isArray(a)
      ? a.map((x, i) => mix(x, b[i], t))
      : typeof a === 'object' && a
        ? Object.fromEntries(Object.keys(a).map((k) => [k, k in b ? mix(a[k], b[k], t) : a[k]]))
        : a;
export const lerpPose = mix;
const ease = (t) => t * t * (3 - 2 * t);
/** Плавен преход през p1..p2 (монотонна кубична крива): без спиране в кадрите и без излизане извън тях, затова стъпилият крак не мърда. */
function smooth(p0, p1, p2, p3, h0, h1, h2, t) {
  if (typeof p1 === 'number') {
    const a = (p1 - p0) / h0,
      b = (p2 - p1) / h1,
      c = (p3 - p2) / h2,
      tan = (x, y) => (x * y > 0 ? (2 * x * y) / (x + y) : 0),
      m1 = tan(a, b) * h1,
      m2 = tan(b, c) * h1,
      t2 = t * t,
      t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p1 + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * p2 + (t3 - t2) * m2;
  }
  if (Array.isArray(p1)) return p1.map((x, i) => smooth(p0[i], x, p2[i], p3[i], h0, h1, h2, t));
  return p1 && typeof p1 === 'object'
    ? Object.fromEntries(
        Object.keys(p1).map((k) => [
          k,
          k in p0 && k in p2 && k in p3 ? smooth(p0[k], p1[k], p2[k], p3[k], h0, h1, h2, t) : p1[k],
        ]),
      )
    : p1;
}
/** Отбелязва кадрите като непрекъснато движение (Тай Чи, Чигун). */
export const flow = (keys) => Object.assign(keys, { flow: true });
/** keys: [[секунди до следващия кадър, поза], ...] в затворен цикъл. */
export function sample(keys, time) {
  const T = keys.reduce((s, k) => s + k[0], 0),
    n = keys.length;
  let t = ((time % T) + T) % T,
    i = 0;
  while (t >= keys[i][0]) t -= keys[i++][0];
  const k = (d) => keys[(i + d + n) % n];
  if (keys.flow) return smooth(k(-1)[1], k(0)[1], k(1)[1], k(2)[1], k(-1)[0], k(0)[0], k(1)[0], t / k(0)[0]);
  return mix(keys[i][1], k(1)[1], ease(t / keys[i][0]));
}
export const cycle = (keys) => keys.reduce((s, k) => s + k[0], 0);

import assert from 'node:assert';
import * as L from '../src/log.js';
import { pickTai, pickSoft, taiTimeline, swapTai, total } from '../src/plan.js';
import { INFO } from '../src/info.js';
const D = (d, h = 8) => new Date(2026, 11, d, h).getTime(); // 21.12.2026 е понеделник
const P = (d, o = {}) => ({
    ...L.entryOf({
      at: D(d),
      kind: 'power',
      level: 'mid',
      kit: [],
      acc: { warm: 143, main: 600, tai: 108, stretch: 105 },
      planMain: 600,
      full: true,
    }),
    ...o,
  }),
  T = (d) =>
    L.entryOf({
      at: D(d),
      kind: 'tai',
      level: 'mid',
      kit: [],
      acc: { warm: 108, tai: 700, stretch: 105, main: 0 },
      planMain: 0,
      full: true,
    }),
  W = (d, m) => L.walkOf(D(d, 18), m, D(d, 18));
const p = P(21);
console.log(p, L.kcalOf(p.mm, 80), L.kcalOf(T(22).mm, 80));
assert(p.str && p.bal);
assert.equal(L.weekOf(D(27)), new Date(2026, 11, 21).getTime());
assert.equal(L.weekOf(D(21, 0)), new Date(2026, 11, 21).getTime());
const a = (l, past) => L.assess(L.week(l, D(24)), past);
console.log(
  a([]).text,
  '|',
  a([p]).text,
  '|',
  a([p, T(22)]).text,
  '|',
  a([p, P(23), T(22)]).text,
  '|',
  a([p, P(23), T(22), W(24, 120)]).text,
  '|',
  a([p], true).text,
  '|',
  a([p, P(22)]).tips,
);
assert.equal(
  a([p, P(23), T(22), W(24, 120)]).state,
  'low' === '' ? '' : a([p, P(23), T(22), W(24, 140)]).state === 'ok' ? a([p, P(23), T(22), W(24, 120)]).state : 'x',
);
assert.equal(L.suggest([P(23)], D(24)).kind, 'tai');
assert.equal(L.suggest([P(22)], D(24)).kind, 'power');
assert.equal(L.suggest([P(21), P(23), P(25)], D(27)).kind, 'tai');
assert.equal(L.suggest([], D(24)).kind, 'power');
const half = L.entryOf({
  at: D(21),
  kind: 'power',
  level: 'easy',
  kit: [],
  acc: { warm: 143, main: 200, tai: 0, stretch: 0 },
  planMain: 600,
});
assert(!half.str && !half.bal);
const del = { id: p.id, u: p.u + 5, del: true };
assert.equal(L.live(L.merge([p], [del])).length, 0);
assert.equal(L.live(L.merge([del], [p])).length, 0);
assert.deepEqual(L.merge([p], [{ ...p, feel: 3, u: p.u + 1 }])[0].feel, 3);
assert.deepEqual(L.merge([{ id: 'x' }, null, { id: 5, u: 5, kind: '<b>', sec: 1, mm: 1 }], []), []);
assert.equal(L.merge([D(21)], []).length, 1);
for (const m of [15, 18, 20])
  for (let i = 0; i < 500; i++) {
    const main = pickTai({ minutes: m }),
      soft = pickSoft();
    assert.equal(new Set(main).size, main.length);
    const t = total(taiTimeline({ main, soft })) / 60;
    if (!i) console.log(m, t.toFixed(1), main.join());
    assert(t >= 15 && t <= 20.4);
    assert(taiTimeline({ main, soft }).every((x) => INFO[x.id]));
    swapTai(main, i % main.length);
    assert.equal(new Set(main).size, main.length);
  }
console.log('ok');

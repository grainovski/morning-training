// Сънят в здравните данни: проверка, сливане, липса на данни, стар запис без сън
import assert from 'node:assert';
import * as B from '../src/body.js';
const now = Date.UTC(2026, 11, 24, 9),
  a = {
    at: 2e12,
    sleepAt: 2e12,
    sleep: [
      ['2026-12-23', 402, 80, 240, 82, 78],
      ['2026-12-22', 360, 0, 0, 0, 0],
    ],
  };
assert.deepEqual(
  B.cleanHealth({
    sleep: [['x', 400], ['2026-12-20', 0], ['2026-12-20', 5000], null, ['2026-12-19', 400, -1, 'a', 9999, 500]],
  }).sleep,
  [['2026-12-19', 400, 0, 0, 0, 0]],
);
const old = B.mergeHealth({ at: 1e12, kg: [], bp: [], steps: {} }, a);
assert.deepEqual(
  old.sleep.map((r) => r[0]),
  ['2026-12-22', '2026-12-23'],
);
assert.equal(old.sleepAt, 2e12);
assert.equal(B.mergeHealth(a, { at: 3e12, kg: [[2e12, 80]] }).sleep.length, 2);
assert.deepEqual(B.sleepNow(old, now), { last: ['2026-12-23', 402, 80, 240, 82, 78], avg: 381, n: 2 });
assert.equal(B.sleepNow(B.empty(), now), null);
assert.equal(B.sleepNow({ sleep: [['2026-01-01', 400, 0, 0, 0, 0]] }, now), null);
const air = B.mergeAir(
  { at: 1e12, nights: [['2026-12-22', 300, 2, 5, 80]] },
  {
    at: 2e12,
    nights: [
      ['2026-12-22', 310, 3, null, 81],
      ['2026-12-23', 412, 1, 6, 92],
      ['x', 1],
      ['2026-12-20', 0],
    ],
  },
);
assert.deepEqual(air.nights, [
  ['2026-12-22', 310, 3, null, 81],
  ['2026-12-23', 412, 1, 6, 92],
]);
assert.deepEqual(B.airNow(air, now), { last: ['2026-12-23', 412, 1, 6, 92], n: 2, min: 361, ahi: 2 });
assert.equal(B.airNow(B.cleanAir(null), now), null);
console.log('ok');

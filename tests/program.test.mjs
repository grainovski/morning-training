import assert from 'node:assert';
import * as W from '../src/program.js';
import * as B from '../src/body.js';
const p = W.fresh(),
  now = new Date(2026, 11, 24, 12).getTime();
console.log(W.outcome(p));
const o = W.outcome(p);
assert(o.power >= 2 && o.balance >= 3 && o.minutes >= 150 && !o.close);
const ev = W.events(p, now, 'Europe/Sofia', 'https://x/');
assert.equal(ev.length, 6);
console.log(ev[0]);
for (const e of ev) assert(new Date(e.start.dateTime) > now && new Date(e.start.dateTime) - now < 8 * 864e5);
const have = ev.map((e, i) => ({ id: 'e' + i, ...e }));
assert.deepEqual(W.diff(have, ev), { put: [], del: [], add: [] });
const p2 = W.cleanProgram({ ...p, days: ['tai', 'tai', 'power', 'rest', 'power', 'tai', 'walk'] }),
  d = W.diff(
    [...have, { id: 'dup', ...ev[0] }, { id: 'mine', summary: 'чужд' }],
    W.events(p2, now, 'Europe/Sofia', 'u'),
  );
assert.deepEqual([d.put.map((x) => x[0]), d.del, d.add.length], [['e0'], ['e3', 'dup'], 1]);
assert(W.outcome({ ...p, days: ['power', 'rest', 'rest', 'rest', 'rest', 'rest', 'power'] }).close);
assert.equal(W.cleanProgram({ ...p, time: '25:00' }), null);
assert.equal(W.cleanProgram({ days: ['x'] }), null);
assert.equal(B.bmi(82, 178), 25.9);
assert.equal(B.bmi(82, null), null);
const t = now - 864e5,
  h = B.mergeHealth(
    { kg: [[t - 40 * 864e5, 84]], steps: { '2026-12-23': 5000 }, at: t },
    {
      kg: [
        [t, 82.4],
        ['x', 1],
        [t, 999],
      ],
      bp: [
        [t, 165, 95, 60],
        [t, 1, 1],
      ],
      steps: { '2026-12-23': 7000, bad: 1, '2026-12-24': 100 },
      at: now,
    },
  );
assert.deepEqual(h.kg.length, 2);
assert.equal(h.bp.length, 1);
assert.equal(h.steps['2026-12-23'], 7000);
assert.equal(B.kgChange(h).diff, -1.6);
assert.equal(B.stepsAvg(h, '2026-12-24'), 7000);
assert(B.bpHigh(h, now));
assert(!B.bpHigh(h, now + 9 * 864e5));
assert.deepEqual(B.cleanHealth('x'), B.empty());
console.log('ok');

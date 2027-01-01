// Повторение следващата седмица: ден, сливане, отмяна, съседни силови дни и напомнянията
import assert from 'node:assert';
import * as R from '../src/repeat.js';
import * as W from '../src/program.js';
import * as J from '../src/log.js';
import { pickMain, pickSoft, pickTai } from '../src/plan.js';
const now = new Date(2026, 11, 24, 8, 30).getTime(),
  soft = pickSoft(),
  kit = ['chair', 'db'],
  ex = { n: 18, m: pickMain({ kit, minutes: 18 }), s: soft };
const e = J.clean(
  J.entryOf({
    at: now - 6e5,
    kind: 'power',
    level: 'easy',
    kit,
    acc: { warm: 120, main: 600, tai: 90, stretch: 90 },
    planMain: 600,
    full: true,
    ex,
  }),
);
assert.deepEqual(e.ex, ex);
assert.equal(J.clean({ ...e, ex: { ...ex, m: ['<b>'] } }).ex, undefined);
assert.equal(J.merge([{ ...e, ex: undefined }], [e])[0].ex.n, 18);
assert.equal(R.repOf(J.clean(now), now), null);
const r = R.repOf(e, now);
assert.equal(r.day, '2026-12-31');
assert.equal(r.level, 'easy');
assert.deepEqual([r.main, r.soft, r.kit, r.minutes], [ex.m, soft, kit, 18]);
assert.equal(R.nextWeek(new Date(2026, 11, 1, 7).getTime(), now), '2026-12-29');
assert.equal(R.nextWeek(new Date(2026, 11, 20, 7).getTime(), now), '2027-01-03');
assert.equal(R.nextWeek(new Date(2026, 2, 23, 7).getTime(), new Date(2026, 2, 28, 9).getTime()), '2026-03-30');
assert.equal(R.cleanRep({ ...r, main: ['constructor'] }), null);
assert.equal(R.cleanRep({ ...r, kit: [] }) === null, ex.m.some(() => true) && R.cleanRep({ ...r, kit: [] }) === null);
let l = R.mergeReps([], [r], now);
assert.equal(R.repOn(l, '2026-12-31').src, e.id);
const del = R.mergeReps(l, [{ ...r, del: true, u: now + 5 }], now);
assert.equal(R.repOn(del, '2026-12-31'), null);
assert.equal(R.repOn(R.mergeReps(del, l, now), '2026-12-31'), null);
assert.equal(R.mergeReps(l, [], now + 50 * 864e5).length, 0);
const p = { ...W.fresh(), u: 1 };
assert.equal(R.planned(p, '2026-12-31'), 'tai');
assert(R.tight(r, p, l, []));
assert(!R.tight(r, null, l, []));
// напомняния: повторението замества програмата само за своя ден, отменено не участва
assert.deepEqual(W.reminders(p, l).only, {
  '2026-12-31': ['Силова тренировка, 18 мин', 'Начало в 07:30. Повторение'],
});
assert.deepEqual(W.reminders(p, del).only, {});
console.log('ok');

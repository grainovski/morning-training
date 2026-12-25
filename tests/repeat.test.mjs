// Повторение следващата седмица: ден, сливане, отмяна, съседни силови дни и календарът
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
// календар
const Z = 'Europe/Sofia',
  base = W.events(p, now - 9 * 864e5, Z, 'u'),
  have = base.map((x, i) => ({ id: 'e' + i, ...x, start: { dateTime: x.start.dateTime + '+02:00' } })),
  ev = W.events(p, now, Z, 'u', l, have),
  d = W.diff(have, ev);
assert.deepEqual([d.put.length, d.del.length, d.add.length], [1, 0, 1]);
const th = d.put[0][1];
assert.equal(th.start.dateTime, '2026-12-17T07:30:00');
assert.deepEqual(th.recurrence, ['RRULE:FREQ=WEEKLY;BYDAY=TH', 'EXDATE;TZID=Europe/Sofia:20261231T073000']);
assert.equal(d.add[0].start.dateTime, '2026-12-31T07:30:00');
assert.equal(d.add[0].recurrence, undefined);
const after = have.map((x) => (x.id === d.put[0][0] ? { id: x.id, ...th } : x)).concat({ id: 'n', ...d.add[0] });
assert.deepEqual(W.diff(after, W.events(p, now, Z, 'u', l, after)), { put: [], del: [], add: [] });
const back = W.diff(after, W.events(p, now, Z, 'u', [], after));
assert.deepEqual([back.put.length, back.del, back.add.length], [1, ['n'], 0]);
assert.deepEqual(back.put[0][1].recurrence.length, 1);
const fresh = W.events(p, now, Z, 'u', l).find((x) => x.extendedProperties.private.mtDay === 'TH');
assert.equal(fresh.start.dateTime, '2027-01-07T07:30:00');
assert.equal(fresh.recurrence.length, 1);
const rest = W.cleanProgram({ ...p, days: ['power', 'tai', 'power', 'rest', 'power', 'tai', 'rest'] });
assert.equal(W.events(rest, now, Z, 'u', l).filter((x) => x.start.dateTime.startsWith('2026-12-31')).length, 1);
const same = { ...R.repOf({ ...e, kind: 'tai', ex: { n: 15, m: pickTai({ minutes: 15 }), s: soft } }, now) };
assert(!R.differs(same, p));
assert.equal(R.calStamp(p, [same]), 1);
assert.equal(R.calStamp(p, l), r.u);
console.log('ok');

import assert from 'node:assert/strict';
import * as D from '../src/doc.js';
import * as J from '../src/log.js';
import * as W from '../src/program.js';
const T = Date.UTC(2026, 11, 20),
  walk = {
    id: T,
    kind: 'walk',
    level: 'walk',
    kit: [],
    sec: 1200,
    mm: 90,
    str: false,
    bal: false,
    aer: 20,
    full: true,
    feel: 0,
    u: T,
  };
const own = (log, reps = [], prog = W.fresh()) => ({ log, kg: 80, kgAt: T, cm: 180, cmAt: T, prog, reps });
// непознато поле в познат запис
const log = J.merge([], [{ ...walk, hr: 120, nested: { a: [1] } }]);
assert.equal(log[0].hr, 120);
assert.deepEqual(log[0].nested, { a: [1] });
// обиколка през стара версия: нищо от новото не се губи
const newer = {
  v: 7,
  mood: { today: 3 },
  log: [
    { ...walk, hr: 120 },
    { id: T + 1, kind: 'yoga', sec: 900, u: T + 1 },
  ],
  reps: [{ day: '2026-12-28', kind: 'yoga', u: T }],
  prog: { u: T + 5, plan: 'нов вид' },
};
const back = D.compose(own(J.merge([], newer.log)), D.restOf([newer]));
assert.equal(back.v, 7);
assert.deepEqual(back.mood, { today: 3 });
assert.equal(back.log.length, 2);
assert.equal(back.log[0].hr, 120);
assert.equal(back.log[1].kind, 'yoga');
assert.deepEqual(back.reps, newer.reps);
assert.deepEqual(back.prog, newer.prog);
assert.equal(back.kg, 80);
// по-новата промяна печели и в двете посоки
const mine = D.compose(own([{ ...walk, id: T + 1, u: T + 9 }]), D.restOf([newer]));
assert.equal(mine.log.find((e) => e.id === T + 1).kind, 'walk');
assert.equal(D.compose(own([], [], { u: T + 9, x: 1 }), D.restOf([newer])).prog.x, 1);
// обикновен файл: няма остатък, повторната обиколка дава същото
const plain = D.compose(own(log)),
  rest = D.restOf([plain]);
assert.deepEqual(rest, D.none());
assert.equal(JSON.stringify(D.compose(own(J.merge([], plain.log)), rest)), JSON.stringify(plain));
assert.deepEqual(D.restOf([null, 5, 'x', [], { log: 'x', reps: {}, prog: [] }]), D.none());
// календарът от версиите до 1.14 вече не се ползва, но остава във файла за устройствата, които още не са обновени
assert.deepEqual(D.compose(own(log), D.restOf([{ ...plain, cal: { id: 'c' } }])).cal, { id: 'c' });
// файл, който само по-нова версия може да записва
assert(!D.tooNew([plain, null, { need: D.FORMAT }]));
assert(D.tooNew([plain, { need: D.FORMAT + 1 }]));
// резервно копие
const copy = D.backup({ ...plain, kgAt: 0, wurl: 'https://тайна', wurlAt: 1, cal: { id: 'c' } }, T),
  text = JSON.stringify(copy);
assert(!text.includes('тайна') && !text.includes('"cal"'));
const x = D.readBackup(text);
assert.equal(x.saved, T);
assert.equal(x.doc.kgAt, 1);
assert.deepEqual(x.doc.log, plain.log);
for (const bad of ['', '{', '[]', 'null', '{"doc":{}}', '{"app":"morning-training"}', '{"app":"друго","doc":{}}'])
  assert.equal(D.readBackup(bad), null);
assert.equal(D.readBackup('{"app":"morning-training","doc":{"wurl":"x","log":[]}}').doc.wurl, undefined);
console.log('doc: добре');

// Графиките: без NaN, с празни дни, с еднакви стойности и с обезопасени надписи
import assert from 'node:assert';
import * as C from '../src/charts.js';
const all = [
  C.bars(
    [
      [0, ''],
      [null, ''],
      [5, 'a<b"'],
      [9, 'x'],
    ],
    ['а', 'б'],
    'l',
  ),
  C.bars(
    [
      [0, ''],
      [null, ''],
    ],
    ['', ''],
    '',
  ),
  C.line(
    [
      [1, 80, 'a'],
      [2, 80, 'b'],
    ],
    ['', ''],
    '',
    ' кг',
  ),
  C.line(
    [
      [5, 83.1, ''],
      [9, 81.4, ''],
      [12, 81.9, ''],
    ],
    ['', ''],
    '',
  ),
  C.ranges(
    [
      [128, 79, 'a'],
      [128, 79, 'b'],
    ],
    ['', ''],
    '',
  ),
];
for (const s of all) assert(!/NaN|Infinity|undefined/.test(s), s);
assert(all[0].includes('a&lt;b&quot;'));
assert.equal((all[0].match(/<title>/g) || []).length, 2);
assert.deepEqual(C.ticks(80.5, 84, [10, 5, 2, 1]), [82, 84]);
assert.deepEqual(C.ticks(71, 140, [50, 25]), [75, 125]);
console.log('ok');

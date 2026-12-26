// Водените движения: думите, фигурата и таймерът вървят заедно, а в един такт не се местят и краката, и ръцете.
import assert from 'node:assert/strict';
import { EX } from '../src/exercises.js';
import { INFO } from '../src/info.js';
import { sample } from '../src/poses.js';
import { BEAT, HOLD, script, at, other } from '../src/guide.js';
import { taiTimeline, pickTai, pickSoft } from '../src/plan.js';
assert.equal(other('Дясно коляно и дясна ръка, надясно'), 'Ляво коляно и лява ръка, наляво');
assert.equal(other(other('Лявата длан, после надясно')), 'Лявата длан, после надясно');
const ids = Object.keys(EX).filter((id) => EX[id].guide),
  far = (a, b) => Math.hypot(...a.map((x, i) => x - b[i])),
  legs = (p, q) => Math.max(far(p.leg_l.at, q.leg_l.at), far(p.leg_r.at, q.leg_r.at), far(p.pel, q.pel)),
  hand = (a, b) => far(a.ikc ?? a.fa, b.ikc ?? b.fa),
  hands = (p, q) => Math.max(hand(p.arm_l, q.arm_l), hand(p.arm_r, q.arm_r)),
  same = (p, q) => assert(legs(p, q) < 1e-6 && hands(p, q) < 1e-6);
assert.deepEqual(
  ids.sort(),
  Object.keys(INFO)
    .filter((id) => ['qi', 'shift', 'step'].includes(INFO[id].g))
    .sort(),
);
for (const id of ids)
  for (const learn of [false, true]) {
    const s = script(EX[id].guide, 60, learn);
    assert.equal(s.work, s.beats.length * BEAT);
    s.beats.forEach((b, i) => {
      const t = i * BEAT,
        p = sample(s.keys, t),
        q = sample(s.keys, t + BEAT - 1e-6);
      same(p, sample(s.keys, t + HOLD - 0.01)); // докато се казват думите, фигурата стои
      same(q, b.to);
      assert.equal(at(s.beats, t + 0.01).beat, b);
      assert(b.say.length <= 34, b.say);
      if (b.n + 1 < b.of && !/коляно/.test(b.say)) assert(legs(p, q) < 0.03 || hands(p, q) < 0.03, `${id}: ${b.say}`);
      // краката никога не се плъзгат: ходилото, което се мести, е вдигнато
      for (let u = 0; u < BEAT - 0.1; u += 0.1) {
        const x = sample(s.keys, t + u),
          y = sample(s.keys, t + u + 0.1);
        for (const k of ['leg_l', 'leg_r']) {
          const d = Math.hypot(x[k].at[0] - y[k].at[0], x[k].at[2] - y[k].at[2]);
          if (d > 0.012)
            assert(
              Math.max(x[k].at[1], y[k].at[1]) > 0.01,
              `${id}: „${b.say}“ ${k} се плъзга с ${d.toFixed(3)} в ${u.toFixed(1)} с, височина ${x[k].at[1].toFixed(3)}`,
            );
        }
      }
    });
    same(sample(s.keys, s.work), EX[id].guide.full.from);
    if (learn && EX[id].guide.legs) assert.equal(s.beats[0].label, 'Само краката');
  }
for (const x of taiTimeline({ main: pickTai({ minutes: 20 }), soft: pickSoft() }))
  if (x.script) assert.equal(x.work, x.script.work);
console.log(ids.length, 'водени движения');

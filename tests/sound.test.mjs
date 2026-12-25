// Музиката следва движението, а насърчаването не пречи на указанията
import assert from 'node:assert';
import * as M from '../src/music.js';
import * as Ch from '../src/cheer.js';
import { INFO } from '../src/info.js';
import { EX } from '../src/exercises.js';
import { cycle } from '../src/poses.js';
import { timeline, taiTimeline, pickMain, pickSoft, pickTai } from '../src/plan.js';
const range = {
  march: [95, 125],
  light: [80, 110],
  drive: [100, 135],
  groove: [90, 120],
  steady: [72, 100],
  tai: [50, 70],
  calm: [44, 66],
};
for (const [id, f] of Object.entries(INFO)) {
  const c = cycle(EX[f.use ?? id].keys) / (f.slow ?? 1),
    p = M.compose({ id, g: f.g, cycle: c, round: 1, day: '2026-12-24' });
  assert(p.bpm >= range[p.style][0] && p.bpm <= range[p.style][1], `${id} ${p.style} ${p.bpm}`);
  assert(Math.abs((p.beats * 60) / p.bpm - c) < 1e-9);
  assert.deepEqual(p, M.compose({ id, g: f.g, cycle: c, round: 1, day: '2026-12-24' }));
  assert.notDeepEqual(p.lines, M.compose({ id, g: f.g, cycle: c, round: 2, day: '2026-12-24' }).lines);
  for (const full of [true, false])
    for (let k = 0; k < 256; k++)
      for (const n of M.notesAt(p, k, full)) {
        assert(n.v > 0 && n.v <= 0.5 && n.d > 0);
        if (!['kick', 'clap', 'hat', 'shaker', 'tick'].includes(n.i))
          assert(n.m >= 38 && n.m <= 100, `${id} ${n.i} ${n.m}`);
        else assert(full && !['tai', 'calm'].includes(p.style));
      }
}
assert.equal(M.styleOf('squat', 'legs'), 'drive');
assert.equal(M.styleOf('tcClouds', 'shift'), 'tai');
assert.equal(M.styleOf('breathe', 'cool'), 'calm');
// репликите: край преди 3, 2, 1 и далеч от смяната на страната
const secs = (t) => 0.6 + t.length * 0.075,
  longest = Math.max(...Ch.ALL.map(secs));
assert(longest < 5.5, longest);
const soft = pickSoft();
for (const tl of [
  ...['easy', 'mid'].map((level) =>
    timeline({ main: pickMain({ kit: ['db'], minutes: 20 }), soft, kit: ['db'], level }),
  ),
  taiTimeline({ main: pickTai({ minutes: 20 }), soft }),
])
  for (const s of tl) {
    const q = Ch.cues(s.work, INFO[s.id].sides);
    assert(q[1].at + longest <= s.work - 3);
    assert((q[0].at > 5 && q[1].at - q[0].at >= 5.5) || (s.work === 30 && !INFO[s.id].sides && q[1].at - q[0].at >= 6));
    if (INFO[s.id].sides) {
      assert(q[0].at + longest < s.work / 2 + 0.6, `${s.id} ${s.work}`);
      assert(q[1].at > s.work / 2 + 2);
    }
  }
for (const tone of ['power', 'light', 'tai', 'calm'])
  for (const when of ['mid', 'near']) {
    const r = [];
    let last;
    for (let i = 0; i < 60; i++) {
      const x = Ch.pick(tone, when, r);
      assert(x && x !== last);
      last = x;
    }
  }
console.log('ok', longest.toFixed(1));

import { pickSoft, swapSoft, pickMain, timeline, total, DUR, swap } from '../src/plan.js';
import { INFO } from '../src/info.js';
import { EX } from '../src/exercises.js';
let bad = 0,
  n = 0,
  mn = 1e9,
  mx = 0;
const cover = {},
  by = {};
let last = [];
for (let b = 0; b < 8; b++) {
  const kit = ['chair', 'db', 'bench'].filter((_, i) => (b >> i) & 1);
  for (const m of [15, 18, 20])
    for (const level of ['easy', 'mid'])
      for (let t = 0; t < 300; t++) {
        const main = pickMain({ kit, minutes: m }),
          soft = pickSoft({ recent: last });
        last = Object.values(soft);
        if (t % 3 == 0) swapSoft(soft, soft.step);
        last.forEach((i) => (cover[i] = 1));
        n++;
        const T = total(timeline({ main, soft, kit, level }));
        if (timeline({ main, soft, kit, level }).some((x) => !INFO[x.id])) bad++;
        by[m] ??= [1e9, 0];
        by[m] = [Math.min(by[m][0], T / 60), Math.max(by[m][1], T / 60)];
        mn = Math.min(mn, T);
        mx = Math.max(mx, T);
        const used = new Set(main.flatMap((i) => INFO[i].k));
        if (
          main.length !== DUR[m] ||
          new Set(main).size !== main.length ||
          T < 900 ||
          T > 1200 ||
          kit.some((k) => !used.has(k)) ||
          [...used].some((k) => !kit.includes(k))
        ) {
          bad++;
          if (bad < 6) console.log('BAD', kit, m, main, T);
        }
        main.forEach((i) => (cover[i] = 1));
        const c = [...main];
        swap(c, t % main.length, kit);
        if (!c.every((i) => INFO[i].k.every((k) => kit.includes(k))) || new Set(c).size !== c.length) bad++;
      }
}
console.log({ n, bad, min: mn / 60, max: mx / 60 });
console.log(
  'never picked',
  Object.keys(INFO).filter((i) => !cover[i] && i !== 'march' && !['cool'].includes(INFO[i].g)),
  'no anim',
  Object.keys(INFO).filter((i) => !EX[INFO[i].use ?? i]),
);
console.log(by);

// Генератор на тренировката.
import { INFO } from './info.js';
import { EX } from './exercises.js';
import { script } from './guide.js';
// Загрявка: ходене, рамене, гръб и едно движение от Чигун. След силовата част: две движения от Тай Чи
// (едно с прехвърляне на тежестта и едно с крачка или на един крак), после разтягане.
const SOFT = {
  shoulders: ['shoulderRoll', 'armOpen'],
  trunk: ['torsoTwist', 'sideBend'],
  qi: ['qgHeaven', 'qgBow', 'qgSplit', 'qgOwl'],
  shift: ['tcBall', 'tcClouds'],
  step: ['tcMane', 'tcBrush', 'tcRooster'],
};
/** Леките движения за деня; избягва тези от предишната тренировка. */
export function pickSoft({ recent = [], rnd = Math.random } = {}) {
  return Object.fromEntries(
    Object.entries(SOFT).map(([slot, all]) => {
      const fresh = all.filter((id) => !recent.includes(id)),
        l = fresh.length ? fresh : all;
      return [slot, l[Math.floor(rnd() * l.length)]];
    }),
  );
}
/** Следващото движение за същото място; обикаля всички. */
export function swapSoft(soft, id) {
  const slot = Object.keys(SOFT).find((k) => soft[k] === id),
    l = SOFT[slot];
  soft[slot] = l[(l.indexOf(id) + 1) % l.length];
}
const PATTERN = ['legs', 'push', 'pull', 'core', 'hinge', 'arms', 'core'],
  SOLO_BENCH = ['core', 'legs', 'core', 'push', 'pull', 'core', 'hinge'];
export const DUR = { 15: 5, 18: 6, 20: 7 }; // минути → различни упражнения в кръга (два кръга)
export const LEVEL = { easy: [30, 30], mid: [40, 20] };
export const fits = (id, kit) => INFO[id].k.every((k) => kit.includes(k));
const groupOf = (g) => (g === 'arms' ? ['arms', 'calf'] : [g]);
export function candidates(g, kit) {
  return Object.keys(INFO).filter((id) => groupOf(g).includes(INFO[id].g) && fits(id, kit));
}
/** Кръгът: по едно упражнение от всяка група, с предимство за избраните уреди и за неправените скоро. */
export function pickMain({ kit, minutes, recent = [], rnd = Math.random }) {
  const slots = (kit.length === 1 && kit[0] === 'bench' ? SOLO_BENCH : PATTERN).slice(0, DUR[minutes]),
    used = new Set(),
    out = [];
  const count = (k) => out.filter((id) => INFO[id].k.includes(k)).length;
  for (const g of slots) {
    const list = candidates(g, kit).filter((id) => !used.has(id));
    const score = (id) =>
      INFO[id].k.length * 1.6 +
      INFO[id].k.reduce((s, k) => s + (count(k) ? 0 : 1.5), 0) -
      (recent.includes(id) ? 1.4 : 0) +
      rnd() * 2.2;
    const best = list.map((id) => [score(id), id]).sort((a, b) => b[0] - a[0])[0];
    if (best) {
      used.add(best[1]);
      out.push(best[1]);
    }
  }
  // всеки избран уред се използва поне веднъж
  for (const k of kit)
    if (!count(k)) {
      for (let i = out.length - 1; i >= 0; i--) {
        const g = slots[i],
          c = candidates(g, kit).filter((id) => INFO[id].k.includes(k) && !used.has(id));
        const spare = INFO[out[i]].k.every((q) => count(q) > 1);
        if (c.length && spare) {
          out[i] = c[Math.floor(rnd() * c.length)];
          break;
        }
      }
    }
  return out;
}
export function swap(main, i, kit, rnd = Math.random) {
  const g = INFO[main[i]].g,
    all = Object.keys(INFO).filter(
      (id) =>
        (INFO[id].g === g || (['arms', 'calf'].includes(g) && ['arms', 'calf'].includes(INFO[id].g))) &&
        fits(id, kit) &&
        !main.includes(id),
    );
  if (!all.length) return false;
  main[i] = all[Math.floor(rnd() * all.length)];
  return true;
}
/** Пълният списък със стъпки: { id, part, work, prep, round }. */
/** Водените движения траят цял брой повторения, за да не свършват по средата. learn: първо само краката. */
const made = {};
export const lead = (id, target, learn = false) => {
  const s = (made[`${id} ${target} ${learn}`] ??= script(EX[id].guide, target, learn));
  return { id, work: s.work, script: s };
};
export function timeline({ main, soft, kit, level }) {
  const [work, rest] = LEVEL[level],
    cool = [kit.includes('chair') ? 'hamStretch' : 'calfStretch', 'chestStretch', 'breathe'];
  return [
    ...['march', soft.shoulders, soft.trunk, soft.qi].map((id, i) => ({
      id,
      part: 'Загрявка',
      prep: i === 3 ? 10 : i ? 5 : 8, // първото водено движение има повече време за обяснението
      work: 30,
      ...(EX[id]?.guide && lead(id, 30)),
    })),
    ...[1, 2].flatMap((round) => main.map((id) => ({ id, part: `Кръг ${round} от 2`, prep: rest, work, round }))),
    ...[soft.shift, soft.step].map((id, i) => ({ id, part: 'Тай Чи', prep: i ? 9 : 10, ...lead(id, 40, true) })),
    ...cool.map((id) => ({ id, part: 'Разтягане', prep: 5, work: 30 })),
  ];
}
/** Лека програма за дните между силовите: кратка загрявка, 5/6/7 движения от Чигун и Тай Чи в два кръга, разтягане. */
const TAI = ['qi', 'shift', 'step', 'qi', 'step', 'shift', 'qi'];
export function pickTai({ minutes, recent = [], rnd = Math.random }) {
  const used = new Set();
  return TAI.slice(0, DUR[minutes]).map((slot) => {
    const all = SOFT[slot].filter((id) => !used.has(id)),
      fresh = all.filter((id) => !recent.includes(id)),
      l = fresh.length ? fresh : all,
      id = l[Math.floor(rnd() * l.length)];
    used.add(id);
    return id;
  });
}
export function swapTai(list, i) {
  const l = Object.values(SOFT).find((s) => s.includes(list[i])),
    free = l.filter((id) => !list.includes(id));
  if (!free.length) return false;
  const at = l.indexOf(list[i]);
  list[i] = free.find((id) => l.indexOf(id) > at) ?? free[0];
  return true;
}
export function taiTimeline({ main, soft }) {
  return [
    ...['march', soft.shoulders, soft.trunk].map((id, i) => ({ id, part: 'Загрявка', prep: i ? 5 : 8, work: 30 })),
    ...[1, 2].flatMap((round) =>
      main.map((id, i) => ({
        id,
        part: `Кръг ${round} от 2`,
        prep: round === 2 ? 5 : i ? 9 : 14,
        ...lead(id, 64, round === 1),
        round,
      })),
    ),
    ...['calfStretch', 'chestStretch', 'breathe'].map((id) => ({ id, part: 'Разтягане', prep: 5, work: 30 })),
  ];
}
export const total = (tl) => tl.reduce((s, t) => s + t.prep + t.work, 0);

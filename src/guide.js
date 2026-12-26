// Водени движения (Тай Чи и Чигун): поредица от еднакво дълги тактове, във всеки се прави само едно нещо.
// Тактът започва с кратко задържане, докато думите се кажат, и чак тогава фигурата тръгва.
// Думите, фигурата и лентата на екрана вървят по едно и също време, затова не може да се разминат.
import { mirror, flow, cycle } from './poses.js';
export const BEAT = 4,
  HOLD = 0.9;
/** Сменя страната в думите: „дясната ръка“ ↔ „лявата ръка“, „надясно“ ↔ „наляво“. */
export const other = (text) =>
  text.replace(/дясн|Дясн|ляв|Ляв/g, (x) => ({ дясн: 'ляв', Дясн: 'Ляв', ляв: 'дясн', Ляв: 'Дясн' })[x]);
const flipBeat = (b) => ({
  ...b,
  say: other(b.say),
  to: mirror(b.to),
  via: b.via?.map(([f, p]) => [f, mirror(p)]),
});
/** Кадрите на един такт: задържане, после път до позата to през междинните via: [[част от пътя, поза], ...]. */
function keysOf(from, beats) {
  const out = [];
  for (const b of beats) {
    const stops = [[0, from], ...(b.via ?? []), [1, b.to]];
    out.push([HOLD, from]);
    for (let i = 0; i + 1 < stops.length; i++) out.push([(stops[i + 1][0] - stops[i][0]) * (BEAT - HOLD), stops[i][1]]);
    from = b.to;
  }
  return out;
}
/** Двете страни подред; началната поза е еднаква за двете. */
const both = (part) => (part.sides ? [...part.beats, ...part.beats.map(flipBeat)] : part.beats);
/**
 * full: { from, beats, sides } цялото движение; legs: същото само с краката, ако има какво да се раздели.
 * Думите са за първата страна така, както се вижда фигурата отпред: нейната лява ръка е отдясно на екрана.
 */
export function guided({ full, legs, ...ex }) {
  return { ...ex, keys: flow(keysOf(full.from, both(full))), guide: { full, legs } };
}
const len = (part) => both(part).length * BEAT;
/** Сценарият за около target секунди: по желание веднъж само краката, такт за добавяне на ръцете, после цялото движение. */
export function script({ full, legs }, target, learn) {
  const blocks = [],
    add = (label, part) => {
      const all = both(part),
        side = part.beats.length;
      all.forEach((b, i) => blocks.push({ ...b, label, n: i % side, of: side }));
    };
  let left = target;
  if (learn && legs) {
    add('Само краката', legs);
    blocks.push({ say: 'Сега заедно с ръцете', to: full.from, label: 'Добавяме ръцете', n: 0, of: 1 });
    left -= len(legs) + BEAT;
  }
  const times = Math.max(1, Math.ceil(left / len(full) - 0.5));
  for (let i = 0; i < times; i++) add(legs ? 'Крака и ръце' : '', full);
  const from = learn && legs ? legs.from : full.from,
    keys = keysOf(from, blocks);
  // последният кадър остава на място, за да не тръгне фигурата към началото
  keys.push([5, full.from], [5, full.from]);
  return { beats: blocks, keys: flow(keys), work: blocks.length * BEAT };
}
/** Моментът за малката картинка: краят на такта преди връщането. */
export const thumbAt = (full) => (full.beats.length - 1) * BEAT;
/** Кой такт върви в момента t и каква част от него е минала. */
export function at(beats, t) {
  const i = Math.max(0, Math.min(beats.length - 1, Math.floor(t / BEAT)));
  return { i, beat: beats[i], next: beats[i + 1], part: Math.max(0, Math.min(1, t / BEAT - i)) };
}
/** Тактът в безкрайното повторение, което се вижда при преглед. */
export const looped = (ex, t) => at(both(ex.guide.full), t % cycle(ex.keys));

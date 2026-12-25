// Запазени тренировки за повторение: най-много една за ден. Чисти функции.
import { extra } from './keep.js';
import { INFO } from './info.js';
import { fits } from './plan.js';
import { addDays, weekOf, dayOf } from './log.js';
const YMD = /^\d{4}-\d\d-\d\d$/,
  pad = (n) => String(n).padStart(2, '0'),
  SLOTS = ['shoulders', 'trunk', 'qi', 'shift', 'step'],
  KEEP = 35;
export const ymd = (t) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const KNOWN = 'day kind level kit minutes main soft src u del'.split(' ');
/** Приема само познати упражнения; del е отмяна, която се пази, за да не се върне от друго устройство. */
export function cleanRep(r) {
  if (
    !r ||
    !YMD.test(r.day) ||
    !['power', 'tai'].includes(r.kind) ||
    ![15, 18, 20].includes(r.minutes) ||
    !Number.isFinite(r.u) ||
    !Number.isFinite(r.src)
  )
    return null;
  const kit = Array.isArray(r.kit) ? r.kit.filter((k) => ['chair', 'db', 'bench'].includes(k)) : [],
    main = Array.isArray(r.main) ? r.main : [],
    soft = r.soft ?? {};
  if (
    !main.length ||
    main.length > 8 ||
    !main.every((id) => Object.hasOwn(INFO, id) && (r.kind === 'tai' || fits(id, kit))) ||
    !SLOTS.every((s) => Object.hasOwn(INFO, soft[s]))
  )
    return null;
  return {
    ...extra(r, KNOWN),
    day: r.day,
    kind: r.kind,
    level: r.level === 'easy' ? 'easy' : 'mid',
    kit,
    minutes: r.minutes,
    main: [...main],
    soft: Object.fromEntries(SLOTS.map((s) => [s, soft[s]])),
    src: r.src,
    u: r.u,
    ...(r.del ? { del: true } : {}),
  };
}
/** За всеки ден остава по-новата промяна; отминалите пазим пет седмици, колкото календарът да остане верен назад. */
export function mergeReps(a, b, now) {
  const m = new Map(),
    from = ymd(addDays(now, -KEEP));
  for (const x of [...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])]) {
    const r = cleanRep(x);
    if (!r || r.day < from) continue;
    const o = m.get(r.day);
    if (!o || r.u > o.u || (r.u === o.u && r.del)) m.set(r.day, r);
  }
  return [...m.values()].sort((x, y) => (x.day < y.day ? -1 : 1));
}
/** Същият ден от седмицата, но в следващата седмица. */
export const nextWeek = (t, now) => ymd(addDays(weekOf(now), 7 + ((new Date(t).getDay() + 6) % 7)));
/** Повторение от запис в дневника; null за записи отпреди версия 1.6, които не помнят упражненията. */
export const repOf = (e, now) =>
  e?.ex
    ? cleanRep({
        day: nextWeek(e.id, now),
        kind: e.kind,
        level: e.level,
        kit: e.kit,
        minutes: e.ex.n,
        main: e.ex.m,
        soft: e.ex.s,
        src: e.id,
        u: now,
      })
    : null;
export const repOn = (reps, day) => reps.find((r) => r.day === day && !r.del) ?? null;
export const planned = (prog, day) => prog?.days[(new Date(day + 'T12:00').getDay() + 6) % 7];
/** Различава ли се от програмата за този ден: само тогава календарът има нужда от промяна. */
export const differs = (r, prog) => planned(prog, r.day) !== r.kind || prog.minutes !== r.minutes;
/** Кога за последно се е променило нещо, което календарът показва. */
export const calStamp = (prog, reps) => Math.max(prog.u, ...reps.filter((r) => differs(r, prog)).map((r) => r.u));
/** Има ли силова тренировка в съседен ден: по програма, запазена за повторение или вече направена. */
export function tight(r, prog, reps, log) {
  if (r.kind !== 'power') return false;
  const t = new Date(r.day + 'T12:00').getTime();
  return [-1, 1].some((n) => {
    const d = ymd(addDays(t, n)),
      o = repOn(reps, d);
    return (o ? o.kind : planned(prog, d)) === 'power' || log.some((e) => !e.del && e.str && ymd(dayOf(e.id)) === d);
  });
}

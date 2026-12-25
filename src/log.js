// Дневник и седмична оценка. Чисти функции, без екран и без мрежа.
import { extra } from './keep.js';
// Калории: MET60+ от Older Adult Compendium of Physical Activities 2024 (основа 2,7 мл O2/кг/мин, около 5 ккал на литър O2).
export const MET = { warm: 3.5, easy: 3.5, mid: 4.3, tai: 3.8, stretch: 2.3, walk: 4.5 };
export const kcalOf = (metMin, kg) => (kg ? Math.round(((metMin * 2.7 * 5) / 1000) * kg) : null);
export const catOf = (part, kind) =>
  part === 'Загрявка'
    ? 'warm'
    : part === 'Разтягане'
      ? 'stretch'
      : part === 'Тай Чи' || kind === 'tai'
        ? 'tai'
        : 'main';
/** Цели за седмица според СЗО 2020 за 65+: сила 2 дни, равновесие и сила 3 дни, 150 мин умерено движение. */
export const GOAL = { power: 2, balance: 3, minutes: 150 };
export const MIN_SEC = 180; // по-кратки опити не се записват

/** acc = секунди по вид { warm, main, tai, stretch }; planMain = планирани секунди за силовата част. */
export function entryOf({ at, kind, level, kit, acc, planMain, full, ex }) {
  const sec = Object.values(acc).reduce((a, b) => a + b, 0),
    met =
      (acc.warm ?? 0) * MET.warm +
      (acc.main ?? 0) * MET[level === 'easy' ? 'easy' : 'mid'] +
      (acc.tai ?? 0) * MET.tai +
      (acc.stretch ?? 0) * MET.stretch;
  return {
    id: at,
    kind,
    level: kind === 'tai' ? 'tai' : level,
    kit: [...kit],
    sec: Math.round(sec),
    mm: +(met / 60).toFixed(1),
    str: kind === 'power' && (acc.main ?? 0) >= planMain / 2,
    bal: (acc.tai ?? 0) >= 60,
    aer: Math.round((acc.tai ?? 0) / 60),
    full: !!full,
    feel: 0,
    u: at,
    ...(ex ? { ex } : {}),
  };
}
export const walkOf = (at, min, now) => ({
  id: at,
  kind: 'walk',
  level: 'walk',
  kit: [],
  sec: min * 60,
  mm: min * MET.walk,
  str: false,
  bal: false,
  aer: min,
  full: true,
  feel: 0,
  u: now,
});

const num = (x, lo, hi) => typeof x === 'number' && x >= lo && x <= hi;
/** Упражненията от тренировката, за да може да се повтори: n минути, m силова или Тай Чи част, s леките движения. */
const cleanEx = (x) => {
  const id = (v) => typeof v === 'string' && /^[A-Za-z]{2,30}$/.test(v);
  return x &&
    [15, 18, 20].includes(x.n) &&
    Array.isArray(x.m) &&
    x.m.length &&
    x.m.length < 9 &&
    x.m.every(id) &&
    x.s &&
    ['shoulders', 'trunk', 'qi', 'shift', 'step'].every((k) => id(x.s[k]))
    ? {
        n: x.n,
        m: [...x.m],
        s: { shoulders: x.s.shoulders, trunk: x.s.trunk, qi: x.s.qi, shift: x.s.shift, step: x.s.step },
      }
    : null;
};
const KNOWN = 'id kind level kit sec mm str bal aer full feel u ex del'.split(' ');
/** Проверява познатите полета: записите идват от диск или от Drive. Непознатите минават непроменени. */
export function clean(e) {
  if (typeof e === 'number')
    return {
      id: e,
      kind: 'power',
      level: 'mid',
      kit: [],
      sec: 0,
      mm: 0,
      str: true,
      bal: false,
      aer: 0,
      full: true,
      feel: 0,
      u: e,
    }; // дневник от версия 1.0 и 1.1: само момент
  if (!e || !num(e.id, 1, 1e14) || !num(e.u, 1, 1e14)) return null;
  if (e.del) return { id: e.id, u: e.u, del: true };
  if (!['power', 'tai', 'walk'].includes(e.kind) || !num(e.sec, 0, 36000) || !num(e.mm, 0, 6000)) return null;
  const ex = e.kind === 'walk' ? null : cleanEx(e.ex);
  return {
    ...extra(e, KNOWN),
    id: e.id,
    kind: e.kind,
    level: ['easy', 'mid', 'tai', 'walk'].includes(e.level) ? e.level : 'mid',
    kit: Array.isArray(e.kit) ? e.kit.filter((k) => ['chair', 'db', 'bench'].includes(k)) : [],
    sec: e.sec,
    mm: e.mm,
    str: !!e.str,
    bal: !!e.bal,
    aer: num(e.aer, 0, 600) ? e.aer : 0,
    full: !!e.full,
    feel: [1, 2, 3].includes(e.feel) ? e.feel : 0,
    u: e.u,
    ...(ex ? { ex } : {}),
  };
}
/** Обединява два дневника: за всеки запис остава по-новата промяна; изтритото остава изтрито. */
export function merge(a, b) {
  const m = new Map();
  for (const x of [...a, ...b]) {
    const e = clean(x);
    if (!e) continue;
    const o = m.get(e.id);
    if (!o || e.u > o.u || (e.u === o.u && (e.del || (e.ex && !o.ex && !o.del)))) m.set(e.id, e);
  }
  return [...m.values()].sort((x, y) => x.id - y.id);
}
export const live = (log) => log.filter((e) => !e.del);
export const dayOf = (t) => {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};
export const addDays = (t, n) => {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n).getTime();
};
export const weekOf = (t) => addDays(t, -((new Date(t).getDay() + 6) % 7));
export function week(log, t) {
  const a = weekOf(t),
    z = addDays(a, 7),
    items = live(log).filter((e) => e.id >= a && e.id < z),
    days = (f) => [...new Set(items.filter(f).map((e) => dayOf(e.id)))].sort((x, y) => x - y);
  const pow = days((e) => e.str);
  return {
    start: a,
    items,
    power: pow.length,
    balance: days((e) => e.bal).length,
    minutes: items.reduce((s, e) => s + e.aer, 0),
    mm: items.reduce((s, e) => s + e.mm, 0),
    sec: items.reduce((s, e) => s + e.sec, 0),
    close: pow.some((d, i) => i && addDays(pow[i - 1], 1) === d),
    hard: items.filter((e) => e.kind === 'power' && e.feel === 3).length,
  };
}
const list = (a) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' и ' + a.at(-1) : a[0]);
/** Оценка: state = ok | near | low; text за човека. past: седмицата е минала. */
export function assess(w, past) {
  const p = Math.max(0, GOAL.power - w.power),
    b = Math.max(0, GOAL.balance - w.balance),
    m = Math.max(0, GOAL.minutes - w.minutes),
    miss = [];
  if (p) miss.push(p === 1 ? 'една силова тренировка' : `${p} силови тренировки`);
  if (b > p) miss.push(b - p === 1 ? 'един ден с Тай Чи' : `${b - p} дни с Тай Чи`);
  if (m) miss.push(`${m} минути ходене или Тай Чи`);
  const state = !miss.length ? 'ok' : !p && !b ? 'near' : 'low',
    verb = past ? 'Не достигнаха:' : 'Трябват още:';
  const text = !w.items.length
    ? past
      ? 'Няма записани тренировки.'
      : 'Още няма записани тренировки тази седмица.'
    : state === 'ok'
      ? 'Достатъчно. Покрихте препоръките за седмицата.'
      : state === 'near'
        ? `Силата и равновесието са достатъчни. ${verb} ${miss[0]}.`
        : past
          ? `Не беше достатъчно. ${verb} ${list(miss)}.`
          : `Още не е достатъчно. ${verb} ${list(miss)}.`;
  const tips = [];
  if (w.close) tips.push('Имахте силови тренировки в два поредни дни. Оставяйте поне един ден между тях.');
  if (w.hard >= 2) tips.push('Два или повече пъти ви беше трудно. Изберете леко натоварване.');
  return { state, text, tips };
}
/** Какво е подходящо днес. */
export function suggest(log, now) {
  const t = dayOf(now),
    on = (d) => live(log).some((e) => e.kind === 'power' && e.str && dayOf(e.id) === d),
    w = week(log, now);
  if (on(t))
    return {
      kind: 'tai',
      text: 'Днес вече направихте силова тренировка. Ако искате още, изберете леката Тай Чи програма.',
    };
  if (on(addDays(t, -1)))
    return {
      kind: 'tai',
      text: 'Вчера беше силова тренировка. Днес мускулите почиват, затова е ред на леката Тай Чи програма.',
    };
  if (w.power >= 3)
    return { kind: 'tai', text: 'Имате три силови тренировки тази седмица. Днес е ред на леката Тай Чи програма.' };
  return { kind: 'power', text: 'Днес е подходящ ден за силова тренировка.' };
}

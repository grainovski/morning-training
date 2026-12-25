// Тегло, височина, ИТМ, кръвно, крачки и сън. Чисти функции; показват числа, не поставят диагнози.
import { extra } from './keep.js';
const HEALTH = 'kg bp steps sleep sleepAt at cm cmAt'.split(' '),
  AIR = ['nights', 'at'];
const ok = (x, lo, hi) => typeof x === 'number' && x >= lo && x <= hi,
  YMD = /^\d{4}-\d\d-\d\d$/;
export const okKg = (x) => ok(x, 35, 250),
  okCm = (x) => ok(x, 120, 230);
export const empty = () => ({ kg: [], bp: [], steps: {}, sleep: [], sleepAt: 0, at: 0 });
/** kg: [[време, кг]], bp: [[време, горно, долно, пулс]], steps: { 'ГГГГ-ММ-ДД': брой }, sleep: [[дата, минути сън, дълбок, лек, REM, оценка]]. */
export function cleanHealth(h) {
  const o = { ...extra(h, HEALTH), ...empty() };
  if (!h || typeof h !== 'object') return o;
  const t = (x) => ok(x, 1e11, 1e14);
  for (const r of Array.isArray(h.kg) ? h.kg : [])
    if (Array.isArray(r) && t(r[0]) && okKg(r[1])) o.kg.push([r[0], r[1]]);
  for (const r of Array.isArray(h.bp) ? h.bp : [])
    if (Array.isArray(r) && t(r[0]) && ok(r[1], 50, 300) && ok(r[2], 30, 200))
      o.bp.push([r[0], r[1], r[2], ok(r[3], 25, 250) ? r[3] : 0]);
  for (const [d, n] of Object.entries(h.steps ?? {})) if (YMD.test(d) && ok(n, 0, 200000)) o.steps[d] = Math.round(n);
  for (const r of Array.isArray(h.sleep) ? h.sleep : [])
    if (Array.isArray(r) && YMD.test(r[0]) && ok(r[1], 1, 1440))
      o.sleep.push([
        r[0],
        Math.round(r[1]),
        ...[2, 3, 4].map((i) => (ok(r[i], 0, 1440) ? Math.round(r[i]) : 0)),
        ok(r[5], 1, 100) ? Math.round(r[5]) : 0,
      ]);
  o.sleepAt = ok(h.sleepAt, 0, 1e14) ? h.sleepAt : 0;
  o.at = ok(h.at, 0, 1e14) ? h.at : 0;
  return o;
}
const uniq = (a) => [...new Map(a.map((r) => [r[0], r])).values()].sort((x, y) => (x[0] < y[0] ? -1 : 1)).slice(-400);
/** b е по-новото четене. */
export function mergeHealth(a, b) {
  const x = cleanHealth(a),
    y = cleanHealth(b),
    n = y.at >= x.at ? [x, y] : [y, x],
    steps = { ...n[0].steps, ...n[1].steps };
  return {
    ...extra(n[0], HEALTH),
    ...extra(n[1], HEALTH),
    kg: uniq([...n[0].kg, ...n[1].kg]),
    bp: uniq([...n[0].bp, ...n[1].bp]),
    steps: Object.fromEntries(Object.entries(steps).sort().slice(-400)),
    sleep: uniq([...n[0].sleep, ...n[1].sleep]),
    sleepAt: Math.max(x.sleepAt, y.sleepAt),
    at: n[1].at,
  };
}
/** myAir: нощите с апарата, [[дата, минути, AHI, теч л/мин, оценка]]; непознатото е null. */
export function cleanAir(a) {
  const n = (x, hi) => (ok(x, 0, hi) ? x : null);
  return {
    ...extra(a, AIR),
    nights: (Array.isArray(a?.nights) ? a.nights : [])
      .filter((r) => Array.isArray(r) && YMD.test(r[0]) && ok(r[1], 1, 1440))
      .map((r) => [r[0], Math.round(r[1]), n(r[2], 200), n(r[3], 300), n(r[4], 100)]),
    at: ok(a?.at, 0, 1e14) ? a.at : 0,
  };
}
export function mergeAir(a, b) {
  const x = cleanAir(a),
    y = cleanAir(b),
    n = y.at >= x.at ? [x, y] : [y, x];
  return {
    ...extra(n[0], AIR),
    ...extra(n[1], AIR),
    nights: uniq([...n[0].nights, ...n[1].nights]),
    at: n[1].at,
  };
}
/** Последната нощ и средните за последните 7 нощи с апарата от последните 14 дни. */
export function airNow(a, now) {
  const from = new Date(now - 14 * 864e5).toISOString().slice(0, 10),
    v = a.nights.filter((r) => r[0] >= from).slice(-7),
    avg = (i) => {
      const w = v.map((r) => r[i]).filter((q) => q !== null);
      return w.length ? w.reduce((p, q) => p + q, 0) / w.length : null;
    };
  return v.length
    ? {
        last: v.at(-1),
        n: v.length,
        min: Math.round(avg(1)),
        ahi: avg(2) === null ? null : Math.round(avg(2) * 10) / 10,
      }
    : null;
}
export const bmi = (kg, cm) => (kg && cm ? Math.round((kg / (cm / 100) ** 2) * 10) / 10 : null);
/** Скалата на СЗО за възрастни. */
export const bmiText = (b) =>
  b < 18.5
    ? 'под нормата по скалата на СЗО (под 18,5)'
    : b < 25
      ? 'в нормата по скалата на СЗО (18,5 до 24,9)'
      : b < 30
        ? 'наднормено тегло по скалата на СЗО (25 до 29,9)'
        : 'затлъстяване по скалата на СЗО (30 и повече)';
/** Промяна на теглото спрямо измерването отпреди поне 25 дни. */
export function kgChange(h) {
  const l = h.kg.at(-1);
  if (!l) return null;
  const o = h.kg.filter((r) => r[0] <= l[0] - 25 * 864e5 && r[0] >= l[0] - 60 * 864e5).at(-1);
  return o ? { diff: Math.round((l[1] - o[1]) * 10) / 10, days: Math.round((l[0] - o[0]) / 864e5) } : null;
}
/** Средни крачки за последните 7 пълни дни с данни; днешният ден още тече. */
export function stepsAvg(h, today) {
  const v = Object.entries(h.steps)
    .filter(([d]) => d < today)
    .sort()
    .slice(-7)
    .map((x) => x[1]);
  return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null;
}
/** Последната нощ и средното за последните 7 нощи с данни от последните 14 дни; без записи от последните две седмици е null. */
export function sleepNow(h, now) {
  const from = new Date(now - 14 * 864e5).toISOString().slice(0, 10),
    v = h.sleep.filter((r) => r[0] >= from).slice(-7);
  return v.length ? { last: v.at(-1), avg: Math.round(v.reduce((a, r) => a + r[1], 0) / v.length), n: v.length } : null;
}
/** Предпазлива бележка: последното измерване от последните 7 дни е 160/100 или повече. */
export const bpHigh = (h, now) => {
  const l = h.bp.at(-1);
  return !!l && now - l[0] < 7 * 864e5 && (l[1] >= 160 || l[2] >= 100);
};

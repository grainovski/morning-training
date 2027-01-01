// Седмична програма: кой ден каква тренировка. Чисти функции.
import { extra } from './keep.js';
const KNOWN = 'days time minutes walk u'.split(' ');
export const KINDS = ['power', 'tai', 'walk', 'rest'];
const DEF = { days: ['power', 'tai', 'power', 'tai', 'power', 'tai', 'rest'], time: '07:30', minutes: 15, walk: 20 };
/** Приема само познати стойности; null = още няма програма. u = кога е променена. */
export function cleanProgram(p) {
  if (
    !p ||
    !Array.isArray(p.days) ||
    p.days.length !== 7 ||
    !p.days.every((d) => KINDS.includes(d)) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(p.time)
  )
    return null;
  return {
    ...extra(p, KNOWN),
    days: [...p.days],
    time: p.time,
    minutes: [15, 18, 20].includes(p.minutes) ? p.minutes : 15,
    walk: [0, 20, 30, 45].includes(p.walk) ? p.walk : 0,
    u: Number.isFinite(p.u) ? p.u : 0,
  };
}
export const fresh = () => cleanProgram(DEF);
/** Какво дава програмата за една седмица. Минутите Тай Чи: около 2 в силовия ден, 12/14/16 в лекия. */
export function outcome(p) {
  const n = (k) => p.days.filter((d) => d === k).length,
    tai = { 15: 12, 18: 14, 20: 16 }[p.minutes];
  return {
    power: n('power'),
    balance: n('power') + n('tai'),
    minutes: n('power') * 2 + n('tai') * tai + n('walk') * 30 + (n('power') + n('tai')) * p.walk,
    close: p.days.some((d, i) => d === 'power' && p.days[(i + 1) % 7] === 'power'),
  };
}
const TITLE = { power: 'Силова тренировка', tai: 'Лека Тай Чи програма', walk: 'Разходка' };
const LEAD = 10; // минути преди началния час
const pad = (n) => String(n).padStart(2, '0');
export const ymd = (t) => {
    const d = new Date(t);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  },
  hm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
/**
 * Какво да напомня телефонът: за всеки ден от седмицата (от понеделник) заглавие и текст или null.
 * only са запазените повторения: за своя ден те заместват програмата.
 */
export function reminders(p, reps = []) {
  const at = `Начало в ${p.time}`;
  return {
    time: p.time,
    lead: LEAD,
    week: p.days.map((k) =>
      k === 'rest'
        ? null
        : [
            `${TITLE[k]}, ${k === 'walk' ? 30 : p.minutes} мин`,
            k !== 'walk' && p.walk ? `${at}, после ${p.walk} минути разходка` : at,
          ],
    ),
    only: Object.fromEntries(
      reps.filter((r) => !r.del).map((r) => [r.day, [`${TITLE[r.kind]}, ${r.minutes} мин`, `${at}. Повторение`]]),
    ),
  };
}

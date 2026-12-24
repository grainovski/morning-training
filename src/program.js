// Седмична програма: кой ден каква тренировка. Чисти функции.
export const KINDS = ['power', 'tai', 'walk', 'rest'];
const DEF = { days: ['power', 'tai', 'power', 'tai', 'power', 'tai', 'rest'], time: '07:30', minutes: 15, walk: 20 };
/** Приема само познати стойности; null = още няма програма. u = кога е променена. */
export function cleanProgram(p) {
  if (!p || !Array.isArray(p.days) || p.days.length !== 7 || !p.days.every((d) => KINDS.includes(d)) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(p.time)) return null;
  return { days: [...p.days], time: p.time, minutes: [15, 18, 20].includes(p.minutes) ? p.minutes : 15, walk: [0, 20, 30, 45].includes(p.walk) ? p.walk : 0, u: Number.isFinite(p.u) ? p.u : 0 };
}
export const fresh = () => cleanProgram(DEF);
/** Какво дава програмата за една седмица. Минутите Тай Чи: около 2 в силовия ден, 12/14/16 в лекия. */
export function outcome(p) {
  const n = (k) => p.days.filter((d) => d === k).length, tai = { 15: 12, 18: 14, 20: 16 }[p.minutes];
  return { power: n('power'), balance: n('power') + n('tai'), minutes: n('power') * 2 + n('tai') * tai + n('walk') * 30 + (n('power') + n('tai')) * p.walk, close: p.days.some((d, i) => d === 'power' && p.days[(i + 1) % 7] === 'power') };
}
const TITLE = { power: 'Силова тренировка', tai: 'Лека Тай Чи програма', walk: 'Разходка' }, BY = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
const pad = (n) => String(n).padStart(2, '0'), local = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
/** Записите за календара: по един повтарящ се за всеки ден от седмицата, който има тренировка. */
export function events(p, now, zone, url) {
  const [h, m] = p.time.split(':').map(Number);
  return p.days.flatMap((k, i) => {
    if (k === 'rest') return []; const t = new Date(now), d = new Date(t.getFullYear(), t.getMonth(), t.getDate() + (i - (t.getDay() + 6) % 7 + 7) % 7, h, m); if (d.getTime() <= now) d.setDate(d.getDate() + 7);
    const mins = k === 'walk' ? 30 : p.minutes, end = new Date(d.getTime() + mins * 60000), extra = k !== 'walk' && p.walk ? `, после ${p.walk} минути разходка` : '';
    return [{ summary: `${TITLE[k]}, ${mins} мин`, description: `${TITLE[k]}, ${mins} минути${extra}.\n${url}`, start: { dateTime: local(d), timeZone: zone }, end: { dateTime: local(end), timeZone: zone }, recurrence: [`RRULE:FREQ=WEEKLY;BYDAY=${BY[i]}`], reminders: { useDefault: false, overrides: [{ method: 'popup', minutes: 10 }] }, extendedProperties: { private: { mtDay: BY[i], mtSig: [k, p.time, mins, p.walk, zone].join('|') } } }];
  });
}
/** Разлика между календара и програмата: само нужните промени, без дублиране. */
export function diff(existing, wanted) {
  const put = [], del = [], add = [], seen = new Map();
  for (const e of existing) { const d = e.extendedProperties?.private?.mtDay; if (!d) continue; const w = wanted.find((x) => x.extendedProperties.private.mtDay === d); if (!w || seen.has(d)) del.push(e.id); else { seen.set(d, 1); if (e.extendedProperties.private.mtSig !== w.extendedProperties.private.mtSig) put.push([e.id, w]); } }
  for (const w of wanted) if (!seen.has(w.extendedProperties.private.mtDay)) add.push(w);
  return { put, del, add };
}

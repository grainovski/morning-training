// Седмична програма и Google Calendar
import * as J from './log.js';
import * as W from './program.js';
import * as R from './repeat.js';
import * as cloud from './cloud.js';
import { $, el, st, store, today, user } from './state.js';
import { go } from './nav.js';
import { drawHome } from './home.js';
import { ddmm, repName, unrepeat, wday } from './done.js';
import { SITE, busy, sync, syncSoon, why } from './sync.js';

const DAYNAME = ['Понеделник', 'Вторник', 'Сряда', 'Четвъртък', 'Петък', 'Събота', 'Неделя'],
  PK = { power: 'Силова', tai: 'Лека Тай Чи', walk: 'Разходка, 30 мин', rest: 'Почивка' };
export const goals = (box, w) =>
  box.replaceChildren(
    ...[
      ['Дни със сила', w.power, J.GOAL.power, ''],
      ['Дни с равновесие', w.balance, J.GOAL.balance, ''],
      ['Ходене и Тай Чи', w.minutes, J.GOAL.minutes, ' мин'],
    ].map(([n, v, g, u]) => {
      const d = el('div', 'goal' + (v >= g ? ' ok' : '')),
        r = el('div');
      r.append(el('span', '', n), el('b', '', `${v} от ${g}${u}`));
      const i = el('i');
      i.style.setProperty('--p', `${Math.min(100, (100 * v) / g)}%`);
      d.append(r, i);
      return d;
    }),
  );
export function setProg(o) {
  calNote = '';
  const p = W.cleanProgram({ ...st.prog, ...o, u: Date.now() });
  if (!p) return;
  st.prog = p;
  st.minutes = p.minutes;
  store.set('minutes', p.minutes);
  store.set('prog', p);
  store.set('dirty', true);
  st.kind = today().kind;
  drawProg();
  drawHome();
  syncSoon();
}
export function openProg() {
  calNote = $('repcal').textContent = '';
  if (!st.prog) setProg(W.fresh());
  drawProg();
  go('prog');
}
export let calNote = '',
  calBusy = false;
export function drawProg() {
  const p = st.prog,
    o = W.outcome(p);
  $('pdays').replaceChildren(
    ...DAYNAME.map((n, i) => {
      const f = el('div', 'fld'),
        l = el('label', '', n),
        s = el('select');
      l.htmlFor = s.id = 'pd' + i;
      for (const k of W.KINDS) {
        const x = el('option', '', PK[k]);
        x.value = k;
        s.append(x);
      }
      s.value = p.days[i];
      s.onchange = () => {
        setProg({ days: p.days.map((d, j) => (j === i ? s.value : d)) });
        $('pd' + i).focus();
      };
      f.append(l, s);
      return f;
    }),
  );
  $('ptime').value = p.time;
  $('pmin').value = p.minutes;
  $('pwalk').value = p.walk;
  const full = o.power >= J.GOAL.power && o.balance >= J.GOAL.balance,
    all = full && o.minutes >= J.GOAL.minutes;
  $('pverdict').textContent = all
    ? 'Програмата покрива препоръките за седмицата.'
    : full
      ? 'Силата и равновесието са покрити. Трябва още ходене.'
      : 'Програмата още не покрива препоръките.';
  $('ptip').textContent = o.close ? 'Има силови тренировки в два поредни дни. Оставете поне един ден между тях.' : '';
  goals($('pgoals'), o);
  const soon = st.reps.filter((r) => !r.del && r.day >= R.ymd(Date.now()));
  $('repcard').hidden = !soon.length && !$('repcal').textContent;
  $('replist').replaceChildren(
    ...soon.map((r) => {
      const f = el('div', 'fld'),
        b = el('button', 'sub', 'Отмени');
      b.setAttribute('aria-label', `Отмени повторението за ${ddmm(r.day)}`);
      b.onclick = () =>
        unrepeat(r, (t) => {
          $('repcal').textContent = t;
        });
      f.append(el('span', '', `${wday(r.day)}, ${ddmm(r.day)}: ${repName(r)}`), b);
      return f;
    }),
  );
  $('calcard').hidden = !user;
  if (!user) return;
  const on = !!st.cal?.id,
    same = on && st.cal.u >= R.calStamp(p, st.reps);
  $('calmsg').textContent = calBusy
    ? 'Записване в календара…'
    : calNote ||
      (!on
        ? 'Тренировките ще се появят в отделен календар „Сутрешна тренировка“ с напомняне 10 минути по-рано. Приложението не вижда другите ви календари.'
        : same
          ? 'Календарът отговаря на програмата.'
          : 'Програмата е променена, но календарът още не е.');
  $('calgo').textContent = on ? 'Обнови календара' : 'Запиши в Google Calendar';
  $('calgo').disabled = calBusy;
  $('caloff').hidden = !on || calBusy;
}
/** Вход с нужния достъп; отказва, ако човекът избере друг профил. */
export async function ensure(scope) {
  if (cloud.hasToken(scope)) return;
  await cloud.signIn(user.email, scope);
  if ((await cloud.me()).sub !== user.sub) {
    cloud.forget();
    throw new Error('other');
  }
}
export async function toCalendar(off) {
  if (calBusy) return;
  calBusy = true;
  calNote = '';
  drawProg();
  try {
    await ensure(cloud.CAL);
    await busy;
    await sync(); // първо последното състояние от другите устройства, за да не се създаде втори календар

    if (off) {
      await cloud.dropCalendar(st.cal.id);
      st.cal = { id: '', u: 0, at: Date.now() };
      calNote = 'Календарът на приложението е махнат.';
    } else {
      const p = st.prog,
        stamp = R.calStamp(p, st.reps),
        reps = st.reps.filter((r) => !r.del && R.differs(r, p)),
        zone = Intl.DateTimeFormat().resolvedOptions().timeZone,
        id = await cloud.calendar(st.cal?.id, zone, (have) =>
          W.diff(
            have,
            W.events(p, Date.now(), zone, cloud.native ? SITE : location.origin + location.pathname, reps, have),
          ),
        );
      st.cal = { id, u: stamp, at: Date.now() };
      calNote = 'Готово. Тренировките са в календар „Сутрешна тренировка“.';
    }
    store.set('cal', st.cal);
    store.set('dirty', true);
    syncSoon();
  } catch (e) {
    calNote =
      e.status === 403
        ? 'Google отказа достъп до календара. Проверете дали Google Calendar API е включен в проекта.'
        : why(e);
  } finally {
    calBusy = false;
    drawProg();
  }
}

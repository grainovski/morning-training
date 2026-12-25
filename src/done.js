// Край на тренировката и повторение следващата седмица
import * as J from './log.js';
import * as R from './repeat.js';
import { $, st, store, today, user } from './state.js';
import { awake, band, beep, say } from './voice.js';
import { ask, go, press } from './nav.js';
import { drawHome } from './home.js';
import { dropRep } from './setup.js';
import { spent } from './player.js';
import { drawLog } from './diary.js';
import { calNote, drawProg, toCalendar } from './week.js';
import { syncSoon } from './sync.js';

export const mins = (sec) => Math.max(1, Math.round(sec / 60)),
  KIND = { power: 'Силова тренировка', tai: 'Лека Тай Чи програма', walk: 'Разходка' },
  LVL = { easy: 'леко', mid: 'умерено' },
  FEEL = ['', 'беше лесно', 'беше точно', 'беше трудно'];
export const kcalText = (mm) => {
  const k = J.kcalOf(mm, st.kg);
  return k ? `около ${k} ккал` : '';
};
export function saveLog(entries) {
  st.log = J.merge(st.log, entries);
  const ok = store.set('log', st.log);
  store.set('dirty', true);
  return ok;
}
export function finish(full = true) {
  st.playing = false;
  band?.stop(full ? 1.6 : 0.4);
  awake(false);
  if (full) {
    beep(784, 0.2);
    setTimeout(() => beep(1046, 0.4), 200);
    say('Браво! Тренировката приключи.');
  }
  const plan = st.tl.filter((t) => J.catOf(t.part, st.kind) === 'main').reduce((a, t) => a + t.prep + t.work, 0),
    secs = spent();
  st.done =
    secs >= J.MIN_SEC
      ? J.entryOf({
          at: st.at,
          kind: st.kind,
          level: st.level,
          kit: st.kind === 'tai' ? [] : st.kit,
          acc: st.acc,
          planMain: plan,
          full,
          ex: { n: st.minutes, m: [...st.main], s: { ...st.soft } },
        })
      : null;
  st.saved = st.done ? saveLog([st.done]) : true;
  if (st.saved) store.del('run');
  if (st.kind === 'tai') store.set('recentTai', st.main);
  else {
    store.set('recent', st.main);
    store.set('recentSoft', Object.values(st.soft));
  }
  $('donehead').textContent = full ? 'Браво! Тренировката приключи.' : 'Спряхте по-рано. И това се брои.';
  repNote = '';
  dropRep();
  drawDone();
  st.kind = today().kind;
  drawHome();
  go('done');
  syncSoon();
}
export function drawDone() {
  const e = st.done;
  $('donesum').textContent = !e
    ? 'Тренировката беше под 3 минути и не е записана в дневника.'
    : !st.saved
      ? 'Дневникът не можа да се запише на това устройство.'
      : `Записано в дневника: ${[`${mins(e.sec)} мин`, LVL[e.level], kcalText(e.mm)].filter(Boolean).join(', ')}.`;
  $('donelater').textContent = st.later;
  drawRep();
  $('kgblock').hidden = !!st.kg || !e;
  for (const b of document.querySelectorAll('[data-feel]')) {
    press(b, e?.feel === +b.dataset.feel);
    b.disabled = !e;
  }
  $('doneweek').textContent = J.assess(J.week(st.log, Date.now())).text;
}

// ───────── Повторение следващата седмица ─────────
let repNote = '';
export const WD = ['неделя', 'понеделник', 'вторник', 'сряда', 'четвъртък', 'петък', 'събота'],
  ddmm = (d) => `${d.slice(8)}.${d.slice(5, 7)}`,
  wday = (d) => WD[new Date(d + 'T12:00').getDay()],
  repName = (r) => `${KIND[r.kind]}, ${r.minutes} мин`;
/** Запазеното повторение на този запис, ако има. */
export const repBy = (e, now = Date.now()) => {
  const r = R.repOn(st.reps, R.nextWeek(e.id, now));
  return r?.src === e.id ? r : null;
};
function drawRep() {
  const e = st.done,
    r = e && R.repOf(e, Date.now());
  $('repblock').hidden = !r;
  if (!r) return;
  const has = repBy(e);
  $('repgo').textContent = has ? 'Отмени повторението' : 'Повтори тренировката следващата седмица';
  $('repmsg').textContent =
    repNote || (has ? '' : `Същите упражнения, време и натоварване в ${wday(r.day)}, ${ddmm(r.day)}.`);
}
function saveRep(r) {
  st.reps = R.mergeReps(st.reps, [r], Date.now());
  store.set('reps', st.reps);
  store.set('dirty', true);
  st.kind = today().kind;
}
/** Обновява екраните, а календара само ако в него нещо се променя. show получава кратко съобщение. */
async function afterRep(r, text, show) {
  const put = (t) => {
    repNote = t;
    show(t);
    drawHome();
    drawRep();
    if (!$('log').hidden) drawLog();
    if (!$('prog').hidden) drawProg();
  };
  const cal = user && st.cal?.id && st.prog && R.differs(r, st.prog);
  put(cal ? `${text} Обновяване на календара…` : text);
  if (cal) {
    await toCalendar(false);
    put(
      `${text} ${st.cal.u >= R.calStamp(st.prog, st.reps) ? 'И календарът е обновен.' : `Календарът още не е обновен: ${calNote}`}`,
    );
  } else syncSoon();
}
export function repeat(e, show) {
  const now = Date.now(),
    r = R.repOf(e, now);
  if (!r) return;
  const old = R.repOn(st.reps, r.day),
    save = () => {
      const plan = R.planned(st.prog, r.day),
        other =
          plan && plan !== r.kind
            ? ` По програма тогава е ${{ power: 'силова тренировка', tai: 'лека Тай Чи', walk: 'разходка', rest: 'почивка' }[plan]}; промяната е само за този ден.`
            : '',
        near = R.tight(r, st.prog, st.reps, st.log)
          ? ' Има силова тренировка и в съседен ден, а мускулите имат нужда от почивка между тях.'
          : '';
      saveRep(r);
      afterRep(r, `Запазена за ${wday(r.day)}, ${ddmm(r.day)}.${other}${near}`, show);
    };
  if (old && old.src !== r.src)
    ask(`За ${ddmm(r.day)} вече е запазена друга тренировка: ${repName(old)}. Да я заменя ли?`, save, 'Замени');
  else save();
}
export function unrepeat(r, show) {
  saveRep({ ...r, u: Date.now(), del: true });
  afterRep(r, `Повторението за ${ddmm(r.day)} е отменено.`, show);
}

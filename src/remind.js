// Напомняния на телефона. Показва ги приложението за Android, и когато е затворено; в браузъра ги няма.
import * as W from './program.js';
import { $, st, store } from './state.js';
import { ddmm, wday } from './days.js';

const phone = window.AndroidApp?.remind ? window.AndroidApp : null;
let sent = null,
  next = 0;
/** Дава на телефона програмата и запазените повторения, ако нещо се е променило. */
export function arm() {
  if (!phone) return;
  const plan = st.remind && st.prog ? JSON.stringify(W.reminders(st.prog, st.reps)) : '';
  if (plan !== sent || (next && next <= Date.now())) next = phone.remind((sent = plan));
  drawRemind();
}
export function drawRemind() {
  $('remcard').hidden = !phone;
  if (!phone) return;
  const ok = phone.canNotify(),
    d = new Date(next);
  $('remmsg').textContent = !st.remind
    ? 'Телефонът ще ви напомня 10 минути преди началния час в дните с тренировка или разходка.'
    : !ok
      ? 'Известията на приложението са спрени, затова напомнянията няма да се виждат.'
      : next
        ? `Включени са. Следващото: ${wday(W.ymd(next))}, ${ddmm(W.ymd(next))}, ${W.hm(d)} ч.`
        : 'Включени са, но в програмата няма дни с тренировка.';
  $('remgo').textContent = st.remind ? 'Разреши известията' : 'Включи напомнянията';
  $('remgo').hidden = st.remind && ok;
  $('remoff').hidden = !st.remind;
}
export function setRemind(on) {
  st.remind = on;
  store.set('remind', on);
  arm();
  if (on && !phone.canNotify()) phone.askNotify();
}
/** При първото отваряне след календара напомнянията вече са включени и трябва само разрешение; пита се веднъж. */
export function firstAsk() {
  if (!phone || !st.remind || !st.prog || store.get('remind', null) !== null) return;
  store.set('remind', true);
  if (!phone.canNotify()) phone.askNotify();
}

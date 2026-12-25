// Смяна на екраните и въпросът с два бутона
import { $ } from './state.js';
import { drawHome } from './home.js';
import { dropRep } from './setup.js';
import { drawLog } from './diary.js';
import { drawBody } from './health.js';
import { openProg } from './week.js';

const TABS = ['home', 'log', 'prog', 'vitals'];
export const go = (id) => {
  for (const s of ['login', 'home', 'setup', 'plan', 'player', 'done', 'log', 'prog', 'vitals', 'about'])
    $(s).hidden = s !== id;
  document.body.dataset.screen = id;
  $('nav').hidden = !TABS.includes(id);
  document.body.toggleAttribute('data-nav', TABS.includes(id));
  for (const b of document.querySelectorAll('#nav [data-go]'))
    if (b.dataset.go === id) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  scrollTo(0, 0);
};
/** Отваря раздел от менюто с пресни данни. */
export function tab(id) {
  dropRep();
  if (id === 'home') drawHome();
  if (id === 'log') {
    $('walkmsg').textContent = $('histmsg').textContent = '';
    drawLog();
  }
  if (id === 'prog') return openProg();
  if (id === 'vitals') {
    $('kg2err').textContent = $('wmsg').textContent = $('airmsg').textContent = '';
    drawBody();
  }
  go(id);
}
export const press = (b, on) => b.setAttribute('aria-pressed', on);
/** good: предложение, а не изтриване. other: [надпис, действие] за втория бутон вместо отказ. */
export function ask(text, yes, label = 'Изтрий', good = false, other = null) {
  $('askyes').textContent = label;
  $('askyes').className = good ? 'go' : 'sub';
  $('askno').className = good ? 'sub' : 'go';
  $('askno').textContent = other?.[0] ?? (good ? 'Не сега' : 'Откажи');
  $('asktext').textContent = text;
  $('ask').hidden = false;
  $('askyes').onclick = () => {
    $('ask').hidden = true;
    yes();
  };
  $('askno').onclick = () => {
    $('ask').hidden = true;
    other?.[1]();
  };
  $(good ? 'askyes' : 'askno').focus();
}

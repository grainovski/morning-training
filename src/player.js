// Изпълнение на тренировката, включително след прекъсване
import { INFO } from './info.js';
import { total } from './plan.js';
import * as J from './log.js';
import * as R from './repeat.js';
import * as Ch from './cheer.js';
import { $, S, el, st, store } from './state.js';
import { audio, awake, beep, cheer, hush, say, tune } from './voice.js';
import { clock, redraw, rewind, setFlip, showEx } from './stage.js';
import { ask, go } from './nav.js';
import { useRep } from './setup.js';
import { drawDone, finish, mins } from './done.js';
import { dm, pad } from './diary.js';

export const step = () => st.tl[st.i],
  fmt = (s) => {
    s = Math.max(0, Math.ceil(s));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };
export function preview(id) {
  st.mode = 'preview';
  st.playing = false;
  st.paused = false;
  setFlip(false);
  go('player');
  showEx(id);
  fillInfo(id);
  $('phase').textContent = 'Преглед';
  $('count').textContent = '';
  $('unit').textContent = '';
  document.body.dataset.mode = 'preview';
  $('bar').style.width = 0;
  $('left').textContent = '';
  $('next').textContent = '';
  $('player').dataset.phase = 'preview';
}
/** from: прекъсната тренировка { at, i, acc }, която продължава. */
export function start(from) {
  st.mode = 'run';
  st.acc = from?.acc ?? { warm: 0, main: 0, tai: 0, stretch: 0 };
  st.at = from?.at ?? Date.now();
  document.body.dataset.mode = 'run';
  st.i = from?.i ?? 0;
  st.later = '';
  st.playing = true;
  go('player');
  awake(true);
  st.paused = false;
  try {
    audio();
  } catch {
    /* няма звук */
  }
  enter();
}
export const spent = (acc = st.acc) => Object.values(acc).reduce((a, b) => a + b, 0);
/** Върви ли тренировка на екрана: тогава нищо друго не бива да го сменя. */
export const training = () => st.mode === 'run' && st.playing && !$('player').hidden;
/** Съобщение, което чака края на тренировката. */
export function later(text) {
  st.later = text;
  if (!$('done').hidden) drawDone();
}

// ───────── Прекъсната тренировка: пази се на устройството, докато не бъде записана ─────────
let runAt = 0;
function saveRun() {
  runAt = spent();
  const { at, kind, level, kit, minutes, main, soft, i, acc } = st;
  store.set('run', { at, kind, level, kit, minutes, main, soft, i, acc, t: Date.now() });
}
/** Пита за тренировка, която телефонът или браузърът е затворил по средата. */
export function offerRun() {
  const x = store.get('run', null);
  if (!x || !S || !$('ask').hidden || training()) return;
  const p = R.cleanRep({ ...x, day: R.ymd(x.at), src: x.at, u: x.t }),
    acc = Object.fromEntries(['warm', 'main', 'tai', 'stretch'].map((k) => [k, +x.acc?.[k] || 0])),
    sec = spent(acc),
    enough = sec >= J.MIN_SEC,
    drop = () => store.del('run');
  if (!p || !(sec > 0) || (!enough && Date.now() - x.t > 3 * 36e5)) return drop();
  const load = () => {
      useRep(p);
      return { at: x.at, acc, i: Math.max(0, Math.min(st.tl.length - 1, x.i | 0)) };
    },
    keep = () => {
      const r = load();
      Object.assign(st, { mode: 'run', at: r.at, acc: r.acc, i: r.i });
      finish(false);
    },
    d = new Date(x.at);
  if (Date.now() - x.t < 3 * 36e5)
    ask(
      `Тренировката от ${pad(d.getHours())}:${pad(d.getMinutes())} беше прекъсната след ${mins(sec)} мин. Да продължа ли оттам?`,
      () => start(load()),
      'Продължи',
      true,
      enough ? ['Запиши дотук', keep] : ['Откажи я', drop],
    );
  else
    ask(
      `Тренировката от ${dm(x.at)} беше прекъсната след ${mins(sec)} мин. Да запиша ли направеното?`,
      keep,
      'Запиши',
      true,
      ['Не', drop],
    );
}
export function enter() {
  st.t = 0;
  st.phase = 'prep';
  st.side = false;
  setFlip(false);
  st.paused = false;
  st.lastBeep = null;
  st.cued = 0;
  $('cheer').hidden = true;
  if (st.i === 1) $('hint').classList.add('gone');
  st.shown = null;
  showEx(step().id);
  fillInfo(step().id);
  refresh();
  tune();
  saveRun();
  const s = step(),
    first = s.part !== st.tl[st.i - 1]?.part,
    half =
      st.cheer && first && s.round === 2
        ? 'Половината е зад гърба ви! '
        : st.cheer && st.i && st.i + 1 === st.tl.length
          ? 'Това е последното. '
          : '';
  say(
    `${half}${first && s.part === 'Разтягане' ? 'Време е за разтягане. ' : first && s.part === 'Тай Чи' ? 'Сега бавно и плавно. ' : ''}${st.i ? 'Следва' : 'Започваме с'} ${INFO[s.id].n}. ${INFO[s.id].s[0]}`,
  );
}
function fillInfo(id) {
  const f = INFO[id];
  $('name').textContent = f.n;
  $('musc').textContent = f.m;
  const ol = $('steps');
  ol.replaceChildren(...f.s.map((x) => el('li', '', x)));
  $('warn').textContent = f.w ?? '';
  $('warn').hidden = !f.w;
}
function refresh() {
  const s = step(),
    rest = st.phase === 'prep',
    leftS = (rest ? s.prep : s.work) - st.t,
    f = INFO[s.id];
  $('player').dataset.phase = st.phase;
  $('phase').textContent = rest
    ? s.part.startsWith('Кръг') && st.kind !== 'tai'
      ? 'Почивка, следва:'
      : 'Пригответе се:'
    : f.sides
      ? st.side
        ? 'Втора страна'
        : 'Първа страна'
      : s.part;
  $('count').textContent = Math.max(0, Math.ceil(leftS));
  $('unit').textContent = 'сек';
  const T = total(st.tl),
    done = st.tl.slice(0, st.i).reduce((a, x) => a + x.prep + x.work, 0) + (rest ? 0 : s.prep) + st.t;
  $('bar').style.width = `${(100 * done) / T}%`;
  $('left').textContent = `Остават ${fmt(T - done)}`;
  const n = st.tl[st.i + 1];
  $('next').textContent = `${s.part} · ${st.i + 1} от ${st.tl.length}${n && !rest ? ` · после: ${INFO[n.id].n}` : ''}`;
  $('play').textContent = st.paused ? 'Продължи' : 'Пауза';
}
export function tick(dt) {
  if (st.mode !== 'run' || !st.playing || st.paused) return;
  const s = step(),
    f = INFO[s.id];
  st.t += dt;
  st.acc[J.catOf(s.part, st.kind)] += dt;
  if (spent() - runAt >= 10) saveRun();
  const L = st.phase === 'prep' ? s.prep : s.work,
    r = Math.ceil(L - st.t);
  if (r <= 3 && r > 0 && r !== st.lastBeep) {
    st.lastBeep = r;
    beep(660);
  }
  if (f.sides && st.phase === 'work' && !st.side && st.t >= L / 2) {
    st.side = true;
    setFlip(true);
    beep(990, 0.25);
    say('Сменете страната');
  }
  if (st.phase === 'work') {
    const q = Ch.cues(L, f.sides);
    while (st.cued < q.length && st.t >= q[st.cued].at) {
      if (st.t < q[st.cued].at + 2) cheer(q[st.cued].when);
      st.cued++;
    }
  }
  if (st.t >= L) {
    st.lastBeep = null;
    if (st.phase === 'prep') {
      st.phase = 'work';
      st.t = 0;
      rewind();
      beep(1040, 0.35);
      say('Начало');
      tune();
    } else if (st.i + 1 < st.tl.length) {
      st.i++;
      return enter();
    } else return finish();
  }
  refresh();
}
export function pause(v = !st.paused) {
  if (st.mode !== 'run' || !st.playing) return;
  st.paused = v;
  if (v) {
    hush();
    saveRun();
  }
  redraw();
  awake(!v);
  tune(clock);
  refresh();
}
export function leave() {
  hush();
  $('quit').hidden = true;
  if (spent() >= J.MIN_SEC) return finish(false);
  st.playing = false;
  store.del('run');
  tune();
  awake(false);
  go('plan');
}

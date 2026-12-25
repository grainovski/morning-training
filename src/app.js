import { makeStage } from './scene.js';
import { EX } from './exercises.js';
import { INFO, KIT } from './info.js';
import { pickMain, swap, pickSoft, swapSoft, pickTai, swapTai, taiTimeline, timeline, total } from './plan.js';
import * as J from './log.js';
import * as B from './body.js';
import * as W from './program.js';
import * as C from './charts.js';
import * as R from './repeat.js';
import * as M from './music.js';
import * as Ch from './cheer.js';
import * as cloud from './cloud.js';
import { sample, cycle, mirror, lerpPose } from './poses.js';

const $ = (id) => document.getElementById(id),
  el = (t, c, x) => {
    const e = document.createElement(t);
    if (c) e.className = c;
    if (x !== undefined) e.textContent = x;
    return e;
  };
const read = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem('mt.' + k)) ?? d;
  } catch {
    return d;
  }
};
let user = cloud.enabled ? read('user', null) : null; // влезлият с Google; всеки човек има отделни записи на устройството
const own = (k) => (user ? `u.${user.sub}.` : '') + k;
const store = {
  get: (k, d) => read(own(k), d),
  set(k, v) {
    try {
      localStorage.setItem('mt.' + own(k), JSON.stringify(v));
      return true;
    } catch {
      return false;
    }
  },
};
const st = { main: [], tl: [], i: 0, t: 0, playing: false, shown: null, view: 0 };
function loadPrefs() {
  Object.assign(st, {
    kit: store.get('kit', []),
    minutes: store.get('minutes', 15),
    level: store.get('level', 'mid'),
    voice: store.get('voice', true),
    music: store.get('music', store.get('voice', true)),
    cheer: store.get('cheer', store.get('voice', true)),
    vol: [1, 2, 3].includes(store.get('vol', 2)) ? store.get('vol', 2) : 2,
    kg: store.get('kg', null),
    cm: store.get('cm', null),
    prog: W.cleanProgram(store.get('prog', null)),
    health: B.cleanHealth(store.get('health', null)),
    air: B.cleanAir(store.get('air', null)),
    cal: store.get('cal', null),
    wurl: store.get('wurl', ''),
    log: J.merge(store.get('log', []), []),
    reps: R.mergeReps(store.get('reps', []), [], Date.now()),
    rep: null,
  });
  st.kind = today().kind;
}
/** Предложението за днес: първо почивката след силов ден, после седмичната програма. */
function today() {
  const now = Date.now(),
    a = J.suggest(st.log, now),
    p = todayRep();
  if (p) {
    const [, m, d] = R.ymd(p.src).split('-');
    return {
      kind: p.kind,
      text: `Повторение на тренировката от ${d}.${m}.${p.kind === 'power' && a.kind === 'tai' && !J.live(st.log).some((e) => e.str && J.dayOf(e.id) === J.dayOf(now)) ? ' Мускулите може още да почиват от предишната силова. Ако усещате умора, отменете я.' : ''}`,
    };
  }
  if (a.kind === 'tai' || !st.prog) return a;
  const k = st.prog.days[(new Date(now).getDay() + 6) % 7];
  return {
    power: { kind: 'power', text: 'По седмичната програма днес е силова тренировка.' },
    tai: { kind: 'tai', text: 'По седмичната програма днес е леката Тай Чи програма.' },
    walk: {
      kind: 'tai',
      text: 'По седмичната програма днес е разходка. Ако искате и друго, направете леката Тай Чи програма.',
    },
    rest: {
      kind: 'tai',
      text: 'По седмичната програма днес е почивка. Ако искате да се раздвижите, изберете леката Тай Чи програма.',
    },
  }[k];
}
/** Запазеното за днес повторение, докато още не е направено. */
function todayRep() {
  const now = Date.now(),
    p = R.repOn(st.reps, R.ymd(now));
  return p && !J.live(st.log).some((e) => e.kind === p.kind && J.dayOf(e.id) === J.dayOf(now)) ? p : null;
}
loadPrefs();
let S = null,
  thumbs = {};
const animOf = (id) => INFO[id].use ?? id;

// ───────── Звук и глас ─────────
let ac = null,
  band = null,
  talk = 0; // talk: докога се говори
/** Браузърът пуска звук само след докосване, затова се вика от бутоните. */
function audio() {
  ac ??= new AudioContext();
  if (ac.state !== 'running') ac.resume().catch(() => {});
  return ac;
}
const ping = (f, d, v, at = 0) => {
  try {
    const c = audio(),
      o = c.createOscillator(),
      g = c.createGain(),
      t = c.currentTime + at;
    o.frequency.value = f;
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + d);
  } catch {
    /* няма звук */
  }
};
const beep = (f = 880, d = 0.12, v = 0.18) => {
  if (st.voice) ping(f, d, v);
};
const bg = () => window.speechSynthesis?.getVoices().find((v) => v.lang.toLowerCase().startsWith('bg'));
const canTalk = () => (window.AndroidVoice ? window.AndroidVoice.ready?.() !== false : !!bg());
function speak(text) {
  if (!canTalk()) return false;
  const sec = 0.6 + text.length * 0.075;
  talk = performance.now() + sec * 1000;
  band?.duck(sec);
  if (window.AndroidVoice) window.AndroidVoice.speak(text);
  else {
    const v = bg(),
      u = new SpeechSynthesisUtterance(text);
    speechSynthesis.cancel();
    u.voice = v;
    u.lang = v.lang;
    u.rate = 0.98;
    speechSynthesis.speak(u);
  }
  return true;
}
const say = (text) => {
  if (st.voice) speak(text);
};
const hush = () => {
  talk = 0;
  window.AndroidVoice?.stop();
  window.speechSynthesis?.cancel();
};
const VOL = [0, 0.3, 0.6, 1];
/** Пуска музиката за сегашното упражнение или я спира, според състоянието. В почивката е без ударни. */
function tune(phase = 0) {
  try {
    if (!st.music || st.mode !== 'run' || !st.playing || st.paused) return band?.stop();
    const c = audio();
    if (!band) {
      band = M.player(c);
      band.volume(VOL[st.vol]);
    }
    const s = step(),
      a = EX[animOf(s.id)];
    band.play(
      M.compose({
        id: s.id,
        g: INFO[s.id].g,
        cycle: cycle(a.keys) / (INFO[s.id].slow ?? 1),
        round: s.round,
        day: R.ymd(st.at),
      }),
      { full: st.phase === 'work', phase },
    );
  } catch {
    band = null; /* без музика тренировката продължава */
  }
}
const told = [];
let cheerOff = 0;
/** Насърчаване: винаги с надпис; с глас, ако устройството има български, иначе със звънче. */
function cheer(when) {
  if (!st.cheer) return;
  const text = Ch.pick(Ch.toneOf(M.styleOf(step().id, INFO[step().id].g)), when, told);
  $('cheer').textContent = text;
  $('cheer').hidden = false;
  clearTimeout(cheerOff);
  cheerOff = setTimeout(() => {
    $('cheer').hidden = true;
  }, 3600);
  if (performance.now() >= talk && !speak(text)) {
    band?.duck(0.5);
    ping(784, 0.35, 0.09);
    ping(1175, 0.5, 0.07, 0.13);
  }
}
let lock = null;
const awake = async (on) => {
  try {
    if (on) lock = await navigator.wakeLock?.request('screen');
    else {
      await lock?.release();
      lock = null;
    }
  } catch {
    /* не се поддържа */
  }
};

// ───────── Сцена ─────────
let cam = { az: 0, el: 0, zoom: 1 },
  clock = 0,
  last = 0,
  flip = false,
  blinkAt = 2,
  dirty = true;
function showEx(id) {
  if (st.shown === id) return;
  st.shown = id;
  const a = EX[animOf(id)];
  S.show(a);
  clock = 0;
  cam = { az: 0, el: 0, zoom: 1 };
  st.view = 0;
  dirty = true;
}
function flipped(a) {
  return {
    ...a,
    face: -(a.face ?? 0),
    props:
      a.props &&
      Object.fromEntries(Object.entries(a.props).map(([k, p]) => [k, p && [-p[0], p[1], p[2], -(p[3] ?? 0)]])),
    cam: a.cam && { ...a.cam, x: -(a.cam.x ?? 0) },
    db: a.db === 'l' && !a.goblet ? 'r' : a.db === 'r' ? 'l' : a.db,
  };
}
function draw(now) {
  requestAnimationFrame(draw);
  const real = Math.min(2, (now - last) / 1000 || 0),
    dt = Math.min(0.1, real);
  last = now; // таймерът върви по истинското време
  if (!S || !st.shown || $('player').hidden) return;
  tick(real);
  if (!(st.paused && !dirty)) clock += st.paused ? 0 : dt * (INFO[st.shown].slow ?? 1);
  paint(S, st.shown, clock, flip, canvasSize());
  perf(dt);
  dirty = false;
}
function paint(S, id, time, flip, [w, h], raw = false) {
  let a = EX[animOf(id)],
    p = sample(a.keys, time);
  if (flip) {
    a = flipped(a);
    p = mirror(p);
  }
  if (flip !== paint.flip || raw || paint.id !== id) {
    S.show(a);
    paint.flip = flip;
    paint.id = id;
  }
  if (!raw) {
    const br = Math.sin(clock * 1.5) * 0.6;
    p = { ...p, spine: [p.spine[0] - br, p.spine[1], p.spine[2]] };
    blinkAt -= 0.016;
    S.man.blink(blinkAt < 0 ? Math.max(0, 1 - Math.abs(blinkAt + 0.08) / 0.08) : 0);
    if (blinkAt < -0.17) blinkAt = 2 + Math.random() * 3.5;
  }
  S.apply(p, a);
  const c = a.cam ?? {},
    q = raw ? { az: 0, el: 0, zoom: 1 } : cam;
  S.view(
    {
      ...a,
      cam: {
        ...c,
        az: (c.az ?? 0) + q.az,
        el: Math.max(2, Math.min(60, (c.el ?? 7) + q.el)),
        h: (c.h ?? 2.05) * q.zoom,
        w: (c.w ?? 1.25) * q.zoom,
      },
    },
    raw ? w / h : w / (h - 58),
    raw ? null : { w, h, top: 58 },
  ); // бутоните отгоре не закриват главата
  S.renderer.render(S.scene, S.camera);
}
let size = [0, 0];
function canvasSize() {
  const b = $('stage').getBoundingClientRect(),
    w = Math.round(b.width),
    h = Math.round(b.height);
  if (w !== size[0] || h !== size[1]) {
    size = [w, h];
    S.renderer.setSize(w, h, false);
  }
  return size;
}
let slow = 0,
  frames = 0; // при по-слаб телефон намаляваме разделителната способност
function perf(dt) {
  if (++frames < 60 || (dt > 0.09 && document.hidden)) return;
  slow = slow * 0.95 + dt * 0.05;
  if (frames % 90 === 0 && slow > 0.036 && S.renderer.getPixelRatio() > 0.8) {
    S.renderer.setPixelRatio(Math.max(0.8, S.renderer.getPixelRatio() * 0.75));
    size = [0, 0];
  }
}
function bindDrag() {
  const c = $('stage'),
    pts = new Map();
  let d0 = 0;
  c.addEventListener('pointerdown', (e) => {
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    c.setPointerCapture(e.pointerId);
    $('hint').classList.add('gone');
  });
  c.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    if (pts.size === 1) {
      cam.az -= (e.clientX - p[0]) * 0.45;
      cam.el += (e.clientY - p[1]) * 0.25;
      cam.el = Math.max(-12, Math.min(50, cam.el));
    }
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) {
      const [a, b] = [...pts.values()],
        d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (d0) cam.zoom = Math.max(0.45, Math.min(1.5, (cam.zoom * d0) / d));
      d0 = d;
    }
    dirty = true;
  });
  const up = (e) => {
    pts.delete(e.pointerId);
    d0 = 0;
  };
  c.addEventListener('pointerup', up);
  c.addEventListener('pointercancel', up);
  c.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      cam.zoom = Math.max(0.45, Math.min(1.5, cam.zoom * (1 + e.deltaY * 0.001)));
      dirty = true;
    },
    { passive: false },
  );
}
function thumb(id) {
  if (thumbs[id]) return thumbs[id];
  const a = EX[animOf(id)],
    old = S.renderer.getPixelRatio();
  S.renderer.setPixelRatio(1);
  S.renderer.setSize(176, 176, false);
  // най-показателният кадър е този, който е най-далеч от началната поза
  paint(S, id, cycle(a.keys) * (a.keys.length > 5 && a.keys.length % 2 === 0 ? 0.25 : 0.5), false, [176, 176], true);
  const c = document.createElement('canvas');
  c.width = c.height = 176;
  c.getContext('2d').drawImage(S.renderer.domElement, 0, 0);
  thumbs[id] = c.toDataURL('image/jpeg', 0.85);
  S.renderer.setPixelRatio(old);
  size = [0, 0];
  paint.id = null;
  return thumbs[id];
}

// ───────── Начален екран ─────────
const TABS = ['home', 'log', 'prog', 'vitals'];
const go = (id) => {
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
function tab(id) {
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
const press = (b, on) => b.setAttribute('aria-pressed', on);
let kindDay = J.dayOf(Date.now()); // ако приложението стои отворено до другия ден, предложението се обновява
function drawHome() {
  const nd = J.dayOf(Date.now());
  if (nd !== kindDay && !st.playing) {
    kindDay = nd;
    st.kind = today().kind;
  }
  for (const b of document.querySelectorAll('[data-kit]')) press(b, st.kit.includes(b.dataset.kit));
  press($('nokit'), !st.kit.length);
  for (const b of document.querySelectorAll('[data-min]')) press(b, +b.dataset.min === st.minutes);
  for (const b of document.querySelectorAll('[data-level]')) press(b, b.dataset.level === st.level);
  $('levelnote').textContent =
    st.level === 'easy' ? '30 секунди работа и 30 секунди почивка.' : '40 секунди работа и 20 секунди почивка.';
  for (const b of document.querySelectorAll('[data-kind]')) press(b, b.dataset.kind === st.kind);
  $('kitblock').hidden = $('levelblock').hidden = st.kind === 'tai';
  drawNow();
  drawTiles();
  $('bpnote').hidden = !B.bpHigh(st.health, Date.now());
  $('bpnote').textContent =
    'Последното ви кръвно в Withings е 160/100 или по-високо. Измерете го пак в покой. Докато не говорите с лекар, изберете леката програма и не задържайте дъха си.';
  $('acct').hidden = !user;
  if (user) $('who').textContent = user.email || user.name;
}
const TODAY = ['неделя', 'понеделник', 'вторник', 'сряда', 'четвъртък', 'петък', 'събота'],
  MONTH = [
    'януари',
    'февруари',
    'март',
    'април',
    'май',
    'юни',
    'юли',
    'август',
    'септември',
    'октомври',
    'ноември',
    'декември',
  ],
  SHORT = { power: 'Сила', tai: 'Тай Чи', walk: 'Ходене', rest: 'Почивка' };
/** Днешната тренировка и седмицата: какво е по програма и какво е направено. */
function drawNow() {
  const now = Date.now(),
    d = new Date(now),
    w = J.week(st.log, now),
    t = today(),
    dn = J.dayOf(now),
    did = J.live(st.log).some((e) => e.kind !== 'walk' && J.dayOf(e.id) === dn),
    day = TODAY[d.getDay()],
    rep = todayRep(),
    x = rep && rep.kind === st.kind ? rep : st;
  $('nowday').textContent = `${day[0].toUpperCase()}${day.slice(1)}, ${d.getDate()} ${MONTH[d.getMonth()]}`;
  $('nowhead').textContent = `${x.kind === 'tai' ? 'Лека Тай\u00a0Чи' : 'Силова'}, ${x.minutes}\u00a0мин`;
  $('nowsub').textContent =
    x.kind === 'tai'
      ? 'Без уреди, със стол или стена наблизо'
      : `${x.level === 'easy' ? 'Леко' : 'Умерено'}, ${x.kit.length ? x.kit.map((k) => KIT[k].toLowerCase()).join(', ') : 'без уреди'}`;
  $('repoff').hidden = x === st;
  $('kindnote').textContent =
    did && t.kind === st.kind && !/вече/.test(t.text)
      ? 'Днес вече тренирахте. Ако искате, може още веднъж.'
      : t.kind === st.kind
        ? t.text
        : '';
  $('kindnote').hidden = !$('kindnote').textContent;
  if (S) {
    $('startnow').disabled = false;
    $('startnow').textContent = 'Започни';
    $('pic').src = thumb(x.kind === 'tai' ? 'tcMane' : x.kit.includes('db') ? 'lateral' : 'splitSquat');
  }
  const a = J.assess(w),
    days = DAYS.map((_, i) => J.addDays(w.start, i)),
    doneKind = (x) => ['power', 'tai', 'walk'].find((k) => w.items.some((e) => e.kind === k && J.dayOf(e.id) === x)),
    plan =
      st.prog || st.reps.length ? days.map((x, i) => R.repOn(st.reps, R.ymd(x))?.kind ?? st.prog?.days[i]) : undefined,
    need = st.prog && plan.filter((k) => k !== 'rest').length,
    n = days.filter(doneKind).length,
    k = kcalText(w.mm);
  $('week').textContent = a.text;
  $('weeksum').textContent =
    [
      st.prog
        ? n >= need
          ? 'Планът за седмицата е изпълнен'
          : `Активни дни: ${n} от ${need} по програмата`
        : `Активни дни: ${n}`,
      w.sec ? `${Math.round(w.sec / 60)} мин` : '',
      w.mm ? k : '',
    ]
      .filter(Boolean)
      .join(', ') + '.';
  $('homedays').replaceChildren(
    ...days.map((x, i) => {
      const f = doneKind(x),
        p = f ?? plan?.[i],
        c = el('span', x === dn ? 'now' : '', DAYS[i]),
        b = el('b', f ? `did ${f}` : '', !p || p === 'rest' ? '–' : { power: 'Сила', tai: 'Тай', walk: 'Ход' }[p]);
      b.setAttribute('aria-label', f ? `${SHORT[f]}, направено` : p ? `${SHORT[p]}, по програма` : 'без тренировка');
      c.append(b);
      return c;
    }),
  );
}
const hm = (m) => `${Math.floor(m / 60)} ч ${m % 60} мин`,
  DAY = 864e5,
  dayIso = (now, back) => {
    const d = new Date(now);
    return iso(new Date(d.getFullYear(), d.getMonth(), d.getDate() - back));
  };
/** „днес“, „вчера“ или датата, за да личи кога данните са стари. */
const ago = (d, now) =>
  d === dayIso(now, 0) ? 'днес' : d === dayIso(now, 1) ? 'вчера' : `на ${d.slice(8)}.${d.slice(5, 7)}`;
function tile(name, note, big, body, to) {
  const b = el('button', 'card tile'),
    h = el('span', 'hd');
  h.append(el('b', '', name), el('span', 's', note));
  b.append(h, el('span', 'big', big));
  if (body?.svg) {
    const g = el('span');
    g.innerHTML = body.svg;
    b.append(g);
  }
  if (body?.text) b.append(el('span', 's', body.text));
  b.onclick = () => tab(to);
  return b;
}
/** Плочките: само източниците, за които има данни. По-старо от 14 дни се показва с датата си, без графика. */
function drawTiles() {
  const now = Date.now(),
    w = J.week(st.log, now),
    out = [],
    h = st.health,
    last14 = (back) => Array.from({ length: 14 }, (_, i) => dayIso(now, 13 - i + back)),
    old = (d) => d < dayIso(now, 14),
    OLD = { text: 'Няма по-нови данни.' };
  const wk = [5, 4, 3, 2, 1, 0].map((i) => J.week(st.log, J.addDays(w.start, -7 * i)));
  out.push(
    tile(
      'Движение',
      'тази седмица',
      `${w.minutes} от ${J.GOAL.minutes} мин`,
      wk.slice(0, 5).some((x) => x.minutes)
        ? {
            svg: C.bars(
              wk.map((x) => [x.minutes, `Седмица от ${dm(x.start)}: ${x.minutes} мин`]),
              ['преди 5 седмици', 'сега'],
              `Минути ходене и Тай Чи за последните 6 седмици: ${wk.map((x) => x.minutes).join(', ')}`,
            ),
          }
        : { text: 'Ходене и Тай Чи. Тук ще виждате и предишните седмици.' },
      'log',
    ),
  );
  const kg = h.kg.at(-1),
    b = B.bmi(st.kg, st.cm),
    bt = b ? `ИТМ ${bg1(b)}` : '',
    kgAt = store.get('kgAt', 0);
  if (st.kg) {
    const p = h.kg.filter((r) => r[0] > now - 92 * DAY),
      when = kgAt ? ago(iso(kgAt), now) : '';
    out.push(
      tile(
        'Тегло',
        [when, bt].filter(Boolean).join(', '),
        `${bg1(st.kg)} кг`,
        kg && p.length > 1
          ? {
              svg: C.line(
                p.map((r) => [r[0], r[1], `${dm(r[0])}: ${bg1(r[1])} кг`]),
                [dm(p[0][0]), dm(p.at(-1)[0])],
                `Тегло от ${dm(p[0][0])} до ${dm(p.at(-1)[0])}: от ${bg1(p[0][1])} до ${bg1(p.at(-1)[1])} кг`,
                ' кг',
              ),
            }
          : { text: b ? '' : 'Добавете и височина, за да се изчисли индексът на телесната маса.' },
        'vitals',
      ),
    );
  } else
    out.push(
      tile('Тегло', '', 'Няма записано', { text: 'Въведете тегло и височина. Нужни са за калориите.' }, 'vitals'),
    );
  const bp = h.bp.at(-1);
  if (bp) {
    const p = h.bp.filter((r) => r[0] > now - 60 * DAY).slice(-10);
    out.push(
      tile(
        'Кръвно налягане',
        [ago(iso(bp[0]), now), bp[3] ? `пулс ${bp[3]}` : ''].filter(Boolean).join(', '),
        `${bp[1]}/${bp[2]}`,
        p.length > 1
          ? {
              svg: C.ranges(
                p.map((r) => [r[1], r[2], `${dm(r[0])}: ${r[1]}/${r[2]}`]),
                [dm(p[0][0]), dm(p.at(-1)[0])],
                `Последните ${p.length} измервания: ${p.map((r) => `${r[1]}/${r[2]}`).join(', ')}`,
              ),
            }
          : old(iso(bp[0]))
            ? OLD
            : null,
        'vitals',
      ),
    );
  }
  const nights = (rows, back) => {
    const m = new Map(rows.map((r) => [r[0], r[1]]));
    return last14(back).map((d) => [
      m.get(d) ?? null,
      m.has(d) ? `${d.slice(8)}.${d.slice(5, 7)}: ${hm(m.get(d))}` : '',
    ]);
  };
  const many = (x) => x.filter((v) => v[0]).length > 1,
    aria = (x) =>
      `Последните 14 дни: ${x
        .map((v) => v[1])
        .filter(Boolean)
        .join('; ')}`;
  const sl = h.sleep.at(-1);
  if (sl) {
    const x = nights(h.sleep, 0);
    out.push(
      tile(
        'Сън',
        [sl[0] === dayIso(now, 0) ? 'тази нощ' : ago(sl[0], now), sl[5] ? `оценка ${sl[5]}` : '']
          .filter(Boolean)
          .join(', '),
        hm(sl[1]),
        old(sl[0]) ? OLD : many(x) ? { svg: C.bars(x, ['преди 2 седмици', 'днес'], aria(x), false) } : null,
        'vitals',
      ),
    );
  }
  const ar = st.air.nights.at(-1);
  if (ar) {
    const x = nights(st.air.nights, 1);
    out.push(
      tile(
        'Сън с апарата',
        [`запис от ${ar[0].slice(8)}.${ar[0].slice(5, 7)}`, ar[2] === null ? '' : `AHI ${bg1(ar[2])}`]
          .filter(Boolean)
          .join(', '),
        hm(ar[1]),
        old(ar[0]) ? OLD : many(x) ? { svg: C.bars(x, ['преди 2 седмици', 'последно'], aria(x), false) } : null,
        'vitals',
      ),
    );
  }
  const avg = B.stepsAvg(h, dayIso(now, 0)),
    sd = Object.keys(h.steps)
      .filter((d) => d < dayIso(now, 0))
      .sort()
      .at(-1);
  if (avg !== null) {
    const x = last14(1).map((d) => [
      h.steps[d] ?? null,
      d in h.steps ? `${d.slice(8)}.${d.slice(5, 7)}: ${h.steps[d].toLocaleString('bg')}` : '',
    ]);
    out.push(
      tile(
        'Крачки',
        old(sd) ? `до ${sd.slice(8)}.${sd.slice(5, 7)}` : 'средно на ден',
        avg.toLocaleString('bg'),
        old(sd) ? OLD : many(x) ? { svg: C.bars(x, ['преди 2 седмици', 'вчера'], aria(x), false) } : null,
        'vitals',
      ),
    );
  }
  if (user && !h.at && !st.air.at)
    out.push(
      tile(
        'Още данни',
        '',
        'Свържете уред',
        { text: 'Кръвното, сънят и крачките се появяват тук, ако свържете Withings или myAir.' },
        'vitals',
      ),
    );
  $('tiles').replaceChildren(...out);
  $('upd').hidden = !user || !st.wurl || !(h.at || st.air.at);
  if (!dashBusy)
    $('dashmsg').textContent =
      dashNote ||
      [h.at ? `Withings: ${stamp(h.at)}` : '', st.air.at ? `myAir: ${stamp(st.air.at)}` : '']
        .filter(Boolean)
        .join('. ') + '.';
}
let dashBusy = false,
  dashNote = '';
/** Един бутон за всички свързани уреди. Ако myAir иска код, отваря екрана, където се въвежда. */
async function refreshAll() {
  if (dashBusy) return;
  dashBusy = true;
  dashNote = '';
  $('refresh').disabled = true;
  $('dashmsg').textContent = 'Обновяване…';
  const errs = [];
  try {
    if (st.health.at) {
      const e = await withings('data');
      if (e) errs.push(`Withings: ${e}`);
    }
    if (st.air.at) {
      const e = await myair('myair');
      if (e === WHY['m-code']) {
        dashNote = '';
        go('vitals');
        $('aircode').focus();
      } else if (e) errs.push(`myAir: ${e}`);
    }
  } finally {
    dashBusy = false;
    dashNote = errs.join(' ');
    $('refresh').disabled = false;
    drawTiles();
  }
}
const save = () => {
  for (const k of ['kit', 'minutes', 'level', 'voice']) store.set(k, st[k]);
};
/** Зарежда запазената тренировка, без да променя обичайния избор на човека. */
function useRep(p) {
  Object.assign(st, {
    rep: p,
    kind: p.kind,
    kit: [...p.kit],
    minutes: p.minutes,
    level: p.level,
    main: [...p.main],
    soft: { ...p.soft },
  });
  drawPlan();
}
function dropRep() {
  if (!st.rep) return;
  st.rep = null;
  st.kit = store.get('kit', []);
  st.minutes = store.get('minutes', 15);
  st.level = store.get('level', 'mid');
}
function make() {
  st.soft = pickSoft({ recent: store.get('recentSoft', []) });
  st.main =
    st.kind === 'tai'
      ? pickTai({ minutes: st.minutes, recent: store.get('recentTai', []) })
      : pickMain({ kit: st.kit, minutes: st.minutes, recent: store.get('recent', []) });
  drawPlan();
  go('plan');
}
function drawPlan() {
  const tai = st.kind === 'tai';
  st.tl = tai ? taiTimeline(st) : timeline({ main: st.main, soft: st.soft, kit: st.kit, level: st.level });
  $('plansum').textContent =
    `${Math.round(total(st.tl) / 60)} минути · ${tai ? 'лека Тай Чи програма, дръжте стол или стена наблизо' : st.kit.length ? st.kit.map((k) => KIT[k].toLowerCase()).join(', ') : 'без уреди'}`;
  const box = $('list');
  box.replaceChildren();
  const sec = (title, note, ids, change) => {
    const s = el('section', 'sec'),
      h = el('div', 'sech');
    h.append(el('h2', '', title), el('span', '', note));
    s.append(h);
    const ul = el('ul');
    ids.forEach((id, i) => {
      const li = el('li'),
        im = el('img');
      im.alt = '';
      im.src = thumb(id);
      const t = el('button', 'row');
      const x = el('span', 'txt');
      x.append(el('strong', '', INFO[id].n), el('small', '', INFO[id].m));
      t.append(im, x);
      t.setAttribute('aria-label', `Покажи: ${INFO[id].n}`);
      t.onclick = () => preview(id);
      li.append(t);
      if (change) {
        const b = el('button', 'swap', 'Смени');
        b.setAttribute('aria-label', `Смени: ${INFO[id].n}`);
        b.onclick = () => {
          if (change(id, i) !== false) drawPlan();
        };
        li.append(b);
      }
      ul.append(li);
    });
    s.append(ul);
    box.append(s);
  };
  const part = (p) => st.tl.filter((t) => t.part === p).map((t) => t.id);
  sec('Загрявка', '2 мин', part('Загрявка'));
  if (tai) sec('Чигун и Тай Чи', '2 кръга', st.main, (id, i) => swapTai(st.main, i));
  else {
    sec('Силова част', '2 кръга', st.main, (id, i) => swap(st.main, i, st.kit));
    sec('Тай Чи и равновесие', '2 мин', part('Тай Чи'), (id) => swapSoft(st.soft, id));
  }
  sec('Разтягане', '2 мин', part('Разтягане'));
  $('floornote').hidden = !st.main.some((id) => INFO[id].floor);
}

// ───────── Изпълнение ─────────
const step = () => st.tl[st.i],
  fmt = (s) => {
    s = Math.max(0, Math.ceil(s));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };
function preview(id) {
  st.mode = 'preview';
  st.playing = false;
  st.paused = false;
  flip = false;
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
function start() {
  st.mode = 'run';
  st.acc = { warm: 0, main: 0, tai: 0, stretch: 0 };
  st.at = Date.now();
  document.body.dataset.mode = 'run';
  st.i = 0;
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
function enter() {
  st.t = 0;
  st.phase = 'prep';
  st.side = false;
  flip = false;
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
function tick(dt) {
  if (st.mode !== 'run' || !st.playing || st.paused) return;
  const s = step(),
    f = INFO[s.id];
  st.t += dt;
  st.acc[J.catOf(s.part, st.kind)] += dt;
  const L = st.phase === 'prep' ? s.prep : s.work,
    r = Math.ceil(L - st.t);
  if (r <= 3 && r > 0 && r !== st.lastBeep) {
    st.lastBeep = r;
    beep(660);
  }
  if (f.sides && st.phase === 'work' && !st.side && st.t >= L / 2) {
    st.side = true;
    flip = true;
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
      clock = 0;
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
function pause(v = !st.paused) {
  if (st.mode !== 'run' || !st.playing) return;
  st.paused = v;
  if (v) hush();
  awake(!v);
  tune(clock);
  refresh();
}
function leave() {
  hush();
  $('quit').hidden = true;
  if (Object.values(st.acc).reduce((a, b) => a + b, 0) >= J.MIN_SEC) return finish(false);
  st.playing = false;
  tune();
  awake(false);
  go('plan');
}
const mins = (sec) => Math.max(1, Math.round(sec / 60)),
  KIND = { power: 'Силова тренировка', tai: 'Лека Тай Чи програма', walk: 'Разходка' },
  LVL = { easy: 'леко', mid: 'умерено' },
  FEEL = ['', 'беше лесно', 'беше точно', 'беше трудно'];
const kcalText = (mm) => {
  const k = J.kcalOf(mm, st.kg);
  return k ? `около ${k} ккал` : '';
};
function saveLog(entries) {
  st.log = J.merge(st.log, entries);
  const ok = store.set('log', st.log);
  store.set('dirty', true);
  return ok;
}
function finish(full = true) {
  st.playing = false;
  band?.stop(full ? 1.6 : 0.4);
  awake(false);
  if (full) {
    beep(784, 0.2);
    setTimeout(() => beep(1046, 0.4), 200);
    say('Браво! Тренировката приключи.');
  }
  const plan = st.tl.filter((t) => J.catOf(t.part, st.kind) === 'main').reduce((a, t) => a + t.prep + t.work, 0),
    secs = Object.values(st.acc).reduce((a, b) => a + b, 0);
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
function drawDone() {
  const e = st.done;
  $('donesum').textContent = !e
    ? 'Тренировката беше под 3 минути и не е записана в дневника.'
    : !st.saved
      ? 'Дневникът не можа да се запише на това устройство.'
      : `Записано в дневника: ${[`${mins(e.sec)} мин`, LVL[e.level], kcalText(e.mm)].filter(Boolean).join(', ')}.`;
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
const WD = ['неделя', 'понеделник', 'вторник', 'сряда', 'четвъртък', 'петък', 'събота'],
  ddmm = (d) => `${d.slice(8)}.${d.slice(5, 7)}`,
  wday = (d) => WD[new Date(d + 'T12:00').getDay()],
  repName = (r) => `${KIND[r.kind]}, ${r.minutes} мин`;
/** Запазеното повторение на този запис, ако има. */
const repBy = (e, now = Date.now()) => {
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
function repeat(e, show) {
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
function unrepeat(r, show) {
  saveRep({ ...r, u: Date.now(), del: true });
  afterRep(r, `Повторението за ${ddmm(r.day)} е отменено.`, show);
}

// ───────── Дневник ─────────
const DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'],
  pad = (n) => String(n).padStart(2, '0'),
  dm = (t) => {
    const d = new Date(t);
    return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}`;
  },
  iso = (t) => {
    const d = new Date(t);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  };
function drawLog() {
  const now = Date.now(),
    w = J.week(st.log, now),
    a = J.assess(w),
    today = J.dayOf(now);
  $('wtext').textContent = a.text;
  $('wtips').replaceChildren(...a.tips.map((t) => el('p', 'tip', t)));
  goals($('wgoals'), w);
  $('wdays').replaceChildren(
    ...DAYS.map((n, i) => {
      const t = J.addDays(w.start, i),
        k = ['power', 'tai', 'walk'].find((x) => w.items.some((e) => e.kind === x && J.dayOf(e.id) === t)),
        c = el('div', t === today ? 'now' : '', n),
        b = el('b', k ?? '', { power: 'Сила', tai: 'Тай', walk: 'Ход' }[k] ?? '');
      b.setAttribute('aria-label', k ? KIND[k] : 'без тренировка');
      c.append(b);
      return c;
    }),
  );
  $('wdate').max = iso(now);
  if (!$('wdate').value) $('wdate').value = iso(now);
  const box = $('hist');
  box.replaceChildren();
  const weeks = [...new Set(J.live(st.log).map((e) => J.weekOf(e.id)))].sort((x, y) => y - x).slice(0, 26);
  for (const t of weeks) {
    const x = J.week(st.log, t),
      s = el('section', 'sec'),
      h = el('div', 'sech'),
      ul = el('ul');
    h.append(
      el('h2', '', `${dm(t)} до ${dm(J.addDays(t, 6))}`),
      el('span', '', [`${Math.round(x.sec / 60)} мин`, kcalText(x.mm)].filter(Boolean).join(', ')),
    );
    s.append(h);
    if (t !== w.start) s.append(el('p', 'lead', J.assess(x, true).text));
    for (const e of [...x.items].reverse()) {
      const li = el('li', 'ent'),
        d = el('div'),
        b = el('button', '', 'Изтрий');
      d.append(
        el('strong', '', `${DAYS[(new Date(e.id).getDay() + 6) % 7]}, ${dm(e.id)}: ${KIND[e.kind]}`),
        el(
          'small',
          '',
          [
            e.sec ? `${mins(e.sec)} мин` : 'без данни за времето',
            LVL[e.level],
            e.mm ? kcalText(e.mm) : '',
            FEEL[e.feel],
            e.full ? '' : 'непълна',
          ]
            .filter(Boolean)
            .join(', '),
        ),
      );
      b.setAttribute('aria-label', `Изтрий записа от ${dm(e.id)}`);
      b.onclick = () =>
        ask(`Да изтрия ли записа от ${dm(e.id)}?`, () => {
          saveLog([{ id: e.id, u: Date.now(), del: true }]);
          drawLog();
          syncSoon();
        });
      const acts = el('div', 'acts'),
        has = repBy(e),
        can = R.repOf(e, now),
        show = (t) => {
          $('histmsg').textContent = t;
        };
      if (has || can) {
        const q = el('button', '', has ? 'Отмени повторението' : 'Повтори');
        if (!has) q.setAttribute('aria-label', `Повтори тренировката от ${dm(e.id)} следващата седмица`);
        q.onclick = () => (has ? unrepeat(has, show) : repeat(e, show));
        acts.append(q);
        if (has) d.append(el('small', '', `Запазена за ${ddmm(has.day)}`));
      }
      acts.append(b);
      li.append(d, acts);
      ul.append(li);
    }
    s.append(ul);
    box.append(s);
  }
  drawSync();
}
function ask(text, yes, label = 'Изтрий', good = false) {
  $('askyes').textContent = label;
  $('askyes').className = good ? 'go' : 'sub';
  $('askno').className = good ? 'sub' : 'go';
  $('askno').textContent = good ? 'Не сега' : 'Откажи';
  $('asktext').textContent = text;
  $('ask').hidden = false;
  $('askyes').onclick = () => {
    $('ask').hidden = true;
    yes();
  };
  $('askno').onclick = () => {
    $('ask').hidden = true;
  };
  $(good ? 'askyes' : 'askno').focus();
}
const bg1 = (n) => String(n).replace('.', ',');
function setBody(o, at = Date.now()) {
  for (const [k, v] of Object.entries(o)) {
    st[k] = v;
    store.set(k, v);
    store.set(k + 'At', at);
  }
  store.set('dirty', true);
}
function setKg(input, msg) {
  const v = Math.round(+$(input).value * 10) / 10;
  if (!B.okKg(v)) {
    $(msg).textContent = 'Въведете тегло между 35 и 250 кг.';
    return false;
  }
  if (v !== st.kg) setBody({ kg: v });
  $(msg).textContent = 'Записано.';
  syncSoon();
  return true;
}
function setCm() {
  const s = $('cm').value;
  if (!s) return true;
  const v = Math.round(+s);
  if (!B.okCm(v)) {
    $('kg2err').textContent = 'Въведете височина между 120 и 230 см.';
    return false;
  }
  if (v !== st.cm) setBody({ cm: v });
  return true;
}
function drawBody() {
  $('kg2').value = st.kg ?? '';
  $('cm').value = st.cm ?? '';
  const b = B.bmi(st.kg, st.cm);
  $('bmi').textContent = b ? `Индекс на телесната маса: ${bg1(b)}` : '';
  $('bmitext').textContent = b
    ? `Това е ${B.bmiText(b)}. Числото не различава мускули от мазнини и е по-малко точно за хора над 65 години.`
    : 'Въведете тегло и височина, за да се изчисли индексът на телесната маса.';
  drawAir();
  $('wcard').hidden = !user;
  if (!user) return;
  const h = st.health,
    rows = [],
    kg = h.kg.at(-1),
    bp = h.bp.at(-1),
    ch = B.kgChange(h),
    td = iso(Date.now()),
    avg = B.stepsAvg(h, td);
  if (kg)
    rows.push([
      'Тегло',
      `${bg1(kg[1])} кг`,
      `${dm(kg[0])}${ch ? `, ${ch.diff > 0 ? '+' : ch.diff < 0 ? '−' : ''}${bg1(Math.abs(ch.diff))} кг за ${ch.days} дни` : ''}`,
    ]);
  if (bp) rows.push(['Кръвно налягане', `${bp[1]}/${bp[2]} mmHg`, dm(bp[0])]);
  if (bp?.[3]) rows.push(['Пулс', `${bp[3]} удара в минута`, dm(bp[0])]);
  if (h.steps[td] !== undefined) rows.push(['Крачки днес', h.steps[td].toLocaleString('bg'), '']);
  if (avg !== null) rows.push(['Крачки на ден', avg.toLocaleString('bg'), 'средно за последните 7 дни с данни']);
  const s = B.sleepNow(h, Date.now());
  if (s) {
    const [d, m, deep, light, rem, score] = s.last;
    rows.push([
      'Сън',
      hm(m),
      [d.split('-').reverse().slice(0, 2).join('.'), score && `оценка ${score} от 100`].filter(Boolean).join(', '),
    ]);
    if (deep || rem) rows.push(['Фази на съня', `${hm(deep)} дълбок`, `${hm(rem)} REM, ${hm(light)} лек`]);
    if (s.n > 1) rows.push(['Сън средно', hm(s.avg), `за последните ${s.n} нощи с данни`]);
  }
  $('sleepnote').textContent =
    !h.at || s || sleepErr
      ? ''
      : h.sleepAt
        ? 'Няма скорошни данни за сън. Появяват се, ако часовник или подложка на Withings мери съня ви.'
        : 'За данни за съня обновете скрипта с новия код и докоснете „Обнови данните“.';
  $('health').replaceChildren(...dl(rows));
  $('wget').hidden = $('woff').hidden = !st.wurl;
  if (!st.wurl || !h.at) $('wset').open = true;
  if (document.activeElement !== $('wurl')) $('wurl').value = draft ?? st.wurl;
  if (!$('wmsg').textContent && h.at) $('wmsg').textContent = `Обновено на ${stamp(h.at)}.`;
}
/** Нощите с апарата. Само числата от myAir, без оценка и без съвети за терапията. */
function drawAir() {
  $('acard').hidden = !user || (!st.wurl && !st.air.nights.length);
  const a = B.airNow(st.air, Date.now()),
    rows = [];
  if (a) {
    const [d, m, ahi, leak, score] = a.last,
      day = d.split('-').reverse().slice(0, 2).join('.');
    rows.push(['Време с апарата', hm(m), day]);
    if (ahi !== null) rows.push(['AHI', bg1(ahi), 'събития на час']);
    if (leak !== null) rows.push(['Теч', `${bg1(leak)} л/мин`, '']);
    if (score !== null) rows.push(['Оценка в myAir', `${bg1(score)} от 100`, '']);
    if (a.n > 1)
      rows.push(['Средно', hm(a.min), `${a.ahi === null ? '' : `AHI ${bg1(a.ahi)}, `}последните ${a.n} нощи с данни`]);
  }
  $('air').replaceChildren(...dl(rows));
  $('airoff').hidden = !st.air.at;
  $('airget').textContent = st.air.at ? 'Обнови от myAir' : 'Свържи myAir';
  $('airget').hidden = !st.wurl;
  if (!$('airmsg').textContent)
    $('airmsg').textContent = st.air.at
      ? a
        ? `Обновено на ${stamp(st.air.at)}.`
        : 'Няма нощи с апарата от последните две седмици.'
      : 'Връзката е неофициална и може да спре. Имейлът и паролата за myAir се записват само в скрипта ви, никога тук.';
}
const dl = (rows) =>
  rows.map(([n, v, x]) => {
    const d = el('div'),
      dd = el('dd', '', v);
    if (x) dd.append(el('small', '', x));
    d.append(el('dt', '', n), dd);
    return d;
  });
const stamp = (t) => {
  const d = new Date(t);
  return `${dm(t)} в ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

// ───────── Седмична програма ─────────
const DAYNAME = ['Понеделник', 'Вторник', 'Сряда', 'Четвъртък', 'Петък', 'Събота', 'Неделя'],
  PK = { power: 'Силова', tai: 'Лека Тай Чи', walk: 'Разходка, 30 мин', rest: 'Почивка' };
const goals = (box, w) =>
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
function setProg(o) {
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
function openProg() {
  calNote = $('repcal').textContent = '';
  if (!st.prog) setProg(W.fresh());
  drawProg();
  go('prog');
}
let calNote = '',
  calBusy = false;
function drawProg() {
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
async function ensure(scope) {
  if (cloud.hasToken(scope)) return;
  await cloud.signIn(user.email, scope);
  if ((await cloud.me()).sub !== user.sub) {
    cloud.forget();
    throw new Error('other');
  }
}
async function toCalendar(off) {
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

// ───────── Withings ─────────
function useHealth(r) {
  st.health = B.mergeHealth(st.health, { ...r, sleepAt: Array.isArray(r.sleep) ? r.at : 0 });
  store.set('health', st.health);
  const l = st.health.kg.at(-1);
  if (l && l[0] > store.get('kgAt', 0)) setBody({ kg: l[1] }, l[0]);
  if (B.okCm(r.cm) && (r.cmAt ?? 0) > store.get('cmAt', 0)) setBody({ cm: r.cm }, r.cmAt);
  store.set('dirty', true);
}
let sleepErr = false; // скриптът е нов, но Withings не върна съня
let draft = null; // поставеният, но още незаписан адрес: остава в полето и след грешка
async function withings(action) {
  let err = '';
  if (action === 'connect') $('wurl').value = draft = cloud.tidy($('wurl').value);
  const url = action === 'connect' ? draft : st.wurl,
    bad = cloud.wrong(url),
    win = action === 'connect' && !cloud.native && cloud.hasToken() && !bad ? open('', '_blank') : null;
  $('wmsg').textContent = 'Свързване…';
  for (const b of ['wconn', 'wget', 'woff']) $(b).disabled = true;
  try {
    if (bad) throw new Error(bad);
    if (action !== 'connect' || cloud.native) await ensure();
    else if (!cloud.hasToken()) {
      await ensure();
      $('wmsg').textContent = 'Входът е подновен. Докоснете „Свържи“ още веднъж.';
      return;
    }
    const r = await cloud.bridge(url, action, st.health.at, st.health.sleepAt);
    if (action === 'connect') {
      if (!/^https:\/\/account\.withings\.com\//.test(r.url) || !r.state) throw new Error('w-old');
      if (!win && !cloud.native) throw new Error('popup');
      localStorage.setItem('mt.withings', JSON.stringify({ url, state: r.state }));
      if (cloud.native) window.AndroidApp.open(r.url);
      else {
        win.opener = null;
        win.location.href = r.url;
      }
      st.wurl = url;
      draft = null;
      store.set('wurl', url);
      store.set('wurlAt', Date.now());
      store.set('dirty', true);
      $('wmsg').textContent = cloud.native
        ? 'Разрешете достъпа в браузъра, после докоснете „Към приложението“.'
        : 'Разрешете достъпа в прозореца на Withings, после докоснете „Обнови данните“.';
    } else if (action === 'disconnect') {
      st.wurl = '';
      draft = null;
      st.health = B.empty();
      store.set('wurl', '');
      store.set('wurlAt', Date.now());
      store.set('health', st.health);
      store.set('healthOff', Date.now());
      store.set('dirty', true);
      $('wmsg').textContent = 'Връзката е прекъсната и данните от Withings са изтрити от приложението.';
    } else {
      sleepErr = r.sleep === null;
      useHealth(r);
      $('wmsg').textContent =
        `Обновено на ${stamp(st.health.at)}.${r.sleep === null ? ' Withings не върна данните за съня. Опитайте по-късно.' : ''}`;
      drawHome();
    }
    syncSoon();
  } catch (e) {
    win?.close();
    err = $('wmsg').textContent = why(e);
    if (/^[uw]-/.test(e.message) && !['w-limit', 'w-withings'].includes(e.message)) $('wset').open = true;
  } finally {
    for (const b of ['wconn', 'wget', 'woff']) $(b).disabled = false;
    drawBody();
    drawHome();
  }
  return err;
}
async function myair(action, code) {
  let err = '';
  const all = ['airget', 'airoff', 'aircodego'];
  $('airmsg').textContent = action === 'myair' ? 'Връзка с myAir…' : 'Прекъсване…';
  for (const b of all) $(b).disabled = true;
  try {
    await ensure();
    const r = await cloud.bridge(st.wurl, action, 0, 0, code);
    $('aircode').value = '';
    $('aircodebox').hidden = true;
    if (action === 'myairoff') {
      st.air = B.cleanAir(null);
      store.set('airOff', Date.now());
      $('airmsg').textContent = 'Данните от myAir са изтрити от приложението, а имейлът и паролата от скрипта.';
    } else {
      st.air = B.mergeAir(st.air, r);
      $('airmsg').textContent = '';
    }
    store.set('air', st.air);
    store.set('dirty', true);
    syncSoon();
  } catch (e) {
    err = $('airmsg').textContent = why(e);
    if (e.message === 'm-code') {
      $('aircodebox').hidden = false;
      $('aircode').focus();
    } else if (e.message !== 'm-badcode') $('aircodebox').hidden = true;
  } finally {
    for (const b of all) $(b).disabled = false;
    drawAir();
    drawHome();
  }
  return err;
}
function addWalk(min) {
  const [y, m, d] = $('wdate').value.split('-').map(Number),
    now = new Date(),
    t = y
      ? new Date(y, m - 1, d, now.getHours(), now.getMinutes(), now.getSeconds(), now.getMilliseconds()).getTime()
      : NaN;
  if (!(t <= Date.now())) {
    $('walkmsg').textContent = 'Изберете днешен или минал ден.';
    return;
  }
  saveLog([J.walkOf(t, min, Date.now())]);
  drawLog();
  $('walkmsg').textContent = `Добавени са ${min} минути за ${dm(t)}.`;
  syncSoon();
}

// ───────── Вход и синхронизация ─────────
const WHY = {
  offline: 'Няма връзка с Google. Проверете интернета и опитайте отново.',
  denied: 'Входът не беше разрешен.',
  scope: 'Отбележете и достъпа до данните на приложението в Drive. Без него дневникът не може да се пази в профила ви.',
  popup: 'Браузърът спря прозореца на Google. Разрешете изскачащите прозорци и опитайте отново.',
  console:
    'Google още не познава това приложение. Настройката в Google Cloud липсва или още не е влязла в сила. Опитайте отново след няколко минути.',
  nogoogle: 'На този телефон няма услуги на Google. Приложението работи и без вход.',
  android:
    'Android не успя да ви впише. Проверете дали профилът ви в Google е наред в настройките на телефона и опитайте отново.',
  closed: 'Прозорецът на Google беше затворен. Опитайте отново.',
  calscope: 'Отбележете и достъпа до календара, за да се запишат тренировките.',
  other: 'Избрахте друг профил. Излезте от този профил и влезте с другия.',
  'u-empty': 'Поставете адреса на скрипта. Той завършва на /exec.',
  'u-page':
    'Това е адресът за Withings. Тук се поставя адресът на скрипта, който започва с https://script.google.com/ и завършва на /exec.',
  'u-dev': 'Това е пробният адрес. Нужен е този, който завършва на /exec, от „Deploy“, „Manage deployments“.',
  'u-edit': 'Това е адресът на редактора. Нужен е този, който завършва на /exec, от „Deploy“, „Manage deployments“.',
  'u-bad': 'Адресът не е пълен. Трябва да започва с https://script.google.com/ и да завършва на /exec.',
  'w-net':
    'Браузърът не стигна до скрипта. Проверете интернета и дали някоя защита или разширение не спира script.google.com.',
  'w-page':
    'Адресът се отваря, но скриптът не върна данни. Проверете дали достъпът е „Anyone“ и пуснете „setup“ в редактора.',
  'w-old':
    'Скриптът е със стария код. Поставете новия, после „Deploy“, „Manage deployments“, молива, „New version“ и „Deploy“.',
  'w-action':
    'Скриптът е със стария код. Поставете новия, после „Deploy“, „Manage deployments“, молива, „New version“ и „Deploy“.',
  'w-server': 'Скриптът спря с грешка. Пуснете „setup“ в редактора, разрешете достъпа и опитайте отново.',
  'w-withings': 'Withings върна грешка. Опитайте отново след малко.',
  'w-owner': 'Скриптът приема само собственика си. Влезте с Google профила, в който е създаден.',
  'w-setup': 'В скрипта липсват ключовете от Withings.',
  'w-login': 'Withings иска ново разрешение. Отворете „Връзка с Withings“ и докоснете „Свържи“.',
  'w-limit': 'Withings ограничи заявките. Опитайте след десет минути.',
  'm-setup': 'В скрипта липсват MYAIR_EMAIL и MYAIR_PASSWORD. Добавете ги в „Project Settings“, „Script properties“.',
  'm-login':
    'myAir не прие имейла или паролата. Проверете ги в „Script properties“, преди да опитате пак, за да не се заключи профилът ви.',
  'm-code': 'myAir ви изпрати код по имейл. Въведете го тук до 5 минути.',
  'm-badcode': 'Кодът не е верен. Проверете го и опитайте пак.',
  'm-late': 'Кодът вече не важи. Докоснете бутона, за да получите нов.',
  'm-limit': 'myAir ограничи заявките. Опитайте след час.',
  'm-locked': 'Профилът ви в myAir е заключен. Отключете го от сайта на myAir.',
  'm-account': 'myAir иска нещо от вас. Влезте в сайта му, приемете новите условия, ако има такива, и опитайте пак.',
  'm-down': 'myAir временно не работи. Опитайте по-късно.',
  'm-changed': 'myAir отговори неочаквано. Вероятно ResMed е променил сайта и връзката трябва да се поправи.',
  expired: 'Входът изтече. Докоснете „Синхронизирай“.',
};
const why = (e) =>
  (cloud.native && e.message === 'w-owner'
    ? 'Скриптът не прие приложението. Сложете в него новия код и пуснете „New version“, или влезте с профила, в който е създаден.'
    : WHY[e.message]) ?? 'Google не отговори както трябва. Опитайте отново след малко.';
const SITE = 'https://grainovski.github.io/morning-training/'; // адресът на уеб версията, за връзките от приложението за Android
let busy = null,
  note = '';
function drawSync() {
  $('incard').hidden = !cloud.native || !!user;
  $('sync').hidden = $('syncbtn').hidden = !user;
  if (!user) return;
  $('syncbtn').disabled = !!busy;
  const at = store.get('syncAt', 0);
  $('sync').textContent = busy
    ? 'Синхронизиране…'
    : note ||
      (store.get('dirty', false) || !at
        ? 'Има промени, които още не са в профила ви.'
        : `Дневникът е синхронизиран на ${dm(at)} в ${pad(new Date(at).getHours())}:${pad(new Date(at).getMinutes())}.`);
}
/** Всичко, което се пази в Drive. За единичните стойности печели по-новата промяна. */
const giveDoc = () => ({
  v: 2,
  log: st.log,
  kg: st.kg,
  kgAt: store.get('kgAt', 0),
  cm: st.cm,
  cmAt: store.get('cmAt', 0),
  prog: st.prog,
  cal: st.cal,
  wurl: st.wurl,
  wurlAt: store.get('wurlAt', 0),
  health: st.health,
  healthOff: store.get('healthOff', 0),
  air: st.air,
  airOff: store.get('airOff', 0),
  reps: st.reps,
});
function takeDoc(d) {
  if (!d || typeof d !== 'object') return;
  st.log = J.merge(st.log, Array.isArray(d.log) ? d.log : []);
  for (const [k, ok] of [
    ['kg', B.okKg],
    ['cm', B.okCm],
  ])
    if (ok(d[k]) && (d[k + 'At'] ?? 0) > store.get(k + 'At', 0)) {
      st[k] = d[k];
      store.set(k, d[k]);
      store.set(k + 'At', d[k + 'At']);
    }
  st.reps = R.mergeReps(st.reps, d.reps, Date.now());
  store.set('reps', st.reps);
  const p = W.cleanProgram(d.prog);
  if (p && p.u > (st.prog?.u ?? 0)) {
    st.prog = p;
    store.set('prog', p);
    st.minutes = p.minutes;
    store.set('minutes', p.minutes);
  }
  if (d.cal && typeof d.cal.id === 'string' && (d.cal.at ?? 0) > (st.cal?.at ?? 0)) {
    st.cal = { id: d.cal.id, u: +d.cal.u || 0, at: +d.cal.at };
    store.set('cal', st.cal);
  }
  if ((d.wurl === '' || cloud.BRIDGE.test(d.wurl)) && (d.wurlAt ?? 0) > store.get('wurlAt', 0)) {
    st.wurl = d.wurl;
    store.set('wurl', d.wurl);
    store.set('wurlAt', d.wurlAt);
  }
  const off = Math.max(d.healthOff ?? 0, store.get('healthOff', 0)),
    use = (h) => ((h?.at ?? 0) > off ? h : null);
  store.set('healthOff', off);
  st.health = B.mergeHealth(use(st.health), use(d.health));
  store.set('health', st.health);
  const aoff = Math.max(d.airOff ?? 0, store.get('airOff', 0)),
    useA = (a) => ((a?.at ?? 0) > aoff ? a : null);
  store.set('airOff', aoff);
  st.air = B.mergeAir(useA(st.air), useA(d.air));
  store.set('air', st.air);
}
function sync() {
  return (busy ??= (async () => {
    const sub = user.sub;
    note = '';
    drawSync();
    try {
      const { id, docs } = await cloud.read();
      if (user?.sub !== sub) return;
      for (const d of docs) takeDoc(d);
      store.set('log', st.log);
      const doc = giveDoc(),
        sent = JSON.stringify(doc);
      await cloud.write(id, doc);
      if (user?.sub !== sub) return;
      if (JSON.stringify(giveDoc()) === sent) store.set('dirty', false);
      store.set('syncAt', Date.now());
    } catch (e) {
      note = why(e);
    } finally {
      busy = null;
      drawSync();
      drawHome();
      if (!$('log').hidden) drawLog();
      if (!$('vitals').hidden) drawBody();
      if (!$('done').hidden) drawDone();
      if (!$('prog').hidden) drawProg();
    }
  })());
}
/** Праща промените, ако входът още важи; иначе остават на устройството до „Синхронизирай“. */
function syncSoon() {
  if (user && cloud.hasToken()) (busy ?? Promise.resolve()).then(sync);
  else quietSync();
}
/** В приложението за Android достъпът се подновява без прозорец, затова дневникът се синхронизира сам. */
let quieting = false;
async function quietSync() {
  if (!cloud.native || !user || quieting) return;
  quieting = true;
  const sub = user.sub;
  try {
    if (!cloud.hasToken()) {
      await cloud.signIn(user.email, '', true);
      if ((await cloud.me()).sub !== sub || user?.sub !== sub) return cloud.forget();
    }
    await busy;
    await sync();
  } catch {
    /* остава „Има промени“ и бутонът „Синхронизирай“ */
  } finally {
    quieting = false;
  }
}
// ───────── Нова версия на приложението за Android: само съобщение, инсталира човекът ─────────
const [verCode] = (window.AndroidApp?.version?.() || '').split(' ');
let verAt = 0;
async function checkVersion() {
  if (!+verCode || Date.now() - verAt < 6 * 36e5) return;
  let n;
  try {
    n = await (await fetch(SITE + 'android/version.json', { cache: 'no-store' })).json();
    verAt = Date.now();
  } catch {
    return;
  } // без интернет: при следващото отваряне
  const later = read('later', null),
    fresh = Number.isInteger(n?.code) && n.code > +verCode && /^[\d.]{1,12}$/.test(n.name);
  $('newver').hidden = !fresh || (later?.code === n.code && Date.now() - later.at < 3 * 864e5);
  if (!fresh) return;
  $('newname').textContent = `Има нова версия ${n.name}`;
  $('newtext').textContent =
    'Инсталира се върху сегашното приложение. Не го изтривайте, за да останат тренировките ви.';
  $('newget').onclick = () => {
    window.AndroidApp.open(`${SITE}android/morning-training.apk?v=${n.code}`);
    $('newtext').textContent =
      'Файлът се изтегля през браузъра. Отворете го от известието или от „Изтегляния“ и потвърдете инсталирането. Не изтривайте сегашното приложение.';
  };
  $('newlater').onclick = () => {
    localStorage.setItem('mt.later', JSON.stringify({ code: n.code, at: Date.now() }));
    $('newver').hidden = true;
  };
}
/** Отговорът от Withings, върнат от браузъра в приложението за Android. */
async function withingsBack() {
  let r, w;
  try {
    r = JSON.parse(window.AndroidApp.returned() || 'null');
    w = JSON.parse(localStorage.getItem('mt.withings'));
  } catch {
    /* непознат отговор */
  }
  if (!r) return;
  tab('vitals');
  if (!r.code || !w || r.state !== w.state || !cloud.BRIDGE.test(w.url)) {
    $('wmsg').textContent = 'Връзката не е започната от това приложение или е изтекла. Докоснете „Свържи“ отново.';
    return;
  }
  localStorage.removeItem('mt.withings');
  $('wmsg').textContent = 'Свързване…';
  try {
    await cloud.bridge(w.url, 'code', 0, 0, r.code, r.state);
  } catch (e) {
    $('wmsg').textContent = e.message === 'w-state' ? 'Заявката е изтекла. Докоснете „Свържи“ отново.' : why(e);
    return;
  }
  if (user && st.wurl) withings('data');
}
/** Записаното без вход, докато човекът влезе и реши дали да го добави. */
const PAST = 'mt.old',
  SEEN = 'mt.oldDone';
const past = () => {
  try {
    const p = JSON.parse(localStorage.getItem(PAST));
    return p && J.live(J.merge([], p.d.log)).length ? p : null;
  } catch {
    return null;
  }
};
let asked = false;
/** Записаното на телефона без вход (и от версиите до 1.7) се предлага за добавяне след входа. */
function keepLocal() {
  const d = {};
  for (const k of ['log', 'kg', 'kgAt', 'cm', 'cmAt', 'prog', 'reps']) {
    const v = read(k, null);
    if (v !== null) d[k] = v;
  }
  const log = J.live(J.merge([], Array.isArray(d.log) ? d.log : []));
  if (!log.length) return;
  const key = `${log.length}.${Math.max(...log.map((e) => e.u))}`;
  if (localStorage.getItem(SEEN) !== key) localStorage.setItem(PAST, JSON.stringify({ d, key }));
  asked = false;
}
function drawOld() {
  const p = past(),
    n = p ? J.live(J.merge([], p.d.log)).length : 0;
  $('oldbox').hidden = !p || !user;
  $('oldtext').textContent =
    n === 1
      ? 'На този телефон има 1 запис, направен без вход.'
      : `На този телефон има ${n} записа, направени без вход.`;
}
/** Пита веднъж при отваряне; после бутонът остава в „Дневник“. */
function offerOld() {
  let p = past();
  if (p && user) {
    const have = new Set(st.log.map((e) => e.id));
    if (J.live(J.merge([], p.d.log)).every((e) => have.has(e.id))) {
      localStorage.setItem(SEEN, p.key);
      localStorage.removeItem(PAST);
      p = null;
    }
  } // вече са в дневника
  drawOld();
  if (!p || !user || asked) return;
  asked = true;
  if (!p.asked) {
    localStorage.setItem(PAST, JSON.stringify({ ...p, asked: true }));
    ask(`${$('oldtext').textContent} Да добавя ли записаното към вашия дневник?`, addOld, 'Добави', true);
  }
}
function addOld() {
  const p = past();
  if (!p || !user) return;
  const { log, kg, kgAt, cm, cmAt, prog, reps } = p.d;
  takeDoc({ log, kg, kgAt, cm, cmAt, prog, reps });
  if (!store.set('log', st.log)) return;
  store.set('dirty', true);
  localStorage.setItem(SEEN, p.key);
  localStorage.removeItem(PAST);
  st.kind = today().kind;
  drawOld();
  drawHome();
  drawLog();
  syncSoon();
}
async function login() {
  $('glogin').disabled = true;
  $('loginerr').textContent = '';
  try {
    await cloud.signIn();
    const u = await cloud.me();
    if (cloud.native) keepLocal();
    user = u;
    localStorage.setItem('mt.user', JSON.stringify(u));
    loadPrefs();
    await sync();
    st.kind = today().kind;
    drawHome();
    go('home');
    offerOld();
  } catch (e) {
    cloud.forget();
    $('loginerr').textContent = why(e);
  } finally {
    $('glogin').disabled = false;
  }
}
async function resync() {
  try {
    if (!cloud.hasToken()) {
      await cloud.signIn(user.email);
      const u = await cloud.me();
      if (u.sub !== user.sub) {
        cloud.forget();
        note = 'Избрахте друг профил. Излезте от този профил и влезте с другия.';
        return drawSync();
      }
    }
    await sync();
  } catch (e) {
    note = why(e);
    drawSync();
  }
}
function logout() {
  draft = null;
  cloud.forget();
  user = null;
  localStorage.removeItem('mt.user');
  loadPrefs();
  go('login');
}
async function wipe() {
  if (user) {
    try {
      await ensure(st.cal?.id ? cloud.CAL : '');
      await busy;
      await sync();
      if (note) throw new Error(note);
      if (st.cal?.id) await ensure(cloud.CAL);
      if (st.wurl)
        await Promise.all([
          cloud.bridge(st.wurl, 'disconnect').catch(() => {}),
          st.air.at ? cloud.bridge(st.wurl, 'myairoff').catch(() => {}) : 0,
        ]);
      if (st.cal?.id) await cloud.dropCalendar(st.cal.id);
      await cloud.wipe();
    } catch (e) {
      note = 'Данните не са изтрити. ' + (note || why(e));
      return drawSync();
    }
  }
  const o = past();
  if (o) {
    localStorage.setItem(SEEN, o.key);
    localStorage.removeItem(PAST);
    drawOld();
  }
  const p = 'mt.' + own('');
  for (const k of Object.keys(localStorage)) if (k.startsWith(p)) localStorage.removeItem(k);
  if (user) {
    cloud.forget(true);
    return logout();
  }
  loadPrefs();
  drawHome();
  drawLog();
}

window.androidBack = () => {
  if (!$('sounds').hidden) {
    $('sounds').hidden = true;
    return true;
  }
  const s = document.body.dataset.screen;
  if (s === 'player') {
    back();
    return true;
  }
  if (!$('ask').hidden) {
    $('ask').hidden = true;
    return true;
  }
  if (s === 'login' && cloud.native && read('nologin', 0)) {
    tab('home');
    return true;
  }
  if (s === 'about') {
    $('aboutback').click();
    return true;
  }
  if (s === 'plan') {
    $('edit').click();
    return true;
  }
  if (['setup', 'done', 'log', 'prog', 'vitals'].includes(s)) {
    tab('home');
    return true;
  }
  return false;
};
function back() {
  if (st.mode === 'preview') return go('plan');
  pause(true);
  $('quit').hidden = false;
  $('quitno').focus();
}

function wire() {
  for (const b of document.querySelectorAll('[data-kit]'))
    b.onclick = () => {
      const k = b.dataset.kit;
      st.kit = st.kit.includes(k) ? st.kit.filter((x) => x !== k) : [...st.kit, k];
      save();
      drawHome();
    };
  $('nokit').onclick = () => {
    st.kit = [];
    save();
    drawHome();
  };
  for (const b of document.querySelectorAll('[data-min]'))
    b.onclick = () => {
      st.minutes = +b.dataset.min;
      save();
      drawHome();
    };
  for (const b of document.querySelectorAll('[data-level]'))
    b.onclick = () => {
      st.level = b.dataset.level;
      save();
      drawHome();
    };
  for (const b of document.querySelectorAll('[data-kind]'))
    b.onclick = () => {
      st.kind = b.dataset.kind;
      drawHome();
    };
  for (const b of document.querySelectorAll('[data-walk]')) b.onclick = () => addWalk(+b.dataset.walk);
  for (const b of document.querySelectorAll('[data-feel]'))
    b.onclick = () => {
      st.done = { ...st.done, feel: +b.dataset.feel, u: Date.now() };
      saveLog([st.done]);
      drawDone();
      drawHome();
      syncSoon();
    };
  $('weekcard').onclick = $('tolog').onclick = () => tab('log');
  for (const b of document.querySelectorAll('[data-go]')) b.onclick = () => tab(b.dataset.go);
  $('refresh').onclick = refreshAll;
  $('startnow').onclick = () => {
    const p = todayRep();
    if (p && p.kind === st.kind) useRep(p);
    else make();
    start();
  };
  $('change').onclick = () => {
    const p = todayRep();
    if (p && p.kind === st.kind) {
      useRep(p);
      go('plan');
    } else go('setup');
  };
  $('repoff').onclick = () => {
    const p = todayRep();
    if (p) unrepeat(p, () => {});
  };
  $('repgo').onclick = () => {
    const h = repBy(st.done),
      show = () => {};
    if (h) unrepeat(h, show);
    else repeat(st.done, show);
  };
  $('setback').onclick = () => tab('home');
  $('kg1ok').onclick = () => {
    if (setKg('kg1', 'kg1err')) drawDone();
  };
  $('kg2ok').onclick = () => {
    if (setCm() && setKg('kg2', 'kg2err')) {
      drawBody();
      drawHome();
    }
  };
  $('progdef').onclick = () => setProg({ ...W.fresh(), time: st.prog.time });
  $('ptime').onchange = () => ($('ptime').value ? setProg({ time: $('ptime').value }) : drawProg());
  $('pmin').onchange = () => setProg({ minutes: +$('pmin').value });
  $('pwalk').onchange = () => setProg({ walk: +$('pwalk').value });
  $('calgo').onclick = () => toCalendar(false);
  $('caloff').onclick = () =>
    ask('Да махна ли календара „Сутрешна тренировка“ с всички тренировки в него?', () => toCalendar(true));
  $('wurl').oninput = () => {
    draft = $('wurl').value;
  };
  $('wconn').onclick = () => withings('connect');
  $('wget').onclick = () => withings('data');
  $('airget').onclick = () => myair('myair');
  $('aircodego').onclick = () => myair('myair', $('aircode').value.replace(/\s/g, '') || '0');
  $('airoff').onclick = () =>
    ask('Да изтрия ли данните от myAir от приложението, а имейла и паролата от скрипта?', () => myair('myairoff'));
  $('woff').onclick = () =>
    ask('Да прекъсна ли връзката и да изтрия ли данните от Withings от приложението?', () => withings('disconnect'));
  $('glogin').onclick = login;
  $('logout').onclick = logout;
  $('syncbtn').onclick = resync;
  $('wipe').onclick = () =>
    ask(
      user
        ? 'Да изтрия ли всичко: дневника, програмата, здравните данни, календара на приложението и копието в Google Drive? Това не може да се върне.'
        : 'Да изтрия ли дневника, програмата и данните за тялото от това устройство? Това не може да се върне.',
      wipe,
    );
  $('make').onclick = make;
  $('again').onclick = make;
  $('edit').onclick = () => {
    dropRep();
    drawHome();
    go('setup');
  };
  $('start').onclick = start;
  $('back').onclick = back;
  $('play').onclick = () => pause();
  $('home2').onclick = () => tab('home');
  $('fwd').onclick = () => {
    if (st.i + 1 < st.tl.length) {
      st.i++;
      enter();
    } else finish(Object.values(st.acc).reduce((a, b) => a + b, 0) > total(st.tl) * 0.8);
  };
  $('prev').onclick = () => {
    if (st.phase === 'prep' && st.i) st.i--;
    enter();
  };
  $('quityes').onclick = leave;
  $('quitno').onclick = () => {
    $('quit').hidden = true;
    pause(false);
  };
  const v = () => {
    for (const [k, t] of [
      ['voice', 'Указания'],
      ['cheers', 'Насърчаване'],
      ['music', 'Музика'],
    ]) {
      const on = st[k === 'cheers' ? 'cheer' : k];
      press($(k), on);
      $(k).textContent = `${t}: ${on ? 'да' : 'не'}`;
    }
    for (const b of document.querySelectorAll('[data-vol]')) {
      press(b, +b.dataset.vol === st.vol);
      b.disabled = !st.music;
    }
    $('sound').textContent = st.voice || st.cheer || st.music ? 'Звук' : 'Без звук';
  };
  const flip = (k, after) => () => {
    st[k] = !st[k];
    store.set(k, st[k]);
    v();
    after?.();
  };
  v();
  $('voice').onclick = flip('voice', () => {
    if (!st.voice) hush();
  });
  $('cheers').onclick = flip('cheer', () => {
    if (!st.cheer) $('cheer').hidden = true;
  });
  $('music').onclick = flip('music', () => tune(clock));
  for (const b of document.querySelectorAll('[data-vol]'))
    b.onclick = () => {
      st.vol = +b.dataset.vol;
      store.set('vol', st.vol);
      band?.volume(VOL[st.vol]);
      v();
    };
  $('sound').onclick = () => {
    v();
    $('novoice').hidden = canTalk();
    $('sounds').hidden = false;
    $('soundok').focus();
  };
  $('soundok').onclick = () => {
    $('sounds').hidden = true;
    $('sound').focus();
  };
  $('view').onclick = () => {
    st.view = (st.view + 1) % 4;
    cam.az = st.view * 90;
    dirty = true;
    $('hint').classList.add('gone');
  };
  addEventListener('keydown', (e) => {
    if ($('player').hidden || (e.target.closest?.('button') && e.code === 'Space')) return;
    if (!$('sounds').hidden) {
      if (e.code === 'Escape') $('soundok').click();
      return;
    }
    if (e.code === 'Space') {
      e.preventDefault();
      pause();
    }
    if (e.code === 'ArrowRight' && st.mode === 'run') $('fwd').click();
    if (e.code === 'ArrowLeft' && st.mode === 'run') $('prev').click();
    if (e.code === 'Escape' && $('quit').hidden) back();
  });
  addEventListener('storage', (e) => {
    if (e.key === 'mt.wdone' && e.newValue && user && st.wurl && cloud.hasToken()) withings('data');
  }); // страницата за връщане от Withings е готова
  const V = window.MT_CONFIG;
  $('aver').textContent =
    `Версия ${V.version} от ${new Date(V.released + 'T12:00').toLocaleDateString('bg-BG', { day: 'numeric', month: 'long', year: 'numeric' })}`;
  let from = 'home';
  for (const b of document.querySelectorAll('[data-about]'))
    b.onclick = () => {
      from = document.body.dataset.screen;
      go('about');
    };
  $('aboutback').onclick = () => (from === 'login' ? go('login') : tab('home'));
  $('oldgo').onclick = addOld;
  $('nologin').hidden = !cloud.native;
  $('nologin').onclick = () => {
    localStorage.setItem('mt.nologin', '1');
    drawHome();
    go('home');
  };
  $('ingo').onclick = () => go('login');
  if (cloud.native) {
    for (const a of document.querySelectorAll('a[href="privacy.html"]')) a.href = SITE + 'privacy.html';
    window.MTapp.returned = withingsBack;
    addEventListener('online', () => {
      quietSync();
      checkVersion();
    });
  }
  if (/Android/.test(navigator.userAgent) && !window.AndroidVoice) {
    // бутонът „Назад“ на телефона връща екран, вместо да затваря приложението
    addEventListener('click', () => {
      if (!history.state?.mt) history.pushState({ mt: 1 }, '');
    });
    addEventListener('popstate', () => {
      if (history.state?.mt) return;
      if (window.androidBack()) history.pushState({ mt: 1 }, '');
      else history.back();
    });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause(true);
    else {
      if (cloud.native) checkVersion();
      if (document.body.dataset.screen === 'home') drawHome();
      if (cloud.native && user && (store.get('dirty', false) || Date.now() - store.get('syncAt', 0) > 9e5)) quietSync();
    }
  });
}
async function main() {
  drawHome();
  wire();
  go(cloud.enabled && !user && !(cloud.native && read('nologin', 0)) ? 'login' : 'home');
  if (cloud.native) {
    quietSync();
    withingsBack();
    checkVersion();
  }
  if (cloud.enabled && !cloud.native) {
    cloud.load().catch(() => {});
    addEventListener('online', () => cloud.load().catch(() => {}));
    navigator.serviceWorker?.register('sw.js').catch(() => {});
  }
  const D = window.MT_DATA,
    u8 = Uint8Array.from(atob(D.bin), (c) => c.charCodeAt(0));
  try {
    S = await makeStage($('stage'), { meta: D.meta, bin: u8.buffer, tex: D.tex }, {});
  } catch (e) {
    console.error(e);
    $('make').textContent = $('startnow').textContent = 'Триизмерната графика не е достъпна';
    $('nogl').hidden = false;
    return;
  }
  S.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  bindDrag();
  $('make').disabled = false;
  $('make').textContent = 'Състави тренировка';
  drawHome();
  requestAnimationFrame(draw);
}
window.MT = {
  st,
  audio: () => ({ ac, band }),
  expire: () => cloud.forget(),
  S: () => S,
  start,
  finish,
  step: (dt) => tick(dt),
  EX,
  INFO,
};
main();

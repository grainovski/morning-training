// Рисуване на фигурата, камерата и малките картинки
import { EX } from './exercises.js';
import { INFO } from './info.js';
import { sample, cycle, mirror } from './poses.js';
import { $, S, animOf, st, thumbs } from './state.js';
import { tick } from './player.js';
import { thumbAt } from './guide.js';

export let cam = { az: 0, el: 0, zoom: 1 },
  clock = 0,
  last = 0,
  flip = false,
  blinkAt = 2,
  dirty = true;
/** Следващият кадър се рисува, дори когато е пауза. */
export const redraw = () => (dirty = true);
/** Огледално изпълнение: втората половина на едностранните упражнения. */
export const setFlip = (on) => (flip = on);
export const rewind = () => (clock = 0);
let track = null;
/** Кадрите на водено движение: вървят по таймера на тренировката, а не по часовника на анимацията. */
export const setTrack = (keys) => (track = keys ?? null);
/** Гледа ли се фигурата отпред: тогава нейната лява страна е отдясно на екрана. */
export const front = () => {
  const a = EX[animOf(st.shown)];
  return Math.cos((((a.face ?? 0) - (a.cam?.az ?? 0) - cam.az) * Math.PI) / 180) >= -0.01;
};
export function showEx(id) {
  track = null;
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
let gap = 16.7, // колко често екранът се опреснява, в милисекунди
  skipped = 0,
  held = 0,
  painted = 0;
/** Екран с 90, 120 или 144 кадъра в секунда не показва повече подробности, а загрява телефона: рисува се през кадър. */
const stride = () => Math.round(16.7 / gap);
export function draw(now) {
  requestAnimationFrame(draw);
  const ms = now - last,
    real = Math.min(2, ms / 1000 || 0),
    dt = Math.min(0.1, real);
  last = now; // таймерът върви по истинското време
  if (ms > 2 && ms < 40) gap = gap * 0.95 + ms * 0.05;
  if (!S || !st.shown || $('player').hidden) return;
  tick(real);
  if ($('player').hidden) return;
  if (!st.paused) clock += dt * (INFO[st.shown].slow ?? 1);
  held += dt;
  const box = canvasSize();
  // на пауза се рисува само при завъртане или промяна на размера, и веднъж в секундата за всеки случай
  if (!dirty && (st.paused ? now - painted < 1000 : ++skipped < stride())) return;
  paint(S, st.shown, track ? st.t : clock, flip, box);
  if (!st.paused) perf(Math.min(0.1, held));
  held = skipped = 0;
  painted = now;
  dirty = false;
}
function paint(S, id, time, flip, [w, h], raw = false) {
  let a = EX[animOf(id)],
    p = sample((!raw && track) || a.keys, time);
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
    dirty = true;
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
export function bindDrag() {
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
export function thumb(id) {
  if (thumbs[id]) return thumbs[id];
  const a = EX[animOf(id)],
    old = S.renderer.getPixelRatio();
  S.renderer.setPixelRatio(1);
  S.renderer.setSize(176, 176, false);
  // най-показателният кадър е този, който е най-далеч от началната поза
  paint(
    S,
    id,
    a.guide ? thumbAt(a.guide.full) : cycle(a.keys) * (a.keys.length > 5 && a.keys.length % 2 === 0 ? 0.25 : 0.5),
    false,
    [176, 176],
    true,
  );
  const c = document.createElement('canvas');
  c.width = c.height = 176;
  c.getContext('2d').drawImage(S.renderer.domElement, 0, 0);
  thumbs[id] = c.toDataURL('image/jpeg', 0.85);
  S.renderer.setPixelRatio(old);
  size = [0, 0];
  paint.id = null;
  return thumbs[id];
}

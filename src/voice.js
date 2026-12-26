// Звук, глас, музика и насърчаване
import { EX } from './exercises.js';
import { INFO } from './info.js';
import * as R from './repeat.js';
import * as M from './music.js';
import * as Ch from './cheer.js';
import { cycle } from './poses.js';
import { BEAT } from './guide.js';
import { $, animOf, st } from './state.js';
import { step } from './player.js';

export let ac = null,
  band = null,
  talk = 0; // talk: докога се говори
/** Браузърът пуска звук само след докосване, затова се вика от бутоните. */
export function audio() {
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
export const beep = (f = 880, d = 0.12, v = 0.18) => {
  if (st.voice) ping(f, d, v);
};
const bg = () => window.speechSynthesis?.getVoices().find((v) => v.lang.toLowerCase().startsWith('bg'));
export const canTalk = () => (window.AndroidVoice ? window.AndroidVoice.ready?.() !== false : !!bg());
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
export const say = (text) => {
  if (st.voice) speak(text);
};
/** Командата за следващия такт: с глас, а без български глас с тон, който се качва с всеки такт. */
export const call = (text, n) => {
  if (st.voice && !speak(text)) ping([523, 587, 659, 784][n] ?? 523, 0.5, 0.12);
};
export const hush = () => {
  talk = 0;
  window.AndroidVoice?.stop();
  window.speechSynthesis?.cancel();
};
export const VOL = [0, 0.3, 0.6, 1];
/** Пуска музиката за сегашното упражнение или я спира, според състоянието. В почивката е без ударни. */
export function tune(phase = 0) {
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
        cycle: s.script ? BEAT : cycle(a.keys) / (INFO[s.id].slow ?? 1),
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
export function cheer(when) {
  if (!st.cheer) return;
  const text = Ch.pick(Ch.toneOf(M.styleOf(step().id, INFO[step().id].g)), when, told);
  $('cheer').textContent = text;
  $('cheer').hidden = false;
  clearTimeout(cheerOff);
  cheerOff = setTimeout(() => {
    $('cheer').hidden = true;
  }, 3600);
  if (step().script) return; // гласът казва тактовете и насърчаването остава само с надпис
  if (performance.now() >= talk && !speak(text)) {
    band?.duck(0.5);
    ping(784, 0.35, 0.09);
    ping(1175, 0.5, 0.07, 0.13);
  }
}
let lock = null;
export const awake = async (on) => {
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

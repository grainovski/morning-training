// Съобщение за нова версия: на Android и в браузъра
import { $, read } from './state.js';
import { SITE } from './sync.js';

const [verCode] = (window.AndroidApp?.version?.() || '').split(' ');
let verAt = 0;
export async function checkVersion() {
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
/** Уеб вариантът: новата версия вече е изтеглена и чака само презареждане. */
export let webUpdate = null;
export async function watchWeb() {
  const sw = navigator.serviceWorker;
  if (!sw) return;
  let had = !!sw.controller; // при първото отваряне няма стара версия
  sw.addEventListener('controllerchange', () => {
    if (had) {
      $('newname').textContent = 'Има нова версия';
      $('newtext').textContent = 'Вече е изтеглена. Дневникът ви остава.';
      $('newget').textContent = 'Обнови';
      $('newget').onclick = () => location.reload();
      $('newlater').onclick = () => {
        $('newver').hidden = true;
      };
      $('newver').hidden = false;
    }
    had = true;
  });
  const reg = await sw.register('sw.js');
  let at = Date.now();
  webUpdate = () => {
    if (Date.now() - at < 6 * 36e5) return;
    at = Date.now();
    reg.update().catch(() => {});
  };
}

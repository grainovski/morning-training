// Вход с Google и запис на дневника в скритата папка на приложението в Google Drive на самия човек.
// Няма собствен сървър: дневникът и теглото отиват само в Drive на влезлия.
const CLIENT = window.MT_CONFIG?.clientId ?? '', DRIVE = 'https://www.googleapis.com/auth/drive.appdata', FILE = 'morning-training.json';
export const enabled = !!CLIENT && (location.protocol === 'https:' || location.hostname === 'localhost');
export const CAL = 'https://www.googleapis.com/auth/calendar.app.created';
let token = '', until = 0, lib = null, granted = '';
export const hasToken = (scope) => !!token && Date.now() < until && (!scope || granted.split(' ').includes(scope));
export function load() {
  return lib ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = ok; s.onerror = () => { lib = null; s.remove(); no(new Error('offline')); }; document.head.append(s); });
}
/** Трябва да се извика направо от докосване, защото Google отваря прозорец. */
export function signIn(email, extra = '') {
  return new Promise((ok, no) => {
    if (!window.google?.accounts?.oauth2) return no(new Error('offline'));
    google.accounts.oauth2.initTokenClient({ client_id: CLIENT, scope: `openid email profile ${DRIVE} ${extra}`.trim(), prompt: email ? '' : 'select_account', ...(email ? { login_hint: email } : {}),
      callback: (r) => { if (r.error || !r.access_token) return no(new Error('denied')); if (!google.accounts.oauth2.hasGrantedAllScopes(r, DRIVE)) return no(new Error('scope')); if (extra && !google.accounts.oauth2.hasGrantedAllScopes(r, extra)) return no(new Error('calscope')); granted = r.scope ?? ''; token = r.access_token; until = Date.now() + (Number(r.expires_in) - 60) * 1000; ok(); },
      error_callback: (e) => no(new Error(e?.type === 'popup_failed_to_open' ? 'popup' : 'closed')) }).requestAccessToken();
  });
}
async function api(url, o = {}) {
  const r = await fetch(url, { ...o, headers: { ...o.headers, Authorization: `Bearer ${token}` } });
  if (r.status === 401) { token = ''; throw new Error('expired'); } if (!r.ok) { const e = new Error('http ' + r.status); e.status = r.status; throw e; } return r;
}
export async function me() { const u = await (await api('https://openidconnect.googleapis.com/v1/userinfo')).json(); if (!u.sub) throw new Error('user'); return { sub: String(u.sub), email: String(u.email ?? ''), name: String(u.given_name ?? u.name ?? '') }; }
const files = async () => (await (await api(`https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&orderBy=createdTime&fields=files(id)&q=${encodeURIComponent(`name='${FILE}'`)}`)).json()).files ?? [];
export async function read() { const ids = (await files()).map((f) => f.id), docs = []; for (const id of ids) docs.push(await (await api(`https://www.googleapis.com/drive/v3/files/${id}?alt=media`)).json()); return { id: ids[0], docs }; }
export async function write(id, doc) {
  const body = JSON.stringify(doc); if (id) return api(`https://www.googleapis.com/upload/drive/v3/files/${id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body });
  const f = new FormData(); f.append('metadata', new Blob([JSON.stringify({ name: FILE, parents: ['appDataFolder'] })], { type: 'application/json' })); f.append('file', new Blob([body], { type: 'application/json' }));
  return api('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', { method: 'POST', body: f });
}
export async function wipe() { for (const f of await files()) await api(`https://www.googleapis.com/drive/v3/files/${f.id}`, { method: 'DELETE' }); }
export function forget(revoke) { if (revoke && hasToken()) window.google?.accounts.oauth2.revoke(token, () => {}); token = ''; until = 0; }

// ───────── Google Calendar: само собствен календар на приложението, без достъп до останалите ─────────
const CALS = 'https://www.googleapis.com/calendar/v3/calendars', J = (method, o) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) });
const gone = (e) => e.status === 404 || e.status === 410;
/** Привежда календара към програмата; връща номера му. plan(existing) дава { put, del, add }. */
export async function calendar(id, zone, plan) {
  if (id) try { await api(`${CALS}/${encodeURIComponent(id)}`); } catch (e) { if (!gone(e)) throw e; id = ''; }
  if (!id) id = (await (await api(CALS, J('POST', { summary: 'Сутрешна тренировка', timeZone: zone }))).json()).id;
  const base = `${CALS}/${encodeURIComponent(id)}/events`, have = []; let page = '';
  do { const r = await (await api(`${base}?maxResults=250${page && '&pageToken=' + encodeURIComponent(page)}`)).json(); have.push(...(r.items ?? []).filter((e) => e.status !== 'cancelled' && !e.recurringEventId)); page = r.nextPageToken; } while (page);
  const { put, del, add } = plan(have);
  for (const [k, e] of put) await api(`${base}/${encodeURIComponent(k)}`, J('PUT', e)); for (const k of del) try { await api(`${base}/${encodeURIComponent(k)}`, { method: 'DELETE' }); } catch (e) { if (!gone(e)) throw e; } for (const e of add) await api(base, J('POST', e));
  return id;
}
export async function dropCalendar(id) { try { await api(`${CALS}/${encodeURIComponent(id)}`, { method: 'DELETE' }); } catch (e) { if (!gone(e)) throw e; } }

// ───────── Мост към Withings: скрипт в Google акаунта на самия човек ─────────
export const BRIDGE = /^https:\/\/script\.google\.com\/(macros|a\/macros\/[\w.-]+|a\/[\w.-]+\/macros)\/s\/[\w-]{20,200}\/exec$/;
/** Поставеният текст → чист адрес: без интервали, параметри и номер на профил (/u/0/). */
export const tidy = (t) => t.replace(/\s+/g, '').replace(/[?#].*$/, '').replace(/\/macros\/u\/\d+\//, '/macros/').replace(/\/+$/, '');
/** Какво не е наред с адреса; празно, ако е правилен. */
export const wrong = (u) => (!u ? 'u-empty' : BRIDGE.test(u) ? '' : /github\.io/.test(u) ? 'u-page' : /\/dev$/.test(u) ? 'u-dev' : /script\.google\.com\/.*(\/edit|\/home|\/projects)/.test(u) ? 'u-edit' : 'u-bad');
export async function bridge(url, action, since = 0, sleepSince = 0, code) {
  const bad = wrong(url); if (bad) throw new Error(bad); let r, text;
  // без заглавка: текстовата заявка минава без предварителна проверка от браузъра
  try { r = await fetch(url, { method: 'POST', credentials: 'omit', body: JSON.stringify({ action, since, sleepSince, code, token }) }); text = await r.text(); } catch {
    // браузърът не казва защо; пробна заявка различава недостъпен адрес от страница за грешка
    let up = false; try { await fetch(url, { mode: 'no-cors', credentials: 'omit' }); up = true; } catch { /* няма достъп */ } throw new Error(up ? 'w-page' : 'w-net');
  }
  try { r = JSON.parse(text); } catch { throw new Error('w-page'); }
  if (!r || typeof r !== 'object') throw new Error('w-page'); if (r.error) throw new Error(/^m-/.test(r.error) ? r.error : 'w-' + r.error); return r;
}

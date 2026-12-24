// Вход с Google и запис на дневника в скритата папка на приложението в Google Drive на самия човек.
// Няма собствен сървър: дневникът и теглото отиват само в Drive на влезлия.
const CLIENT = window.MT_CONFIG?.clientId ?? '', DRIVE = 'https://www.googleapis.com/auth/drive.appdata', FILE = 'morning-training.json';
export const enabled = !!CLIENT && (location.protocol === 'https:' || location.hostname === 'localhost');
let token = '', until = 0, lib = null;
export const hasToken = () => !!token && Date.now() < until;
export function load() {
  return lib ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = ok; s.onerror = () => { lib = null; s.remove(); no(new Error('offline')); }; document.head.append(s); });
}
/** Трябва да се извика направо от докосване, защото Google отваря прозорец. */
export function signIn(email) {
  return new Promise((ok, no) => {
    if (!window.google?.accounts?.oauth2) return no(new Error('offline'));
    google.accounts.oauth2.initTokenClient({ client_id: CLIENT, scope: `openid email profile ${DRIVE}`, prompt: email ? '' : 'select_account', ...(email ? { login_hint: email } : {}),
      callback: (r) => { if (r.error || !r.access_token) return no(new Error('denied')); if (!google.accounts.oauth2.hasGrantedAllScopes(r, DRIVE)) return no(new Error('scope')); token = r.access_token; until = Date.now() + (Number(r.expires_in) - 60) * 1000; ok(); },
      error_callback: (e) => no(new Error(e?.type === 'popup_failed_to_open' ? 'popup' : 'closed')) }).requestAccessToken();
  });
}
async function api(url, o = {}) {
  const r = await fetch(url, { ...o, headers: { ...o.headers, Authorization: `Bearer ${token}` } });
  if (r.status === 401) { token = ''; throw new Error('expired'); } if (!r.ok) throw new Error('http ' + r.status); return r;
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

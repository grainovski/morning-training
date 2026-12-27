// Вход с Google и запис на дневника в скритата папка на приложението в Google Drive на самия човек.
// Няма собствен сървър: дневникът и теглото отиват само в Drive на влезлия.
const CLIENT = window.MT_CONFIG?.clientId ?? '',
  DRIVE = 'https://www.googleapis.com/auth/drive.appdata',
  FILE = 'morning-training.json';
/** В приложението за Android входът минава през профилите на телефона (AccountManager), защото Google не го позволява във вградена страница. */
export const native = !!window.AndroidApp?.token;
export const enabled = native || (!!CLIENT && (location.protocol === 'https:' || location.hostname === 'localhost'));
export const CAL = 'https://www.googleapis.com/auth/calendar.app.created';
let token = '',
  until = 0,
  lib = null,
  granted = '';
export const hasToken = (scope) => !!token && Date.now() < until && (!scope || granted.split(' ').includes(scope));
export function load() {
  if (native) return Promise.resolve();
  return (lib ??= new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = ok;
    s.onerror = () => {
      lib = null;
      s.remove();
      no(new Error('offline'));
    };
    document.head.append(s);
  }));
}
const asks = new Map();
let askNo = 0;
if (native)
  window.MTapp = {
    token: (id, r) => {
      asks.get(id)?.(r);
      asks.delete(id);
    },
    returned: () => {},
  };
/** quiet: без прозорци, само ако човекът вече е дал разрешение. */
async function phone(email, extra, quiet) {
  const scope = `openid email profile ${DRIVE} ${extra}`.trim();
  for (let again = false; ; again = true) {
    const r = await new Promise((ok) => {
      asks.set(++askNo, ok);
      if (quiet) setTimeout(() => ok({ error: 'closed' }), 60000); // тихата заявка не бива да чака вечно
      window.AndroidApp.token(askNo, email ?? '', scope, !!quiet);
    });
    if (!r.token) {
      if (r.error?.startsWith('android:')) console.warn(r.error);
      throw new Error(
        /UNREGISTERED|INVALID_AUDIENCE|DEVELOPER|console/i.test(r.error)
          ? 'console'
          : r.error?.startsWith('android:')
            ? 'android'
            : r.error || 'denied',
      );
    }
    let i = null;
    try {
      const t = await http('https://oauth2.googleapis.com/tokeninfo', {
        method: 'POST',
        body: new URLSearchParams({ access_token: r.token }),
      });
      if (t.status < 500) i = JSON.parse(t.text);
    } catch {
      /* няма връзка */
    }
    if (!i) throw new Error('offline');
    const left = Number(i.expires_in) || 0,
      has = String(i.scope ?? '').split(' ');
    if (left < 600 && !again) {
      window.AndroidApp.drop(r.token);
      email = r.email;
      continue;
    } // телефонът пази достъпа до час; иска се нов
    if (left <= 60) throw new Error('expired');
    for (const [s, e] of [
      [DRIVE, 'scope'],
      [extra, 'calscope'],
    ])
      if (s && !has.includes(s)) {
        window.AndroidApp.drop(r.token);
        throw new Error(e);
      }
    granted = has.join(' ');
    token = r.token;
    until = Date.now() + (left - 60) * 1000;
    return;
  }
}
/** Трябва да се извика направо от докосване, защото Google отваря прозорец. */
export function signIn(email, extra = '', quiet = false) {
  if (native) return phone(email, extra, quiet);
  return new Promise((ok, no) => {
    if (!window.google?.accounts?.oauth2) return no(new Error('offline'));
    google.accounts.oauth2
      .initTokenClient({
        client_id: CLIENT,
        scope: `openid email profile ${DRIVE} ${extra}`.trim(),
        prompt: email ? '' : 'select_account',
        ...(email ? { login_hint: email } : {}),
        callback: (r) => {
          if (r.error || !r.access_token) return no(new Error('denied'));
          if (!google.accounts.oauth2.hasGrantedAllScopes(r, DRIVE)) return no(new Error('scope'));
          if (extra && !google.accounts.oauth2.hasGrantedAllScopes(r, extra)) return no(new Error('calscope'));
          granted = r.scope ?? '';
          token = r.access_token;
          until = Date.now() + (Number(r.expires_in) - 60) * 1000;
          ok();
        },
        error_callback: (e) => no(new Error(e?.type === 'popup_failed_to_open' ? 'popup' : 'closed')),
      })
      .requestAccessToken();
  });
}
/** Заявка с краен срок, включително за тялото на отговора: увиснала връзка не бива да спира следващите. */
async function http(url, o = {}, ms = 30000) {
  const c = new AbortController(),
    t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(url, { ...o, signal: c.signal });
    return { status: r.status, ok: r.ok, text: await r.text() };
  } catch {
    throw new Error(c.signal.aborted ? 'timeout' : 'offline');
  } finally {
    clearTimeout(t);
  }
}
/** Заявка към Google с достъпа на човека; връща прочетения отговор. */
async function api(url, o = {}, ms) {
  const r = await http(url, { ...o, headers: { ...o.headers, Authorization: `Bearer ${token}` } }, ms);
  if (r.status === 401) {
    if (native) window.AndroidApp.drop(token);
    token = '';
    throw new Error('expired');
  }
  if (!r.ok) {
    const e = new Error('http ' + r.status);
    e.status = r.status;
    throw e;
  }
  return r.text ? JSON.parse(r.text) : null;
}
export async function me() {
  const u = await api('https://openidconnect.googleapis.com/v1/userinfo');
  if (!u.sub) throw new Error('user');
  return { sub: String(u.sub), email: String(u.email ?? ''), name: String(u.given_name ?? u.name ?? '') };
}
const DRIVE_FILES = 'https://www.googleapis.com/drive/v3/files',
  UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files',
  FIELDS = 'id,md5Checksum';
const files = async () =>
  (
    await api(
      `${DRIVE_FILES}?spaces=appDataFolder&orderBy=createdTime&fields=files(${FIELDS})&q=${encodeURIComponent(`name='${FILE}'`)}`,
    )
  )?.files ?? [];
/** Контролната сума на дневника в Drive: по нея личи дали друго устройство го е променило. */
export const sum = async () => (await files())[0]?.md5Checksum;
export async function read() {
  const all = await files(),
    docs = [];
  for (const f of all) docs.push(await api(`${DRIVE_FILES}/${f.id}?alt=media`));
  return { id: all[0]?.id, sum: all[0]?.md5Checksum, docs };
}
/** Записва и връща новата контролна сума. */
export async function write(id, doc) {
  const body = JSON.stringify(doc);
  if (id)
    return (
      await api(
        `${UPLOAD}/${id}?uploadType=media&fields=${FIELDS}`,
        { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body },
        60000,
      )
    )?.md5Checksum;
  const f = new FormData();
  f.append(
    'metadata',
    new Blob([JSON.stringify({ name: FILE, parents: ['appDataFolder'] })], { type: 'application/json' }),
  );
  f.append('file', new Blob([body], { type: 'application/json' }));
  return (await api(`${UPLOAD}?uploadType=multipart&fields=${FIELDS}`, { method: 'POST', body: f }, 60000))
    ?.md5Checksum;
}
export async function wipe() {
  for (const f of await files()) await api(`https://www.googleapis.com/drive/v3/files/${f.id}`, { method: 'DELETE' });
}
export function forget(revoke) {
  if (native && token) {
    if (revoke && hasToken())
      fetch('https://oauth2.googleapis.com/revoke', {
        method: 'POST',
        mode: 'no-cors',
        body: new URLSearchParams({ token }),
      }).catch(() => {});
    window.AndroidApp.drop(token);
  } else if (revoke && hasToken()) window.google?.accounts.oauth2.revoke(token, () => {});
  token = '';
  until = 0;
}

// ───────── Google Calendar: само собствен календар на приложението, без достъп до останалите ─────────
const CALS = 'https://www.googleapis.com/calendar/v3/calendars',
  J = (method, o) => ({ method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) });
const gone = (e) => e.status === 404 || e.status === 410;
/** Привежда календара към програмата; връща номера му. plan(existing) дава { put, del, add }. */
export async function calendar(id, zone, plan) {
  if (id)
    try {
      await api(`${CALS}/${encodeURIComponent(id)}`);
    } catch (e) {
      if (!gone(e)) throw e;
      id = '';
    }
  if (!id) id = (await api(CALS, J('POST', { summary: 'Сутрешна тренировка', timeZone: zone }))).id;
  const base = `${CALS}/${encodeURIComponent(id)}/events`,
    have = [];
  let page = '';
  do {
    const r = await api(`${base}?maxResults=250${page && '&pageToken=' + encodeURIComponent(page)}`);
    have.push(...(r.items ?? []).filter((e) => e.status !== 'cancelled' && !e.recurringEventId));
    page = r.nextPageToken;
  } while (page);
  const { put, del, add } = plan(have);
  for (const [k, e] of put) await api(`${base}/${encodeURIComponent(k)}`, J('PUT', e));
  for (const k of del)
    try {
      await api(`${base}/${encodeURIComponent(k)}`, { method: 'DELETE' });
    } catch (e) {
      if (!gone(e)) throw e;
    }
  for (const e of add) await api(base, J('POST', e));
  return id;
}
export async function dropCalendar(id) {
  try {
    await api(`${CALS}/${encodeURIComponent(id)}`, { method: 'DELETE' });
  } catch (e) {
    if (!gone(e)) throw e;
  }
}

// ───────── Мост към Withings: скрипт в Google акаунта на самия човек ─────────
export const BRIDGE =
  /^https:\/\/script\.google\.com\/(macros|a\/macros\/[\w.-]+|a\/[\w.-]+\/macros)\/s\/[\w-]{20,200}\/exec$/;
/** Поставеният текст → чист адрес: без интервали, параметри и номер на профил (/u/0/). */
export const tidy = (t) =>
  t
    .replace(/\s+/g, '')
    .replace(/[?#].*$/, '')
    .replace(/\/macros\/u\/\d+\//, '/macros/')
    .replace(/\/+$/, '');
/** Какво не е наред с адреса; празно, ако е правилен. */
export const wrong = (u) =>
  !u
    ? 'u-empty'
    : BRIDGE.test(u)
      ? ''
      : /github\.io/.test(u)
        ? 'u-page'
        : /\/dev$/.test(u)
          ? 'u-dev'
          : /script\.google\.com\/.*(\/edit|\/home|\/projects)/.test(u)
            ? 'u-edit'
            : 'u-bad';
export async function bridge(url, action, since = 0, sleepSince = 0, code, state, key) {
  const bad = wrong(url);
  if (bad) throw new Error(bad);
  let r, text;
  // без заглавка: текстовата заявка минава без предварителна проверка от браузъра
  try {
    // скриптът чака Withings и myAir, затова срокът е по-дълъг
    const o = {
      method: 'POST',
      credentials: 'omit',
      body: JSON.stringify({ action, since, sleepSince, code, state, token, key: key || undefined }),
    };
    text = (await http(url, o, 90000)).text;
  } catch (e) {
    if (e.message === 'timeout') throw new Error('w-slow');
    // браузърът не казва защо; пробна заявка различава недостъпен адрес от страница за грешка
    const up = await http(url, { mode: 'no-cors', credentials: 'omit' }).then(
      () => true,
      () => false,
    );
    throw new Error(up ? 'w-page' : 'w-net');
  }
  try {
    r = JSON.parse(text);
  } catch {
    throw new Error('w-page');
  }
  if (!r || typeof r !== 'object') throw new Error('w-page');
  if (r.error) throw new Error(/^m-/.test(r.error) ? r.error : 'w-' + r.error);
  return r;
}

// Непознатите полета и записи от по-нова версия се пазят и се връщат в Drive непроменени. Чисти функции.
/** Полетата на o, които тази версия не познава. */
export function extra(o, known) {
  const out = {};
  if (!o || typeof o !== 'object' || Array.isArray(o)) return out;
  for (const [k, v] of Object.entries(o)) if (!known.includes(k) && k !== '__proto__') out[k] = v;
  return out;
}

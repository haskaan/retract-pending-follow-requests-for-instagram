// Instagram dışa aktarımında UTF-8 baytlar tek tek karakter olarak yazılır ("\u00c4\u00b1" → "ı").
function fixText(s) {
  if (typeof s !== 'string' || /[^\u0000-\u00ff]/.test(s)) return s ?? '';
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(s, (c) => c.charCodeAt(0)));
  } catch {
    return s;
  }
}

const USERNAME = /^[a-z0-9._]{1,30}$/;
const asUsername = (s) => {
  const u = String(s ?? '').trim().replace(/^@/, '').toLowerCase();
  return USERNAME.test(u) ? u : null;
};

function parseRecord(rec) {
  // Yeni biçim: { timestamp, label_values: [{ label, value }] }
  if (Array.isArray(rec?.label_values)) {
    const pairs = rec.label_values.map((v) => ({ label: fixText(v.label), value: fixText(v.value) }));
    const byLabel = pairs.find((p) => /^(kullanıcı adı|username)$/i.test(p.label));
    // Etiket başka dildeyse: kullanıcı adı kaydın son alanıdır.
    const username = asUsername((byLabel ?? pairs.at(-1))?.value);
    const name = pairs.find((p) => /^(ad|name)$/i.test(p.label))?.value ?? '';
    return username && { username, name, timestamp: rec.timestamp || 0 };
  }
  // Eski biçim: { string_list_data: [{ href, value, timestamp }] }
  const s = rec?.string_list_data?.[0];
  if (s) {
    const fromHref = /instagram\.com\/(?:_u\/)?([^/?#]+)/.exec(s.href ?? '')?.[1];
    const username = asUsername(s.value) ?? asUsername(rec.title) ?? asUsername(fromHref);
    return username && { username, name: '', timestamp: s.timestamp || 0 };
  }
  return null;
}

export function parseRequests(json) {
  const list = Array.isArray(json) ? json : json?.relationships_follow_requests_sent;
  if (!Array.isArray(list)) {
    throw new Error('Bu dosya tanınmadı. "pending_follow_requests.json" dosyasını seçin.');
  }
  const byUser = new Map();
  let invalid = 0;
  for (const rec of list) {
    const r = parseRecord(rec);
    if (!r) invalid++;
    else if (!byUser.has(r.username) || byUser.get(r.username).timestamp < r.timestamp) byUser.set(r.username, r);
  }
  if (!byUser.size) throw new Error('Dosyada bekleyen takip isteği bulunamadı.');
  return { requests: [...byUser.values()].sort((a, b) => a.timestamp - b.timestamp), invalid };
}

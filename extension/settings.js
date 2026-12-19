import { iconFor, KINDS, NOTIFY_DEFAULTS } from './notify.js';
import { getLang, initLang, LANGUAGES, t, translateDom } from './i18n.js';

await initLang();
translateDom();

const form = document.getElementById('kinds');
const saved = document.getElementById('saved');

// Dil: seçilen dil kaydedilir; sayfa ve arka plan yeni dili hemen kullanır.
const langSelect = document.getElementById('lang');
langSelect.append(...Object.entries(LANGUAGES).map(([code, name]) => new Option(name, code)));
langSelect.value = getLang();
langSelect.onchange = async () => {
  await chrome.storage.local.set({ lang: langSelect.value });
  location.reload();
};

for (const key of Object.keys(KINDS)) {
  const row = document.createElement('label');
  const box = Object.assign(document.createElement('input'), { type: 'checkbox', name: key });
  const img = Object.assign(new Image(28, 28), { src: iconFor(key), alt: '' });
  const test = Object.assign(document.createElement('button'), { type: 'button', textContent: t('tryIt'), className: 'try' });
  const result = Object.assign(document.createElement('span'), { className: 'muted' });
  test.onclick = async () => {
    const r = await chrome.runtime.sendMessage({ type: 'testNotify', kind: key });
    result.textContent = r?.error ?? r?.results?.[key] ?? t('sent');
  };
  row.append(box, img, ` ${t(`kind.${key}`)}`, result, test);
  form.append(row);
}

const { notify, notifyError } = await chrome.storage.local.get(['notify', 'notifyError']);
if (notifyError) {
  document.getElementById('lastError').textContent = t('lastError', { e: notifyError });
  document.getElementById('lastError').hidden = false;
}
const current = { ...NOTIFY_DEFAULTS, ...notify };
for (const box of form.elements) box.checked = current[box.name];

form.onchange = async () => {
  const r = await chrome.runtime.sendMessage({
    type: 'notifySettings', notify: Object.fromEntries([...form.elements].map((b) => [b.name, b.checked])),
  });
  saved.textContent = r?.error ?? t('saved');
};
// Ana sayfadan geldiyse aynı sekmede ona döner. Aksi halde (ör. chrome://extensions'tan) ana sayfa
// zaten açıksa ona geçer, değilse açar; ardından bu sekmeyi kapatır.
document.getElementById('back').onclick = async () => {
  if (new URLSearchParams(location.search).get('from') === 'app') {
    location.href = 'app.html';
    return;
  }
  await chrome.runtime.sendMessage({ type: 'openApp' });
  const tab = await chrome.tabs.getCurrent();
  if (tab) chrome.tabs.remove(tab.id);
};

const all = document.getElementById('test');
all.onclick = async () => {
  const text = all.textContent;
  all.disabled = true;
  all.textContent = t('sending', { n: (Object.keys(KINDS).length - 1) * 5 });
  const r = await chrome.runtime.sendMessage({ type: 'testNotify' });
  all.disabled = false;
  all.textContent = text;
  const failed = Object.entries(r?.results ?? {}).filter(([, e]) => e);
  saved.textContent = r?.error ?? (failed.length ? failed.map(([k, e]) => `${k}: ${e}`).join(' · ') : t('allSent'));
};

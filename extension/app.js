import { toCsv, toRows, toXlsx } from './export.js';
import { getLang, initLang, onLangChange, t, translateDom } from './i18n.js';
import { parseRequests } from './parser.js';

await initLang();
const STATUS_KEYS = ['pending', 'withdrawn', 'accepted', 'notPending', 'notFound', 'error'];
// Etiketler dile göre her seferinde okunur.
const status = (k) => t(`status.${k}`);
const statusLabels = () => Object.fromEntries(STATUS_KEYS.map((k) => [k, status(k)]));
const $ = (id) => document.getElementById(id);
const data = { items: [], run: { status: 'idle' }, settings: {}, counter: {} };

function showError(message) {
  $('error').textContent = message ?? '';
  $('error').hidden = !message;
}

async function send(type, payload = {}) {
  const r = await chrome.runtime.sendMessage({ type, ...payload });
  showError(r?.error);
}

async function importFile(file) {
  if (!file) return;
  try {
    const { requests, invalid } = parseRequests(JSON.parse(await file.text()));
    await send('import', { requests });
    if (invalid) showError(t('skipped', { n: invalid }));
  } catch (e) {
    showError(e instanceof SyntaxError ? t('notJson') : e.message);
  }
}

const fold = (s) => s.toLocaleLowerCase('tr'); // Türkçe İ/ı için de çalışır
function visible() {
  const q = fold($('search').value.trim().replace(/^@/, ''));
  // Boş küme = "Tüm durumlar".
  return data.items.filter((i) => (!chosen.size || chosen.has(i.status)) && (!q || i.username.includes(q) || fold(i.name).includes(q)));
}

const chosen = new Set();
// Filtre menüsü: "Tüm durumlar" + her durum için sayılı onay kutusu; birden fazlası seçilebilir.
function renderFilter(counts) {
  const row = (key, text, n) => {
    const label = document.createElement('label');
    const box = Object.assign(document.createElement('input'), {
      type: 'checkbox', checked: key ? chosen.has(key) : !chosen.size,
    });
    box.onchange = () => {
      if (!key) chosen.clear();
      else if (box.checked) chosen.add(key);
      else chosen.delete(key);
      if (chosen.size === STATUS_KEYS.length) chosen.clear(); // hepsi seçiliyse = tümü
      renderFilter(counts);
      renderRows();
    };
    const num = Object.assign(document.createElement('span'), { className: 'n', textContent: n });
    label.className = key ? '' : 'all';
    label.append(box, text, num);
    return label;
  };
  $('filterMenu').replaceChildren(
    row('', t('allStatuses'), data.items.length),
    ...STATUS_KEYS.map((k) => row(k, status(k), counts[k] ?? 0)),
  );
  const names = STATUS_KEYS.filter((k) => chosen.has(k)).map(status);
  $('filterLabel').textContent = !names.length ? t('allStatuses') : names.length === 1 ? names[0] : t('nStatuses', { n: names.length });
}
document.addEventListener('click', (e) => { if (!$('filter').contains(e.target)) $('filter').open = false; });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $('filter').open = false; });

let lastActive = null;
// İşlenen (veya sırada bekleyen) satırı listenin görünür alanına getirir.
function followActive() {
  const row = $('rows').querySelector('tr.current, tr.next');
  if (!row || !$('follow').checked) {
    if (!row) lastActive = null;
    return;
  }
  const list = document.querySelector('.list');
  const l = list.getBoundingClientRect();
  const r = row.getBoundingClientRect();
  const hidden = r.top < l.top + list.querySelector('thead').offsetHeight || r.bottom > l.bottom;
  if (hidden || row.dataset.user !== lastActive) {
    lastActive = row.dataset.user;
    list.scrollBy({ top: r.top - l.top - (list.clientHeight - r.height) / 2, behavior: 'smooth' });
  }
}

function renderRows() {
  const running = data.run.status === 'running';
  const next = running && !data.run.current
    ? data.items.find((i) => i.selected && i.status === 'pending')?.username : null;
  $('rows').replaceChildren(...visible().map((i) => {
    const tr = document.createElement('tr');
    tr.dataset.user = i.username;
    tr.classList.toggle('current', running && data.run.current === i.username);
    tr.classList.toggle('next', next === i.username);
    const box = Object.assign(document.createElement('input'), {
      type: 'checkbox', checked: i.selected, disabled: i.status !== 'pending',
    });
    box.setAttribute('aria-label', t('selectUser', { u: i.username }));
    box.onchange = () => send('select', { usernames: [i.username], value: box.checked });
    const link = Object.assign(document.createElement('a'), {
      href: `https://www.instagram.com/${i.username}/`, target: '_blank', rel: 'noreferrer', textContent: i.username,
    });
    const date = i.timestamp ? new Date(i.timestamp * 1000).toLocaleDateString(getLang()) : '';
    const cells = [box, link, i.name, date, status(i.status) + (i.note ? `: ${i.note}` : '')].map((c) => {
      const td = document.createElement('td');
      td.append(c);
      return td;
    });
    cells[4].className = i.status;
    tr.append(...cells);
    return tr;
  }));
  $('shown').textContent = t('shown', { shown: $('rows').children.length, total: data.items.length });
  followActive();
}

function renderStatus() {
  const { run, counter, settings } = data;
  const running = run.status === 'running';
  const wait = Math.ceil(((run.nextAt || 0) - Date.now()) / 1000);
  $('status').textContent = !running ? run.message || ''
    : run.message ? (wait > 0 ? t('remaining', { msg: run.message, h: Math.floor(wait / 3600), m: Math.floor((wait % 3600) / 60) }) : run.message)
    : run.current ? t('processing', { u: run.current })
      : wait > 0 ? `${run.last ? `${run.last} ` : ''}${t('nextIn', { n: wait })}` : t('starting');
  const left = data.items.filter((i) => i.selected && i.status === 'pending').length;
  $('start').disabled = $('once').disabled = running || !left;
  $('pause').disabled = !running;
  $('clear').disabled = running;
  $('file').disabled = running;
  const days = Math.ceil(left / (settings.dailyLimit || 1));
  const used = counter.date === new Date().toLocaleDateString('sv') ? counter.count : 0;
  $('estimate').textContent = t('estimate', { used, left, days });
}

function render() {
  const { items, settings } = data;
  $('app').hidden = !items.length;
  $('empty').hidden = !!items.length;
  const counts = Object.fromEntries(STATUS_KEYS.map((k) => [k, items.filter((i) => i.status === k).length]));
  $('counts').textContent = STATUS_KEYS.filter((k) => counts[k]).map((k) => `${status(k)}: ${counts[k]}`).join(' · ');
  renderFilter(counts);
  $('bar').max = items.length || 1;
  $('bar').value = items.length - counts.pending;
  $('retry').disabled = !counts.error;
  for (const input of $('settings').elements) if (document.activeElement !== input) input.value = settings[input.name];
  renderRows();
  renderStatus();
}

$('file').onchange = async (e) => { await importFile(e.target.files[0]); e.target.value = ''; };
$('empty').onclick = () => $('file').click();
$('empty').onkeydown = (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    $('file').click();
  }
};
document.ondragover = (e) => { e.preventDefault(); $('empty').classList.add('drag'); };
document.ondragleave = () => $('empty').classList.remove('drag');
document.ondrop = (e) => {
  e.preventDefault();
  $('empty').classList.remove('drag');
  importFile(e.dataTransfer.files[0]);
};
$('search').oninput = renderRows;
const selectVisible = (value) => send('select', { usernames: visible().map((i) => i.username), value });
$('selectAll').onclick = () => selectVisible(true);
$('selectNone').onclick = () => selectVisible(false);
// Aynı sekmede açılır; ?from=app ayarlardaki "Ana sayfa" düğmesine buradan geldiğini söyler.
$('settingsBtn').onclick = () => { location.href = 'settings.html?from=app'; };
$('follow').onchange = followActive;
function download(kind) {
  const headers = [0, 1, 2, 3, 4, 5, 6].map((n) => t(`exp.${n}`));
  const rows = toRows(data.items, statusLabels(), headers, getLang());
  const blob = kind === 'csv' ? new Blob([toCsv(rows)], { type: 'text/csv;charset=utf-8' }) : toXlsx(rows);
  const a = Object.assign(document.createElement('a'), {
    href: URL.createObjectURL(blob), download: `${t('exportFile')}-${new Date().toLocaleDateString('sv')}.${kind}`,
  });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
$('exportCsv').onclick = () => download('csv');
$('exportXlsx').onclick = () => download('xlsx');
$('clear').onclick = () => {
  if (confirm(t('confirmClear'))) send('clear');
};
$('retry').onclick = () => send('retry');
$('pause').onclick = () => send('pause');
$('once').onclick = () => send('start', { once: true });
$('start').onclick = () => {
  const left = data.items.filter((i) => i.selected && i.status === 'pending').length;
  if (confirm(t('confirmStart', { n: left }))) send('start');
};
$('settings').onsubmit = (e) => e.preventDefault();
$('settings').onchange = () => send('settings', { settings: Object.fromEntries(new FormData($('settings'))) });

chrome.storage.onChanged.addListener((changes) => {
  for (const [k, c] of Object.entries(changes)) if (c.newValue) data[k] = c.newValue;
  render();
});
const defaults = { minDelay: 30, maxDelay: 75, dailyLimit: 80 };
const stored = await chrome.storage.local.get(Object.keys(data));
Object.assign(data, stored, { settings: { ...defaults, ...stored.settings } });
translateDom();
render();
setInterval(renderStatus, 1000);
onLangChange(() => { translateDom(); render(); });

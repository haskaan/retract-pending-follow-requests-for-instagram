// Eklentiyi gerçek Chrome'da, sahte bir Instagram sunucusuna karşı çalıştırır.
// Geçici profil kullanır ve tüm alan adlarını 127.0.0.1'e yönlendirir: gerçek Instagram'a istek gitmez.
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import https from 'node:https';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const dir = mkdtempSync(join(tmpdir(), 'ig-e2e-'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Beklemeleri kısaltılmış bir kopya yükle.
const ext = join(dir, 'ext');
cpSync(new URL('../extension', import.meta.url), ext, { recursive: true });
const bg = readFileSync(join(ext, 'background.js'), 'utf8');
const fast = bg.replace('SKIP_DELAY = [8, 16]', 'SKIP_DELAY = [0, 0.1]').replace('settings.minDelay, 15,', 'settings.minDelay, 0,')
  .replace('MAX_NOT_FOUND = 8', 'MAX_NOT_FOUND = 2');
assert.match(fast, /MAX_NOT_FOUND = 2/);
assert.notEqual(fast, bg);
writeFileSync(join(ext, 'background.js'), fast);

// Sahte Instagram
const PROFILES = {
  eskisilinmis: null,
  bekleyen: 'İstek Gönderildi', english: 'Requested', onerili: 'Bambaşka', kabul: 'Takiptesin', yok: 'Takip Et', silinmis: null, engelleyen: null,
  tuhaf: 'İstek Gönderildi', engel: 'İstek Gönderildi', sonraki: 'İstek Gönderildi',
};
// header etiketi olmayan sayfa düzeni
const NO_HEADER = ['english', 'onerili'];
const cancelled = [];
let loggedIn = true;
let allMissing = false;
const visited = [];
const page = (user) => {
  const label = allMissing ? null : user === 'instagram' ? 'Takip Et' : PROFILES[user];
  if (label == null) return '<main>Üzgünüz, bu sayfaya ulaşılamıyor.</main>';
  const tag = NO_HEADER.includes(user) ? 'div' : 'header';
  return `<main></main><script>
    setTimeout(() => {
      document.querySelector('main').innerHTML = '<${tag}><h2>${user}</h2><button id="b"><div>${label}<svg><title>Aşağı ok</title></svg></div></button><button>Mesaj Gönder</button></${tag}>'
        + '<section>Önerilenler <div><a href="/baskasi/">baskasi</a><button onclick="fetch(\\'/_cancel/TUZAK\\',{method:\\'POST\\'})">İstek Gönderildi</button></div></section>';
      b.onclick = () => {
        const d = document.createElement('div');
        d.setAttribute('role', 'dialog');
        d.innerHTML = '<button id="u">${label === 'Requested' ? 'Unfollow' : user === 'tuhaf' ? 'Bilinmeyen Yazı' : 'Takibi Bırak'}</button><button>İptal</button>';
        document.body.append(d);
        u.onclick = async () => {
          if ('${user}' === 'engel') { d.innerHTML = 'Daha Sonra Tekrar Dene'; return; }
          await fetch('/_cancel/${user}', { method: 'POST' });
          d.remove(); b.textContent = '${label === 'Requested' ? 'Follow' : 'Takip Et'}';
        };
      };
    }, 300);
  </script>`;
};
execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=www.instagram.com',
  '-keyout', join(dir, 'key.pem'), '-out', join(dir, 'cert.pem')], { stdio: 'ignore', env: { ...process.env, MSYS2_ARG_CONV_EXCL: '*' } });
const server = https.createServer({ key: readFileSync(join(dir, 'key.pem')), cert: readFileSync(join(dir, 'cert.pem')) }, (req, res) => {
  const parts = req.url.split('/');
  if (parts[1] === '_cancel') { cancelled.push(parts[2]); return res.end(); }
  visited.push(parts[1]);
  res.setHeader('content-type', 'text/html; charset=utf-8');
  res.setHeader('set-cookie', loggedIn ? 'ds_user_id=1; Path=/' : 'ds_user_id=; Path=/; Max-Age=0');
  res.end('<!doctype html>' + page(parts[1]));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));

const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-pipe', '--enable-unsafe-extension-debugging',
  `--user-data-dir=${join(dir, 'profile')}`, '--no-first-run', '--ignore-certificate-errors',
  `--host-resolver-rules=MAP * 127.0.0.1:${server.address().port}`, 'about:blank'],
{ stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });

// Chrome DevTools Protocol, pipe üzerinden
let id = 0;
let buf = '';
const waiting = new Map();
chrome.stdio[4].setEncoding('utf8').on('data', (d) => {
  const msgs = (buf + d).split('\0');
  buf = msgs.pop();
  for (const m of msgs.map((s) => JSON.parse(s))) {
    const w = waiting.get(m.id);
    if (w) { waiting.delete(m.id); m.error ? w.reject(new Error(m.error.message)) : w.resolve(m.result); }
  }
});
const cdp = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
  const t = setTimeout(() => reject(new Error(`${method} zaman aşımı`)), 30000);
  waiting.set(++id, { resolve: (v) => { clearTimeout(t); resolve(v); }, reject: (e) => { clearTimeout(t); reject(e); } });
  chrome.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0');
});

try {
  const { id: extId } = await cdp('Extensions.loadUnpacked', { path: ext });
  const { targetId } = await cdp('Target.createTarget', { url: `chrome-extension://${extId}/app.html` });
  const { sessionId } = await cdp('Target.attachToTarget', { targetId, flatten: true });
  const run = async (expression) => {
    const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sessionId);
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
    return r.result.value;
  };
  const until = async (expression, ms = 90000) => {
    for (const end = Date.now() + ms; Date.now() < end; await sleep(200)) if (await run(expression)) return;
    throw new Error(`Beklenen olmadı: ${expression}\n${await run('document.body?.innerText')}`);
  };
  const statuses = () => run("chrome.storage.local.get('items').then((d) => Object.fromEntries(d.items.map((i) => [i.username, i.status])))");
  const status = () => run("document.getElementById('status').textContent");
  await until("document.readyState === 'complete' && !!document.getElementById('file')?.onchange");
  // Testler Türkçe metinleri bekler; dil tarayıcıdan değil kayıtlı ayardan gelsin.
  await run("chrome.storage.local.set({ lang: 'tr' })");
  await until("document.documentElement.lang === 'tr' && document.getElementById('start').textContent === 'Başlat'");

  // Dosyayı arayüzden yükle
  const json = JSON.stringify(Object.keys(PROFILES).map((u, i) => ({
    timestamp: i + 1, label_values: [{ label: 'Ad', value: '<img src=x>' }, { label: 'Username', value: u }],
  })));
  const load = (text) => run(`(() => { const t = new DataTransfer(); t.items.add(new File([${JSON.stringify(text)}], 'a.json'));
    const f = document.getElementById('file'); f.files = t.files; f.dispatchEvent(new Event('change')); })()`);
  await load(json);
  await until(`document.querySelectorAll('#rows tr').length === ${Object.keys(PROFILES).length}`);
  await run("chrome.runtime.sendMessage({ type: 'settings', settings: { minDelay: 0, maxDelay: 0, dailyLimit: 50 } })");

  // Mavi çubuktaki geri sayım her saniye azalır
  const t = await run(`(async () => {
    const { igBanner } = await import('./page.js');
    igBanner('Deneme.', Date.now() + 6000, { next: 'Sonraki kişiye: {n} sn', opening: '…' });
    const read = () => Number(/(\\d+) sn/.exec(document.getElementById('istek-geri-al').textContent)[1]);
    const first = read();
    await new Promise((r) => setTimeout(r, 2100));
    const out = [first, read()];
    igBanner('Bitti.');
    document.getElementById('istek-geri-al').remove();
    return out;
  })()`);
  assert.ok(t[0] > t[1] && t[1] > 0, 'geri sayım azalmıyor: ' + t);

  // Tek kişilik deneme tam olarak bir kişiyi işler: önce kapalı profil, sonra geri alınan istek
  await run("document.getElementById('once').click()");
  await until("document.getElementById('status').textContent.startsWith('Deneme bitti: @eskisilinmis profil kapalı')");
  assert.deepEqual(cancelled, []);
  assert.deepEqual(Object.entries(await statuses()).filter(([, s]) => s !== 'pending').map(([u]) => u), ['eskisilinmis']);
  await run("document.getElementById('once').click()");
  await until("document.getElementById('status').textContent.startsWith('Deneme bitti: @bekleyen isteği geri alındı')");
  assert.deepEqual(cancelled, ['bekleyen']);

  // Tam çalıştırma: engelde durmalı, sonrakine geçmemeli
  await run("window.confirm = () => true; document.getElementById('start').click()");
  await until("document.getElementById('status').textContent.includes('kısıtladı')");
  assert.deepEqual(cancelled, ['bekleyen', 'english']);
  assert.deepEqual(await statuses(), {
    eskisilinmis: 'notFound', bekleyen: 'withdrawn', english: 'withdrawn', onerili: 'error', kabul: 'accepted', yok: 'notPending', silinmis: 'notFound', engelleyen: 'notFound',
    tuhaf: 'error', engel: 'pending', sonraki: 'pending',
  });

  // Tanınmayan onay yazısı hata notunda görünür
  assert.match(await run("[...document.querySelectorAll('td.error')].map((e) => e.textContent).join()"), /bilinmeyen yazi/);

  // Bulunamayanlardan sonra kontrol profili açıldı ve işlem sürdü
  assert.ok(visited.indexOf('instagram') > visited.indexOf('engelleyen'));
  assert.ok(visited.indexOf('engel') > visited.indexOf('instagram'));

  // Aynı dosya tekrar yüklenince sonuçlar korunur
  await load(json);
  await until("document.getElementById('status').textContent === ''");
  assert.equal((await statuses()).bekleyen, 'withdrawn');

  // Oturum kapalıyken hiçbir kayıt yanlış işaretlenmez
  loggedIn = false;
  await run("document.getElementById('start').click()");
  await until("document.getElementById('status').textContent.includes('oturumu açık değil')");
  assert.equal((await statuses()).engel, 'pending');
  // Giriş gerekli: varsayılan olarak bildirim gelir
  assert.equal(await run("chrome.notifications.getAll().then((n) => Object.keys(n).some((k) => k.startsWith('durum-')))"), true);
  await run("chrome.notifications.getAll().then((n) => Promise.all(Object.keys(n).map((k) => chrome.notifications.clear(k))))");
  loggedIn = true;

  // Günlük sınır
  await run("chrome.runtime.sendMessage({ type: 'settings', settings: { minDelay: 0, maxDelay: 0, dailyLimit: 2 } })");
  await run("document.getElementById('start').click()");
  await until("document.getElementById('status').textContent.includes('Günlük sınıra')");
  assert.equal(cancelled.length, 2);
  // Günlük sınır bildirimi varsayılan olarak kapalı
  assert.equal(await run("chrome.notifications.getAll().then((n) => Object.keys(n).some((k) => k.startsWith('durum-')))"), false);

  // Ayarlar sayfası: varsayılanlar, açma ve kaydetme
  const { targetId: settingsTarget } = await cdp('Target.createTarget', { url: `chrome-extension://${extId}/settings.html` });
  const { sessionId: sid2 } = await cdp('Target.attachToTarget', { targetId: settingsTarget, flatten: true });
  const run2 = async (expression) => (await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sid2)).result.value;
  for (let i = 0; i < 50 && !(await run2("document.querySelectorAll('#kinds input').length === 6")); i++) await sleep(200);
  assert.equal(await run2("JSON.stringify(Object.fromEntries([...document.querySelectorAll('#kinds input')].map((b) => [b.name, b.checked])))"),
    JSON.stringify({ done: true, needsLogin: true, blocked: true, errors: true, dailyLimit: false, trial: false }));
  await run2("document.querySelector('[name=dailyLimit]').click()");
  for (let i = 0; i < 50 && !(await run2("chrome.storage.local.get('notify').then((d) => d.notify?.dailyLimit === true)")); i++) await sleep(200);
  assert.equal(await run2("chrome.storage.local.get('notify').then((d) => d.notify.dailyLimit)"), true);
  // Ana sayfadan Ayarlar'a ve geri: aynı sekmede kalır
  const { targetId: appTab } = await cdp('Target.createTarget', { url: `chrome-extension://${extId}/app.html` });
  const { sessionId: sid3 } = await cdp('Target.attachToTarget', { targetId: appTab, flatten: true });
  const run3 = async (expression) => (await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sid3)).result.value;
  const tabUrl = async () => (await cdp('Target.getTargets')).targetInfos.find((t) => t.targetId === appTab)?.url ?? '';
  const waitUrl = async (re) => { for (let i = 0; i < 50 && !re.test(await tabUrl()); i++) await sleep(200); assert.match(await tabUrl(), re); };
  for (let i = 0; i < 50 && !(await run3("!!document.getElementById('settingsBtn')?.onclick")); i++) await sleep(200);
  await run3("document.getElementById('settingsBtn').click()");
  await waitUrl(/settings\.html\?from=app$/);
  for (let i = 0; i < 50 && !(await run3("!!document.getElementById('back')?.onclick")); i++) await sleep(200);
  await run3("document.getElementById('back').click()");
  await waitUrl(/app\.html$/);
  await cdp('Target.closeTarget', { targetId: appTab });

  // Ana sayfa düğmesi: ayarlar sekmesi kapanır, uygulama sekmesi kalır
  await run2("document.getElementById('back').click()");
  for (let i = 0; i < 50; i++) {
    const { targetInfos } = await cdp('Target.getTargets');
    if (!targetInfos.some((t) => t.targetId === settingsTarget)) break;
    await sleep(200);
  }
  assert.ok(!(await cdp('Target.getTargets')).targetInfos.some((t) => t.targetId === settingsTarget), 'ayarlar sekmesi kapanmadı');
  assert.ok((await cdp('Target.getTargets')).targetInfos.some((t) => t.targetId === targetId), 'ana sayfa kayboldu');
  // Açıkken günlük sınır bildirimi gelir
  await run("chrome.runtime.sendMessage({ type: 'settings', settings: { minDelay: 0, maxDelay: 0, dailyLimit: 2 } })");
  await until("chrome.notifications.getAll().then((n) => Object.keys(n).some((k) => k.startsWith('durum-')))");

  assert.equal(await run("chrome.storage.local.get('run').then((d) => d.run.status === 'running' && d.run.nextAt > Date.now())"), true);

  // Sınır değişince işlem kendiliğinden sürer. Hiçbir profil açılmıyorsa durur ve sonuçları geri çevirir
  allMissing = true;
  await run("chrome.runtime.sendMessage({ type: 'settings', settings: { minDelay: 0, maxDelay: 0, dailyLimit: 50 } })");
  await until("document.getElementById('status').textContent.includes('hiçbir profili göstermiyor')");
  const after = await statuses();
  assert.equal(after.engel, 'pending');
  assert.equal(after.sonraki, 'pending');
  assert.equal(after.engelleyen, 'notFound');
  assert.equal(cancelled.length, 2);

  // Uzun listede sayfa değil yalnızca liste kayar; düğmeler hep görünür kalır
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false }, sessionId);
  const layout = await run(`(() => {
    const tb = document.getElementById('rows');
    for (let i = 0; i < 400; i++) tb.append(tb.rows[0].cloneNode(true));
    const list = document.querySelector('.list');
    list.scrollTop = list.scrollHeight;
    return {
      pageScrolls: document.documentElement.scrollHeight > innerHeight + 1,
      listScrolls: list.scrollHeight > list.clientHeight + 100,
      startTop: document.getElementById('start').getBoundingClientRect().top,
    };
  })()`);
  assert.deepEqual([layout.pageScrolls, layout.listScrolls, layout.startTop >= 0], [false, true, true], JSON.stringify(layout));

  // İşlenen satır renklenir ve listede görünür alana kayar
  const many = Array.from({ length: 300 }, (_, i) => ({ username: 'u' + i, name: '', timestamp: i + 1, selected: true, status: 'pending', note: '' }));
  const visibleRow = (u) => `(() => { const r = document.querySelector('tr[data-user="${u}"]'); if (!r) return false;
    const a = r.getBoundingClientRect(), b = document.querySelector('.list').getBoundingClientRect(); return a.top >= b.top && a.bottom <= b.bottom; })()`;
  const setRun = (current) => run(`chrome.storage.local.set({ items: ${JSON.stringify(many)}, run: { status: 'running', current: ${JSON.stringify(current)}, nextAt: 0 } })`);
  await setRun('u250');
  await until(visibleRow('u250'));
  assert.equal(await run("getComputedStyle(document.querySelector('tr.current')).fontWeight"), '600');
  await setRun('u10');
  await until(visibleRow('u10'));
  await setRun(null); // bekleme: sıradaki satır açık mavi
  await until("!!document.querySelector('tr.next')");
  assert.equal(await run("document.querySelector('tr.next').dataset.user"), 'u0');
  await run("document.getElementById('follow').click()");
  await setRun('u280');
  await sleep(1500);
  assert.equal(await run(visibleRow('u280')), false);
  await run("chrome.storage.local.set({ run: { status: 'idle', message: '' } })");

  // Her bildirim türünün simgesi geçerli bir PNG data URL'si
  assert.deepEqual(await run("(async () => { const { KINDS, iconFor } = await import('./notify.js'); const bad = []; for (const k of [...Object.keys(KINDS), 'base']) { const b = await createImageBitmap(await (await fetch(iconFor(k))).blob()); if (b.width !== 128) bad.push(k); } return bad; })()"), []);
  // Eski dosya simgeleri de pakette
  assert.deepEqual(await run("(async () => { const { KINDS, iconFor } = await import('./notify.js'); const bad = []; for (const k of Object.keys(KINDS)) if (!(await fetch(chrome.runtime.getURL('icons/' + k + '.png'))).ok) bad.push(k); return bad; })()"), []);

  // Deneme bildirimleri: hepsi ayrı kimlikle, ayarlar kapalı olsa da gösterilir
  const testReply = await run("chrome.runtime.sendMessage({ type: 'testNotify', gap: 100, kind: 'needsLogin' })");
  assert.deepEqual(testReply, { ok: true, results: { needsLogin: null } });
  await run("chrome.runtime.sendMessage({ type: 'testNotify', gap: 100 })");
  await until("chrome.notifications.getAll().then((n) => ['done', 'needsLogin', 'blocked', 'errors', 'dailyLimit', 'trial'].every((k) => Object.keys(n).some((id) => id.endsWith('-' + k) && id.startsWith('deneme-'))))", 20000);

  assert.equal(await run("import('./notify.js').then((m) => [m.titleFor('errors'), m.titleFor(undefined)].join('|'))"), '⚠️ Retract for Instagram|Retract for Instagram');

  // Bildirim ve dışa aktarma
  assert.ok(await run("chrome.notifications.getAll().then((n) => Object.keys(n).some((k) => k.startsWith('durum-')))"), 'bildirim yok');
  const exported = await run(`(async () => {
    const m = await import('./export.js');
    const rows = m.toRows([{ username: 'a.b', name: '=1+1', timestamp: 5, status: 'withdrawn', note: 'x', at: 1 }], { withdrawn: 'Geri alındı' }, ['Kullanıcı adı', 'Ad', 'İstek tarihi', 'Durum', 'Not', 'İşlem zamanı', 'Profil bağlantısı']);
    const buf = new Uint8Array(await m.toXlsx(rows).arrayBuffer());
    return { csv: m.toCsv(rows), xlsx: btoa(String.fromCharCode(...buf)) };
  })()`);
  assert.ok(exported.csv.startsWith('\ufeff"Kullanıcı adı";"Ad"'));
  assert.ok(exported.csv.includes("\"'=1+1\""), 'formül kaçışı yok');
  const xlsxPath = join(dir, 'out.xlsx');
  writeFileSync(xlsxPath, Buffer.from(exported.xlsx, 'base64'));
  try {
    assert.match(execFileSync('unzip', ['-t', xlsxPath], { encoding: 'utf8' }), /No errors detected/);
    assert.match(execFileSync('unzip', ['-p', xlsxPath, 'xl/worksheets/sheet1.xml'], { encoding: 'utf8' }), /a\.b/);
  } catch (e) {
    if (e.code !== 'ENOENT') throw e; // unzip kurulu değilse atla
  }

  // Listeyi temizle
  await run("window.confirm = () => true; document.getElementById('clear').click()");
  await until("document.getElementById('empty').hidden === false && document.querySelectorAll('#rows tr').length === 0");
  assert.equal(await run("chrome.storage.local.get('items').then((d) => d.items.length)"), 0);

  // Yükleme alanına tıklayınca dosya seçici açılır (Enter ile de)
  assert.equal(await run(`(() => { let n = 0; document.getElementById('file').addEventListener('click', (e) => { n++; e.preventDefault(); });
    const box = document.getElementById('empty'); box.click(); box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); return n; })()`), 2);

  // Son kişiden sonra bekleme yok: bekleme 60 sn iken tek kişi hemen biter
  await load(JSON.stringify([{ timestamp: 9, label_values: [{ label: 'Username', value: 'bekleyen' }] }]));
  await until("document.querySelectorAll('#rows tr').length === 1");
  await run("chrome.runtime.sendMessage({ type: 'settings', settings: { minDelay: 60, maxDelay: 60, dailyLimit: 50 } })");
  await run("document.getElementById('start').click()");
  await until("document.getElementById('status').textContent.startsWith('Seçili tüm istekler işlendi')", 20000);

  // Durum filtresi: birden fazla durum seçilebilir, "Tüm durumlar" sıfırlar
  const own = await run("document.querySelector('#rows td:last-child').className");
  const toggle = (text) => run(`[...document.querySelectorAll('#filterMenu label')].find((l) => l.textContent.startsWith(${JSON.stringify(text)})).querySelector('input').click()`);
  const rowsN = () => run("document.querySelectorAll('#rows tr').length");
  const label = () => run("document.getElementById('filterLabel').textContent");
  const names = { pending: 'Bekliyor', withdrawn: 'Geri alındı', accepted: 'Kabul', notPending: 'Zaten', notFound: 'Profil', error: 'Hata' };
  const other = own === 'pending' ? 'Hata' : 'Bekliyor';
  assert.equal(await run("document.querySelectorAll('#filterMenu input').length"), 7);
  await toggle(other);
  assert.equal(await rowsN(), 0, 'başka duruma filtrelenince satır görünmemeli');
  await toggle(names[own]);
  assert.equal(await rowsN(), 1, 'iki durum seçiliyken kendi durumumuz görünmeli');
  assert.equal(await label(), '2 durum seçili');
  await toggle('Tüm durumlar');
  assert.equal(await label(), 'Tüm durumlar');
  assert.equal(await rowsN(), 1);
  assert.equal(await run("document.querySelectorAll('#filterMenu input:checked').length"), 1);

  // Dil: ayardan İngilizceye geçince hem sayfa hem arka plan (bildirim başlığı) değişir
  assert.equal(await run("document.getElementById('exportXlsx').textContent"), 'Excel');
  assert.match(await run("document.getElementById('shown').textContent"), /^1 \/ 1 kişi/);
  await run("chrome.storage.local.set({ lang: 'en' })");
  await until("document.getElementById('start').textContent === 'Start'");
  assert.equal(await run("document.getElementById('filterLabel').textContent"), 'All statuses');
  assert.equal(await run("document.querySelector('[data-i18n=exportLabel]').textContent"), 'Download results:');
  assert.equal(await run("document.documentElement.lang"), 'en');
  assert.equal(await run("document.title"), 'Retract Pending Follow Requests for Instagram');
  await run("chrome.runtime.sendMessage({ type: 'testNotify', kind: 'done' })");
  assert.ok(await run("chrome.notifications.getAll().then(() => true)"));
  // Ayarlar sayfası İngilizce açılır ve dil seçici mevcut dili gösterir
  await run("location.href = 'settings.html'");
  await until("document.getElementById('lang')?.value === 'en' && document.getElementById('back')?.textContent === '← Home'");
  assert.equal(await run("document.querySelectorAll('#kinds label').length"), 6);
  await run("chrome.storage.local.remove('lang')");
  await run("document.getElementById('lang').value = 'tr'; document.getElementById('lang').dispatchEvent(new Event('change'))");
  await until("document.getElementById('back')?.textContent === '← Ana sayfa'");

  if (process.env.SCREENSHOT) {
    const { data } = await cdp('Page.captureScreenshot', {}, sessionId);
    writeFileSync(process.env.SCREENSHOT, Buffer.from(data, 'base64'));
  }
  console.log('E2E başarılı.');
} finally {
  const closed = new Promise((r) => chrome.once('exit', r));
  await Promise.race([cdp('Browser.close').catch(() => chrome.kill()), sleep(5000)]);
  await Promise.race([closed, sleep(5000)]);
  server.closeAllConnections();
  server.close();
  rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
}

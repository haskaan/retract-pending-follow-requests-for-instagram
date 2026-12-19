import { iconFor, KINDS, NOTIFY_DEFAULTS, titleFor } from './notify.js';
import { igBanner, igPage, LABELS } from './page.js';
import { getLang, initLang, onLangChange, t } from './i18n.js';

const DEFAULTS = { minDelay: 30, maxDelay: 75, dailyLimit: 80 };
const SKIP_DELAY = [8, 16]; // geri alma yapılmayan profillerden sonra (sn)
const MAX_ERRORS = 3;
const MAX_NOT_FOUND = 8;
const CONTROL_PROFILE = 'instagram'; // her zaman var olan hesap

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const today = () => new Date().toLocaleDateString('sv');
const describe = (seen) => (seen?.length ? t('seen', { list: seen.join(', ') }) : '');
const tomorrow = () => new Date().setHours(24, 5, 0, 0) + between(0, 1800);
const between = (a, b) => (a + Math.random() * (b - a)) * 1000;

// Depoya yalnızca bu dosya yazar; arayüz mesaj gönderir ve storage.onChanged dinler.
let S;
const ready = initLang().then(() => chrome.storage.local.get(['items', 'run', 'settings', 'counter', 'notify', 'notifyError']).then((d) => {
  S = {
    items: d.items ?? [],
    run: d.run ?? { status: 'idle', message: '' },
    settings: { ...DEFAULTS, ...d.settings },
    counter: d.counter ?? { date: today(), count: 0 },
    notify: { ...NOTIFY_DEFAULTS, ...d.notify },
    notifyError: d.notifyError ?? '',
  };
}));
onLangChange(() => {}); // t() her çağrıda güncel dili kullanır
const save = (...keys) => chrome.storage.local.set(Object.fromEntries(keys.map((k) => [k, S[k]])));

function banner(message, until = 0) {
  if (S.run.tabId == null) return;
  chrome.scripting.executeScript({
    target: { tabId: S.run.tabId }, func: igBanner, args: [`${t('bannerPrefix')}: ${message}`, until, { next: t('nextIn', { n: '{n}' }), opening: t('opening') }],
  }).catch(() => {});
}

// Masaüstü bildirimi: işlem sizin dışınızda durduğunda veya bittiğinde haber verir.
// Durum bildirimleri her seferinde yeni kimlikle oluşturulur; aynı kimliği yenilemek Windows'ta
// simgenin kaybolmasına yol açabiliyor. Öncekiler önce kaldırılır, böylece birikmezler.
async function notify(message, kind, { id, force = false } = {}) {
  if (kind && !force && !S.notify[kind]) return;
  if (!id) {
    for (const old of Object.keys(await chrome.notifications.getAll())) if (old.startsWith('durum-')) chrome.notifications.clear(old);
    id = `durum-${Date.now()}`;
  }
  const error = await new Promise((resolve) => chrome.notifications.create(id, {
    type: 'basic', iconUrl: iconFor(kind), title: titleFor(kind), message: message.slice(0, 250), requireInteraction: true,
  }, () => resolve(chrome.runtime.lastError?.message ?? null)));
  if (error) { // Hata ayarlar sayfasında görünür.
    S.notifyError = `${new Date().toLocaleString(getLang())} (${kind ?? t('general')}): ${error}`;
    await save('notifyError');
  }
  return error;
}

async function openApp() {
  const url = chrome.runtime.getURL('app.html');
  const [tab] = await chrome.tabs.query({ url });
  if (!tab) return chrome.tabs.create({ url });
  await chrome.tabs.update(tab.id, { active: true });
  return chrome.windows.update(tab.windowId, { focused: true });
}

// kind verilirse ve ayarlarda açıksa bildirim gösterilir.
function stop(message, status = 'paused', kind = null) {
  if (message) banner(message);
  if (message && kind) notify(message, kind);
  Object.assign(S.run, { status, message, current: null, nextAt: 0, left: null, last: '' });
  chrome.alarms.clear('resume');
  return save('run');
}

class Halt extends Error { // tüm işlemi durdurur
  constructor(message, kind = 'errors') {
    super(message);
    this.kind = kind;
  }
}
class Paused extends Error {} // kullanıcı duraklattı, kayıt değişmeden kalır

const HALT_MESSAGES = { login: 'haltLogin', challenge: 'haltChallenge', blocked: 'haltBlocked' };

let injectError = '';
async function inject(username, action) {
  try {
    const [r] = await chrome.scripting.executeScript({
      target: { tabId: S.run.tabId }, func: igPage, args: [username, action, LABELS],
    });
    injectError = '';
    return r?.result ?? { state: 'loading' };
  } catch (e) {
    injectError = e.message;
    // Sayfa geçişinde normaldir; sekme kapandıysa dur.
    await chrome.tabs.get(S.run.tabId).catch(() => { throw new Halt(t('tabClosed')); });
    return { state: 'loading' };
  }
}

const isRunning = () => S.run.status === 'running';

async function probe(username, action = 'probe') {
  const r = await inject(username, action);
  if (HALT_MESSAGES[r.state]) throw new Halt(t(HALT_MESSAGES[r.state]), r.state === 'blocked' ? 'blocked' : 'needsLogin');
  return r;
}

async function openProfile(username) {
  const url = `https://www.instagram.com/${username}/`;
  const tab = S.run.tabId != null && await chrome.tabs.get(S.run.tabId).catch(() => null);
  // Eski bir kimlik kullanıcının başka sekmesine denk gelebilir.
  if (tab?.url?.startsWith('https://www.instagram.com/')) {
    await inject(username, 'stale');
    await chrome.tabs.update(tab.id, { url });
  } else {
    // Arka planda yeni sekme: sizi bölmez, ekranı değiştirmez.
    S.run.tabId = (await chrome.tabs.create({ url, active: false })).id;
    await save('run');
  }
  // Üst üste iki aynı okuma: yarım yüklenmiş sayfaya göre karar verme.
  let last = null;
  let seen;
  for (const end = Date.now() + 25000; Date.now() < end; await sleep(800)) {
    if (!isRunning()) throw new Paused();
    const r = await probe(username);
    const { state } = r;
    seen = r.seen ?? seen;
    if (state !== 'loading' && state === last) return state;
    last = state;
  }
  if (injectError) throw new Halt(t('noAccess', { e: injectError }));
  throw new Error(t('unreadable') + describe(seen));
}

async function withdraw(username) {
  const state = await openProfile(username);
  if (state === 'notFound') return 'notFound';
  if (state === 'following') return 'accepted';
  if (state === 'follow') return 'notPending';

  banner(t('withdrawing', { u: username }));
  await sleep(between(1, 2.5));
  if (!isRunning()) throw new Paused();
  await probe(username, 'clickRequested');
  let confirmed = false;
  let seen;
  for (const end = Date.now() + 15000; Date.now() < end;) {
    await sleep(900);
    const r = await probe(username);
    if (r.seen?.length) seen = r.seen;
    if (r.state === 'follow') {
      // Instagram önce başarılı gösterip sonra geri çevirebilir.
      await sleep(2500);
      if ((await probe(username)).state === 'follow') return 'withdrawn';
    } else if (r.confirm && !confirmed) {
      confirmed = Boolean((await probe(username, 'clickConfirm')).clicked);
    }
  }
  throw new Error(t(confirmed ? 'confirmedStillPending' : 'noConfirmButton') + describe(seen));
}

// Çok sayıda profil bulunamadıysa: hesaplar mı kapalı/engelli, yoksa Instagram mı bizi kısıtlıyor?
async function profilesLoad() {
  try {
    return await openProfile(CONTROL_PROFILE) !== 'notFound';
  } catch (e) {
    if (e instanceof Halt || e instanceof Paused) throw e;
    return false;
  }
}

// Bir kişinin sonucunun kısa açıklaması (arayüz dilinde).
const outcome = (i) => t(`outcome.${i.status}`, { note: i.note });

let looping = false;
async function loop() {
  if (looping) return;
  looping = true;
  // Chrome, 30 sn boşta kalan service worker'ı kapatır; API çağrısı süreyi sıfırlar.
  const heartbeat = setInterval(() => chrome.runtime.getPlatformInfo(), 20000);
  let errors = 0;
  let notFound = []; // art arda bulunamayanlar
  try {
    while (isRunning()) {
      // Uzun beklemede service worker uyusun; dakikalık alarm yeniden başlatır.
      if (S.run.nextAt > Date.now() + 120000 && S.run.waitingDay) break;
      if (S.run.nextAt > Date.now()) { await sleep(400); continue; }
      if (S.counter.date !== today()) S.counter = { date: today(), count: 0 };
      if (S.counter.count >= S.settings.dailyLimit) {
        Object.assign(S.run, {
          current: null, nextAt: tomorrow(), waitingDay: true,
          message: t('dailyReached', { n: S.settings.dailyLimit }),
        });
        banner(S.run.message, S.run.nextAt);
        notify(S.run.message, 'dailyLimit');
        await save('run');
        break;
      }
      const item = S.items.find((i) => i.selected && i.status === 'pending');
      if (!item) { await stop(t('allDone', { n: S.items.filter((i) => i.status === 'withdrawn').length }), 'idle', 'done'); break; }

      Object.assign(S.run, { current: item.username, nextAt: 0, waitingDay: false, message: '' });
      await save('run');
      try {
        item.status = await withdraw(item.username);
        item.note = '';
        errors = 0;
      } catch (e) {
        if (e instanceof Paused) continue;
        if (e instanceof Halt) { await stop(e.message, 'paused', e.kind); break; }
        item.status = 'error';
        item.note = e.message;
        errors++;
      }
      item.at = Date.now();
      notFound = item.status === 'notFound' ? [...notFound, item] : [];
      if (item.status === 'withdrawn') S.counter.count++;
      await save('items', 'counter');

      if (errors >= MAX_ERRORS) {
        await stop(t('threeErrors', { note: item.note }), 'paused', 'errors');
        continue;
      }
      if (notFound.length >= MAX_NOT_FOUND) {
        let ok = false;
        let kind = 'blocked';
        let reason = t('noProfiles');
        try {
          ok = await profilesLoad();
        } catch (e) {
          if (e instanceof Paused) { reason = t('pausedDot'); kind = null; }
          else if (e instanceof Halt) { reason = e.message; kind = e.kind; }
          else throw e;
        }
        if (!ok) {
          // Bu sonuçlar güvenilmez; kişiler daha sonra yeniden denensin.
          for (const i of notFound) i.status = 'pending';
          await save('items');
          await stop(reason, 'paused', kind);
          continue;
        }
        notFound = [];
      }
      // "Önce 1 kişiyle dene" tam olarak bir kişiyi işler; sonucu ne olursa olsun durur.
      if (S.run.left != null && --S.run.left <= 0) {
        await stop(t('trialDone', { u: item.username, outcome: outcome(item) }), 'paused', 'trial');
      } else if (isRunning() && S.items.some((i) => i.selected && i.status === 'pending')) {
        // Sırada başka kişi yoksa beklemeden biter (bir sonraki tur "tümü işlendi" der).
        const { minDelay, maxDelay } = S.settings;
        S.run.current = null;
        S.run.nextAt = Date.now()
          + (item.status === 'withdrawn' || item.status === 'error' ? between(minDelay, maxDelay) : between(...SKIP_DELAY));
        S.run.last = `@${item.username} ${outcome(item)}.`;
        banner(S.run.last, S.run.nextAt);
        await save('run');
      }
    }
  } catch (e) {
    await stop(t('unexpected', { e: e.message }), 'paused', 'errors');
  } finally {
    clearInterval(heartbeat);
    looping = false;
  }
}

const num = (v, min, max, def) => (Number.isFinite(+v) ? Math.min(max, Math.max(min, Math.round(+v))) : def);

const handlers = {
  async import({ requests }) {
    if (isRunning()) throw new Error(t('pauseFirst'));
    const old = new Map(S.items.map((i) => [i.username, i]));
    S.items = requests.map((r) => {
      const o = old.get(r.username);
      // Aynı istek daha önce işlendiyse sonucunu koru.
      return o?.timestamp === r.timestamp ? o : { ...r, selected: true, status: 'pending', note: '' };
    });
    await save('items');
    await stop('', 'idle');
  },
  async select({ usernames, value }) {
    const set = new Set(usernames);
    for (const i of S.items) if (set.has(i.username)) i.selected = value;
    await save('items');
  },
  async retry() {
    for (const i of S.items) if (i.status === 'error') Object.assign(i, { status: 'pending', note: '' });
    await save('items');
  },
  async settings({ settings }) {
    const minDelay = num(settings.minDelay, 15, 3600, DEFAULTS.minDelay);
    S.settings = {
      minDelay,
      maxDelay: num(settings.maxDelay, minDelay, 3600, Math.max(minDelay, DEFAULTS.maxDelay)),
      dailyLimit: num(settings.dailyLimit, 1, Infinity, DEFAULTS.dailyLimit),
    };
    await save('settings');
    if (isRunning() && S.run.waitingDay) { // yeni sınırı hemen değerlendir
      S.run.nextAt = 0;
      loop();
    }
  },
  async start({ once }) {
    if (isRunning()) return;
    Object.assign(S.run, { status: 'running', message: '', nextAt: 0, left: once ? 1 : null });
    await save('run');
    chrome.alarms.create('resume', { periodInMinutes: 1 });
    loop();
  },
  async clear() {
    if (isRunning()) throw new Error(t('pauseFirst'));
    const { tabId } = S.run;
    S.items = [];
    await save('items');
    await stop('', 'idle');
    if (tabId != null) chrome.tabs.remove(tabId).catch(() => {});
    S.run.tabId = null;
    await save('run');
  },
  async notifySettings({ notify: n }) {
    S.notify = Object.fromEntries(Object.keys(NOTIFY_DEFAULTS).map((k) => [k, Boolean(n?.[k])]));
    await save('notify');
  },
  // Ayarlardan bağımsız; her tür ayrı kimlikle gösterilir ki birbirinin yerine geçmesin.
  // Windows aynı anda birkaç bildirim açar, fazlasını doğrudan tepsiye atar; bu yüzden aralık uzun.
  async testNotify({ kind, gap = 5000 }) {
    const kinds = kind ? [kind] : Object.keys(KINDS);
    const results = {};
    // Aynı kimliği yenilemek Windows'ta pencere açmadan sessizce günceller; önceki denemeleri silip yeni kimlik kullan.
    for (const old of Object.keys(await chrome.notifications.getAll())) if (old.startsWith('deneme-')) chrome.notifications.clear(old);
    const run = Date.now();
    for (const [n, k] of kinds.entries()) {
      if (!KINDS[k]) throw new Error(t('unknownKind'));
      if (n) await sleep(gap);
      results[k] = await notify(`[Test] ${t(`sample.${k}`)}`, k, { id: `deneme-${run}-${k}`, force: true });
    }
    return { results };
  },
  openApp: () => openApp(),
  pause: () => stop(t('pausedDot')),
};

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  ready.then(() => handlers[msg.type](msg)).then((r) => reply({ ok: true, ...r }), (e) => reply({ error: e.message }));
  return true;
});

// Service worker beklenmedik şekilde kapanırsa kaldığı yerden sürdürür.
chrome.alarms.onAlarm.addListener(() => ready.then(() => { if (isRunning()) loop(); }));

// Tarayıcı yeniden açıldığında çalışan işlem kaldığı yerden sürer.
chrome.runtime.onStartup.addListener(() => ready.then(() => {
  if (!isRunning()) return;
  chrome.alarms.create('resume', { periodInMinutes: 1 });
  loop();
}));

chrome.action.onClicked.addListener(openApp);
chrome.notifications.onClicked.addListener((id) => {
  chrome.notifications.clear(id);
  openApp();
});

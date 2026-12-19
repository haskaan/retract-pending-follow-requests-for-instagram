// Basit çeviri katmanı: Türkçe ve İngilizce. Dil, ayarlar sayfasından seçilir (chrome.storage "lang");
// hiç seçilmediyse tarayıcının arayüz dili kullanılır (Türkçe ise Türkçe, değilse İngilizce).
// Yeni dil eklemek için DICT'e aynı anahtarlarla yeni bir blok ekleyip LANGUAGES'a yazın.
export const LANGUAGES = { tr: 'Türkçe', en: 'English' };

const DICT = {
  tr: {
    appName: 'Retract Pending Follow Requests for Instagram',
    shortName: 'Retract for Instagram',
    h1: 'Instagram için Bekleyen Takip İsteklerini Geri Al',
    settings: 'Ayarlar',
    chooseFile: 'JSON dosyası seç',
    emptyAria: 'JSON dosyası seçmek için tıklayın',
    emptyMain: '<strong>Dosya seçmek için buraya tıklayın</strong> veya <code>pending_follow_requests.json</code> dosyasını bu sayfaya sürükleyin.',
    emptyLocal: 'Dosya bilgisayarınızdan çıkmaz.',
    start: 'Başlat',
    once: 'Önce 1 kişiyle dene',
    pause: 'Duraklat',
    delay: 'Bekleme (sn)',
    delayMaxAria: 'En fazla bekleme (sn)',
    dailyLimit: 'Günlük sınır',
    search: 'Kullanıcı adı veya ad ara',
    searchAria: 'Ara',
    filterAria: 'Duruma göre filtrele',
    allStatuses: 'Tüm durumlar',
    nStatuses: '{n} durum seçili',
    selectAll: 'Görünenleri seç',
    selectNone: 'Görünenlerin seçimini kaldır',
    follow: 'Aktif satırı takip et',
    listAria: 'İstek listesi',
    colUser: 'Kullanıcı',
    colName: 'Ad',
    colDate: 'İstek tarihi',
    colStatus: 'Durum',
    shown: '{shown} / {total} kişi gösteriliyor',
    exportLabel: 'Sonuçları indir:',
    exportCsv: 'CSV',
    exportXlsx: 'Excel',
    clear: 'Listeyi temizle',
    retry: 'Hatalıları yeniden dene',
    selectUser: '@{u} seç',
    'status.pending': 'Bekliyor',
    'status.withdrawn': 'Geri alındı',
    'status.accepted': 'Kabul edilmiş, dokunulmadı',
    'status.notPending': 'Zaten bekleyen istek yok',
    'status.notFound': 'Profil kapalı veya sizi engellemiş',
    'status.error': 'Hata',
    estimate: 'Bugün geri alınan: {used}. Kalan {left} istek en fazla {days} gün sürer.',
    remaining: '{msg} Kalan: {h} sa {m} dk',
    processing: 'İşleniyor: @{u}',
    nextIn: 'Sonraki kişiye: {n} sn',
    opening: 'Sonraki kişi açılıyor…',
    starting: 'Başlıyor…',
    confirmClear: 'Liste ve sonuçlar bu sayfadan silinecek. Instagram\'daki isteklerinize dokunulmaz. Günlük sayaç korunur. Temizlensin mi?',
    confirmStart: 'Seçili {n} bekleyen istek sırayla geri alınacak. Bu işlem otomatik olarak geri döndürülemez. Başlatılsın mı?',
    notJson: 'Dosya geçerli bir JSON değil.',
    skipped: '{n} kayıt okunamadığı için atlandı.',
    exportFile: 'istek-sonuclari',
    'exp.0': 'Kullanıcı adı', 'exp.1': 'Ad', 'exp.2': 'İstek tarihi', 'exp.3': 'Durum', 'exp.4': 'Not', 'exp.5': 'İşlem zamanı', 'exp.6': 'Profil bağlantısı',
    // ayarlar sayfası
    settingsTitle: 'Ayarlar',
    back: '← Ana sayfa',
    language: 'Dil',
    languageHint: 'Hiç seçmezseniz tarayıcınızın diline göre seçilir.',
    notifications: 'Bildirimler',
    notifyHint: 'Hangi durumlarda masaüstü bildirimi gelsin? Duraklat\'a kendiniz bastığınızda bildirim gelmez.',
    testAll: 'Hepsi için deneme bildirimi gönder',
    sending: 'Gönderiliyor (yaklaşık {n} sn)…',
    tryIt: 'Dene',
    sent: 'Gönderildi',
    allSent: 'Altı bildirim de gönderildi.',
    saved: 'Kaydedildi.',
    lastError: 'Son bildirim hatası: {e}',
    notifyHelp: 'Bildirim pencere olarak görünmüyor, yalnızca bildirim tepsisinde birikiyorsa Windows Ayarları → Sistem → Bildirimler bölümünden Chrome için bildirim bannerlarını ve "Rahatsız etme / Odak" modunu kontrol edin.',
    // bildirim türleri
    'kind.done': 'Tüm istekler bittiğinde',
    'kind.needsLogin': 'Instagram girişi veya doğrulaması gerektiğinde',
    'kind.blocked': 'Instagram işlemi kısıtladığında veya profilleri göstermediğinde',
    'kind.errors': 'Art arda hata olduğunda veya sekme kapandığında',
    'kind.dailyLimit': 'Günlük sınıra ulaşıldığında (gece yarısı kendiliğinden devam eder)',
    'kind.trial': '"Önce 1 kişiyle dene" bittiğinde',
    'sample.done': 'Seçili tüm istekler işlendi. Geri alınan: 42.',
    'sample.needsLogin': 'Instagram oturumu açık değil. Açılan sekmede giriş yapıp tekrar başlatın.',
    'sample.blocked': 'Instagram işlemi geçici olarak kısıtladı. En az 24–48 saat bekleyin.',
    'sample.errors': 'Art arda 3 hata oldu. Son hata: Onay butonu bulunamadı.',
    'sample.dailyLimit': 'Günlük sınıra ulaşıldı (80). Gece yarısından sonra kendiliğinden devam edecek.',
    'sample.trial': 'Deneme bitti: @kullanici isteği geri alındı.',
    // arka plan
    bannerPrefix: 'Retract',
    general: 'genel',
    haltLogin: 'Instagram oturumu açık değil. Açılan sekmede giriş yapıp tekrar başlatın.',
    haltChallenge: 'Instagram doğrulama istiyor. Sekmede tamamladıktan sonra tekrar başlatın.',
    haltBlocked: 'Instagram işlemi geçici olarak kısıtladı. En az 24–48 saat bekleyip günlük sınırı düşürün.',
    tabClosed: 'Instagram sekmesi kapatıldı.',
    noAccess: 'Eklenti Instagram sayfasına erişemiyor: {e}',
    unreadable: 'Profil durumu okunamadı',
    seen: ' (ekrandaki butonlar: {list})',
    withdrawing: '@{u} isteği geri alınıyor…',
    confirmedStillPending: 'Onaylandı ama istek hâlâ bekliyor',
    noConfirmButton: 'Onay butonu bulunamadı',
    'outcome.withdrawn': 'isteği geri alındı',
    'outcome.accepted': 'isteğiniz zaten kabul edilmiş, dokunulmadı',
    'outcome.notPending': 'bekleyen istek yok, dokunulmadı',
    'outcome.notFound': 'profil kapalı veya sizi engellemiş',
    'outcome.error': 'hata verdi: {note}',
    dailyReached: 'Günlük sınıra ulaşıldı ({n}). Gece yarısından sonra kendiliğinden devam edecek.',
    allDone: 'Seçili tüm istekler işlendi. Geri alınan: {n}.',
    threeErrors: 'Art arda 3 hata oldu. Son hata: {note}',
    noProfiles: 'Instagram hiçbir profili göstermiyor, kısıtlama olabilir. Son kişiler yeniden "Bekliyor" yapıldı.',
    pausedDot: 'Duraklatıldı.',
    trialDone: 'Deneme bitti: @{u} {outcome}. Sonucu listeden kontrol edip tekrar deneyebilir veya "Başlat"a basabilirsiniz.',
    unexpected: 'Beklenmeyen hata: {e}',
    pauseFirst: 'Önce işlemi duraklatın.',
    unknownKind: 'Bilinmeyen bildirim türü.',
  },

  en: {
    appName: 'Retract Pending Follow Requests for Instagram',
    shortName: 'Retract for Instagram',
    h1: 'Retract Pending Follow Requests for Instagram',
    settings: 'Settings',
    chooseFile: 'Choose JSON file',
    emptyAria: 'Click to choose a JSON file',
    emptyMain: '<strong>Click here to choose a file</strong> or drag your <code>pending_follow_requests.json</code> file onto this page.',
    emptyLocal: 'The file never leaves your computer.',
    start: 'Start',
    once: 'Try with 1 person first',
    pause: 'Pause',
    delay: 'Delay (s)',
    delayMaxAria: 'Maximum delay (s)',
    dailyLimit: 'Daily limit',
    search: 'Search username or name',
    searchAria: 'Search',
    filterAria: 'Filter by status',
    allStatuses: 'All statuses',
    nStatuses: '{n} statuses selected',
    selectAll: 'Select shown',
    selectNone: 'Deselect shown',
    follow: 'Follow active row',
    listAria: 'Request list',
    colUser: 'User',
    colName: 'Name',
    colDate: 'Request date',
    colStatus: 'Status',
    shown: 'Showing {shown} of {total}',
    exportLabel: 'Download results:',
    exportCsv: 'CSV',
    exportXlsx: 'Excel',
    clear: 'Clear list',
    retry: 'Retry failed',
    selectUser: 'Select @{u}',
    'status.pending': 'Pending',
    'status.withdrawn': 'Retracted',
    'status.accepted': 'Already accepted, left alone',
    'status.notPending': 'No pending request anymore',
    'status.notFound': 'Profile closed or has blocked you',
    'status.error': 'Error',
    estimate: 'Retracted today: {used}. The remaining {left} requests will take at most {days} day(s).',
    remaining: '{msg} Remaining: {h} h {m} min',
    processing: 'Processing: @{u}',
    nextIn: 'Next person in: {n} s',
    opening: 'Opening next person…',
    starting: 'Starting…',
    confirmClear: 'The list and results will be removed from this page. Your requests on Instagram are not touched. Today\'s counter is kept. Clear it?',
    confirmStart: 'The {n} selected pending requests will be retracted one by one. This cannot be undone automatically. Start?',
    notJson: 'The file is not valid JSON.',
    skipped: '{n} records could not be read and were skipped.',
    exportFile: 'request-results',
    'exp.0': 'Username', 'exp.1': 'Name', 'exp.2': 'Request date', 'exp.3': 'Status', 'exp.4': 'Note', 'exp.5': 'Processed at', 'exp.6': 'Profile link',
    settingsTitle: 'Settings',
    back: '← Home',
    language: 'Language',
    languageHint: 'If you never choose one, it follows your browser language.',
    notifications: 'Notifications',
    notifyHint: 'When should a desktop notification appear? Nothing is shown when you press Pause yourself.',
    testAll: 'Send a test notification for each',
    sending: 'Sending (about {n} s)…',
    tryIt: 'Try',
    sent: 'Sent',
    allSent: 'All six notifications were sent.',
    saved: 'Saved.',
    lastError: 'Last notification error: {e}',
    notifyHelp: 'If notifications do not pop up and only pile up in the notification tray, check the banner and "Do not disturb / Focus" settings for Chrome in Windows Settings → System → Notifications.',
    'kind.done': 'When all requests are finished',
    'kind.needsLogin': 'When Instagram needs a login or verification',
    'kind.blocked': 'When Instagram restricts the action or stops showing profiles',
    'kind.errors': 'On repeated errors or when the tab was closed',
    'kind.dailyLimit': 'When the daily limit is reached (resumes by itself after midnight)',
    'kind.trial': 'When "Try with 1 person first" is finished',
    'sample.done': 'All selected requests were processed. Retracted: 42.',
    'sample.needsLogin': 'You are not logged in to Instagram. Log in in the opened tab and start again.',
    'sample.blocked': 'Instagram temporarily restricted the action. Wait at least 24–48 hours.',
    'sample.errors': 'Three errors in a row. Last error: Confirm button not found.',
    'sample.dailyLimit': 'Daily limit reached (80). It will resume by itself after midnight.',
    'sample.trial': 'Trial finished: @username request retracted.',
    bannerPrefix: 'Retract',
    general: 'general',
    haltLogin: 'You are not logged in to Instagram. Log in in the opened tab and start again.',
    haltChallenge: 'Instagram is asking for verification. Complete it in the tab, then start again.',
    haltBlocked: 'Instagram temporarily restricted the action. Wait at least 24–48 hours and lower the daily limit.',
    tabClosed: 'The Instagram tab was closed.',
    noAccess: 'The extension cannot access the Instagram page: {e}',
    unreadable: 'Could not read the profile state',
    seen: ' (buttons on screen: {list})',
    withdrawing: 'Retracting the request to @{u}…',
    confirmedStillPending: 'Confirmed but the request is still pending',
    noConfirmButton: 'Confirm button not found',
    'outcome.withdrawn': 'request retracted',
    'outcome.accepted': 'your request was already accepted, left alone',
    'outcome.notPending': 'no pending request, left alone',
    'outcome.notFound': 'profile is closed or has blocked you',
    'outcome.error': 'failed: {note}',
    dailyReached: 'Daily limit reached ({n}). It will resume by itself after midnight.',
    allDone: 'All selected requests were processed. Retracted: {n}.',
    threeErrors: 'Three errors in a row. Last error: {note}',
    noProfiles: 'Instagram is not showing any profile, there may be a restriction. The last people were set back to "Pending".',
    pausedDot: 'Paused.',
    trialDone: 'Trial finished: @{u} {outcome}. Check the result in the list, then try again or press "Start".',
    unexpected: 'Unexpected error: {e}',
    pauseFirst: 'Pause the process first.',
    unknownKind: 'Unknown notification type.',
  },
};

export const detectLang = () => {
  const ui = (globalThis.chrome?.i18n?.getUILanguage?.() || globalThis.navigator?.language || 'en').toLowerCase();
  const code = ui.split('-')[0];
  return code in DICT ? code : 'en';
};

let lang = detectLang();
export const getLang = () => lang;
export const setLang = (l) => { lang = l in DICT ? l : detectLang(); };

export function t(key, params = {}) {
  const s = DICT[lang][key] ?? DICT.en[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => params[k] ?? '');
}

// Kayıtlı dili yükler; yoksa tarayıcı dili geçerli kalır.
export async function initLang() {
  const { lang: saved } = await chrome.storage.local.get('lang');
  setLang(saved);
  return lang;
}

// Dil kayıtlı ayardan değişirse (örn. ayarlar sayfasında) arka plan ve sayfalar güncellenir.
export function onLangChange(fn) {
  chrome.storage.onChanged.addListener((changes) => {
    if (changes.lang) { setLang(changes.lang.newValue); fn(lang); }
  });
}

// HTML'deki data-i18n (metin), data-i18n-html (güvenilir, sabit biçimli metin), data-i18n-attr="attr:anahtar" öznitelikleri.
export function translateDom(root = document) {
  document.documentElement.lang = lang;
  for (const el of root.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of root.querySelectorAll('[data-i18n-html]')) el.innerHTML = t(el.dataset.i18nHtml);
  for (const el of root.querySelectorAll('[data-i18n-attr]')) {
    for (const pair of el.dataset.i18nAttr.split(';')) {
      const [attr, key] = pair.split(':');
      el.setAttribute(attr, t(key));
    }
  }
}

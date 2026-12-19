// Instagram'ın buton yazıları. Instagram metni değiştirirse yalnızca burayı güncelleyin.
// Yazılar küçük harfle ve "ı" yerine "i" ile yazılır (bkz. norm).
export const LABELS = {
  requested: ['istek gönderildi', 'takip isteği gönderildi', 'istendi', 'requested'],
  following: ['takiptesin', 'takip ediliyor', 'following'],
  follow: ['takip et', 'sen de takip et', 'sen de onu takip et', 'follow', 'follow back'],
  confirm: ['takibi birak', 'takipten çik', 'takip isteğini geri al', 'isteği geri al', 'isteği iptal et', 'takip isteğini iptal et',
    'unfollow', 'cancel request', 'cancel follow request'],
  blocked: ['daha sonra tekrar dene', 'bir süre sonra tekrar dene', 'birkaç dakika bekle', 'try again later',
    'wait a few minutes', 'we restrict certain activity', 'we limit how often', 'belirli hareketleri kisitliyoruz'],
  notFound: ['bu sayfaya ulaşilamiyor', 'sayfa kullanilamiyor', 'profil kullanilamiyor', 'profile ulaşilamiyor',
    "this page isn't available", "profile isn't available"],
};

// Instagram sekmesine enjekte edilir; dışarıdaki hiçbir değişkene erişemez.
// action: 'stale' | 'probe' | 'clickRequested' | 'clickConfirm'
export function igPage(username, action, labels) {
  if (action === 'stale') {
    globalThis.__igStale = true;
    return { state: 'loading' };
  }
  if (globalThis.__igStale) return { state: 'loading' }; // yeni sayfa henüz gelmedi

  const path = location.pathname.toLowerCase();
  if (path.startsWith('/accounts/login')) return { state: 'login' };
  if (/^\/(challenge|checkpoint|accounts\/suspended|auth_platform)/.test(path)) return { state: 'challenge' };
  if (path.replace(/\/$/, '') !== `/${username}`) return { state: 'loading' };

  const norm = (s) => s.normalize('NFKC').toLowerCase().replace(/\u0307/g, '').replace(/ı/g, 'i')
    .replace(/’/g, "'").replace(/\s+/g, ' ').trim();
  const text = (el) => {
    const c = el.cloneNode(true);
    c.querySelectorAll('svg,style,script').forEach((n) => n.remove());
    return norm(c.textContent);
  };
  const buttons = (root) => [...root.querySelectorAll('button,[role="button"],[role="menuitem"],[tabindex="0"]')]
    .filter((b) => b.getClientRects().length);
  const contains = (s, key) => labels[key].some((l) => s.includes(l));

  const dialogs = [...document.querySelectorAll('[role="dialog"],[role="alertdialog"]')];
  if (dialogs.some((d) => contains(text(d), 'blocked'))) return { state: 'blocked' };

  const confirm = dialogs.flatMap(buttons).find((b) => labels.confirm.includes(text(b)));

  // Takılma durumunda hata notuna yazılır.
  const seen = (r) => buttons(r).map(text).filter((t) => t && t.length < 40).slice(0, 8);

  // Yalnızca profilin kendi butonu: önerilen hesapların butonlarına asla dokunma.
  // Butondan yukarı çıkarken önce bu profilin adı mı, başka bir profilin bağlantısı mı geliyor?
  const isOwn = (b) => {
    for (let el = b.parentElement; el && el !== document.documentElement; el = el.parentElement) {
      if ([...el.querySelectorAll('h1,h2,h3,span,a')].some((n) => !n.children.length && norm(n.textContent) === username)) return true;
      if ([...el.querySelectorAll('a[href]')].some((a) => {
        const m = /^\/([a-z0-9._]+)\/?$/i.exec(a.getAttribute('href'));
        return m && m[1].toLowerCase() !== username;
      })) return false;
    }
    return false;
  };
  const header = document.querySelector('main header');
  const root = document.querySelector('main') ?? document.body;
  const candidates = [...(header ? buttons(header) : []), ...buttons(root).filter((b) => !header?.contains(b))];
  let state = null;
  let button = null;
  for (const b of candidates) {
    if (b.closest('[role="dialog"]')) continue;
    const t = text(b);
    state = ['requested', 'following', 'follow'].find((k) => labels[k].includes(t)) ?? null;
    if (state && !header?.contains(b) && !isOwn(b)) state = null;
    if (state) { button = b; break; }
  }

  if (!state) {
    const body = text(document.body);
    if (contains(body, 'notFound')) return { state: 'notFound' };
    if (contains(body, 'blocked')) return { state: 'blocked' };
    return { state: 'loading', seen: seen(root) };
  }
  // Oturum kapalıyken de "Takip Et" görünür; bu durumda sonuç güvenilmezdir.
  if (!/(^|;\s*)ds_user_id=\d/.test(document.cookie)) return { state: 'login' };

  if (action === 'clickRequested' && state === 'requested') {
    button.click();
    return { state, clicked: true };
  }
  if (action === 'clickConfirm' && confirm) {
    confirm.click();
    return { state, clicked: true };
  }
  return { state, confirm: Boolean(confirm), seen: dialogs.flatMap(seen) };
}

// Instagram sekmesinin altında durum çubuğu gösterir.
// until verilirse (ms), mesajın yanında her saniye azalan geri sayım gösterilir.
// texts: { next: '... {n} ...', opening: '...' } (arayüz diline göre arka plandan gelir)
export function igBanner(message, until = 0, texts = {}) {
  let el = document.getElementById('istek-geri-al');
  if (!el) {
    el = document.createElement('div');
    el.id = 'istek-geri-al';
    el.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:2147483647;padding:12px 16px;'
      + 'background:#0069d9;color:#fff;font:15px system-ui,sans-serif;text-align:center;pointer-events:none';
    document.documentElement.append(el); // body dışında: sayfa metni taramasını etkilemez
  }
  clearInterval(el._timer);
  const render = () => {
    const left = Math.max(0, Math.ceil((until - Date.now()) / 1000));
    el.textContent = !until ? message : `${message} ${left ? (texts.next ?? '{n}').replace('{n}', left) : (texts.opening ?? '…')}`;
    if (until && !left) clearInterval(el._timer);
  };
  render();
  if (until) el._timer = setInterval(render, 1000);
}

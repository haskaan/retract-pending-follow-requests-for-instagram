import { ICON_DATA } from './icon-data.js';
import { t } from './i18n.js';

// Bildirim türleri. Varsayılan: yalnızca sizden bir şey beklenen durumlar ve her şey bittiğinde.
// Metinler i18n.js'te: kind.<tür> (açıklama) ve sample.<tür> (deneme bildirimi).
export const KINDS = {
  done: { emoji: '✅', on: true },
  needsLogin: { emoji: '🔐', on: true },
  blocked: { emoji: '⛔', on: true },
  errors: { emoji: '⚠️', on: true },
  dailyLimit: { emoji: '⏳', on: false },
  trial: { emoji: '🧪', on: false },
};
// Her türün kendi simgesi var. Simgeler dosya yolu değil data URL olarak verilir (tools/make-icons.mjs üretir).
export const iconFor = (kind) => ICON_DATA[kind] ?? ICON_DATA.base;

// Windows simgeyi bazen göstermediği için tür, başlıktaki emojiyle de belli olur.
export const titleFor = (kind) => `${KINDS[kind]?.emoji ?? ''} ${t('shortName')}`.trim();

export const NOTIFY_DEFAULTS = Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [k, v.on]));

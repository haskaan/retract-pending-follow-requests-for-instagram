// Dil otomatik algılama: kayıtlı dil yokken sayfa, Chrome'un arayüz diline göre açılmalı.
// Her dil için temiz bir Chrome profili `--lang=<kod>` ile başlatılır.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const ext = new URL('../extension', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function check(lang, expected) {
  const dir = mkdtempSync(join(tmpdir(), 'ig-lang-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-pipe', '--enable-unsafe-extension-debugging',
    `--user-data-dir=${dir}`, `--lang=${lang}`, '--no-first-run', 'about:blank'],
  { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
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
    waiting.set(++id, { resolve, reject });
    chrome.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0');
  });
  try {
    const { id: extId } = await cdp('Extensions.loadUnpacked', { path: ext });
    const { targetId } = await cdp('Target.createTarget', { url: `chrome-extension://${extId}/app.html` });
    const { sessionId } = await cdp('Target.attachToTarget', { targetId, flatten: true });
    const run = async (expression) => (await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sessionId)).result.value;
    for (const end = Date.now() + 15000; Date.now() < end; await sleep(200)) {
      if (await run("document.getElementById('settingsBtn')?.textContent")) break;
    }
    const got = await run(`JSON.stringify({ ui: chrome.i18n.getUILanguage(), html: document.documentElement.lang,
      settings: document.getElementById('settingsBtn').textContent, title: document.title, stored: null })`);
    const stored = await run("chrome.storage.local.get('lang').then((d) => d.lang ?? null)");
    console.log(`--lang=${lang} →`, got, 'kayıtlı dil:', stored);
    const r = JSON.parse(got);
    assert.equal(stored, null, 'kayıtlı dil olmamalı');
    assert.equal(r.html, expected.html);
    assert.equal(r.settings, expected.settings);
    assert.equal(r.title, expected.title);
  } finally {
    chrome.kill();
    await sleep(500);
    rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
  }
}

await check('en-US', { html: 'en', settings: 'Settings', title: 'Retract Pending Follow Requests for Instagram' });
await check('tr', { html: 'tr', settings: 'Ayarlar', title: 'Retract Pending Follow Requests for Instagram' });
await check('de', { html: 'en', settings: 'Settings', title: 'Retract Pending Follow Requests for Instagram' }); // desteklenmeyen dil → İngilizce
console.log('Dil algılama testi başarılı.');

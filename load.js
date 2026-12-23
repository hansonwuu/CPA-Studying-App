// Keep upright: iPhones ignore a web app's request to stay vertical, so when the phone turns, the app turns back.
(() => {
  const E = document.documentElement, probe = document.createElement('div'); probe.style.cssText = 'position:fixed;visibility:hidden;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)';
  let last = null;
  const turn = () => {
    const w = innerWidth, h = innerHeight, side = w > h && Math.min(w, h) <= 520 && matchMedia('(pointer: coarse)').matches;
    if (side) {
      const a = typeof window.orientation === 'number' ? window.orientation : (screen.orientation || {}).angle || 90;
      E.dataset.turn = a === -90 || a === 270 ? 'r' : 'l'; E.style.setProperty('--pw', h + 'px'); E.style.setProperty('--ph', w + 'px'); E.style.setProperty('--vh', w / 100 + 'px');
      let k = last; try { k = k || JSON.parse(localStorage.getItem('subledger.insets')); } catch (e) {} if (k) { E.style.setProperty('--sat', k[0] + 'px'); E.style.setProperty('--sab', k[1] + 'px'); }
    } else {
      delete E.dataset.turn; ['--pw', '--ph', '--vh', '--sat', '--sab'].forEach((p) => E.style.removeProperty(p));
      if (h > w && document.body) { document.body.appendChild(probe); const c = getComputedStyle(probe); last = [parseFloat(c.paddingTop) || 0, parseFloat(c.paddingBottom) || 0]; probe.remove(); try { localStorage.setItem('subledger.insets', JSON.stringify(last)); } catch (e) {} }
    }
  };
  turn(); addEventListener('resize', turn); addEventListener('orientationchange', () => { turn(); setTimeout(turn, 120); setTimeout(turn, 400); });
})();
(() => {
  const $ = (id) => document.getElementById(id), D = document.body.dataset, enc = new TextEncoder();
  const app = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches, ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  // the unlocked key stays in this phone's own storage and can't be read back out
  const db = () => new Promise((ok, no) => { const r = indexedDB.open('subledger', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const key = async (v) => { const d = await db(); return new Promise((ok, no) => { const t = d.transaction('k', v === undefined ? 'readonly' : 'readwrite').objectStore('k'), r = v === undefined ? t.get('key') : t.put(v, 'key'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
  const derive = async (p) => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(D.salt), iterations: 600000 }, await crypto.subtle.importKey('raw', enc.encode(p), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  const get = async (f) => { const r = await fetch(f); if (!r.ok) throw new Error('net'); return r.arrayBuffer(); };
  const open = (k, b) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k, b.slice(12));
  const files = { app: get(D.app), pics: get(D.pics) }; files.app.catch(() => {}); files.pics.catch(() => {});
  const urls = {}; let book = null;
  const pics = (n) => urls[n] || (book && book.idx[n] ? (urls[n] = URL.createObjectURL(new Blob([book.buf.slice(book.at + book.idx[n][0], book.at + book.idx[n][0] + book.idx[n][1])], { type: 'image/webp' }))) : '');
  const say = (t, ms) => { const n = $('note'); n.textContent = t; n.hidden = false; setTimeout(() => { n.hidden = true; }, ms); };
  const size = () => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;visibility:hidden;height:var(--tb)'; document.body.append(d); document.documentElement.style.setProperty('--tbpx', d.offsetHeight); d.remove(); };
  async function start(k) {
    const a = JSON.parse(new TextDecoder().decode(await open(k, await files.app)));
    const p = await open(k, await files.pics), n = new DataView(p).getUint32(0, true); book = { buf: p, at: 4 + n, idx: JSON.parse(new TextDecoder().decode(new Uint8Array(p, 4, n))) };
    const s = document.createElement('style'); s.textContent = a.css; document.head.append(s); size(); addEventListener('resize', size);
    $('door').hidden = true; $('root').hidden = false;
    new Function('ROOT', 'PICS', a.js)($('root'), pics);
    try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
    if ('serviceWorker' in navigator) navigator.serviceWorker.ready.then(() => { try { if (!localStorage.getItem('subledger.ready')) { localStorage.setItem('subledger.ready', '1'); say('Saved on this phone. It works without a signal now.', 4200); } } catch (e) {} });
  }
  const door = (add) => { $('door').hidden = false; $('add').hidden = !add; $('ask').hidden = add; if (add && !/Safari/.test(navigator.userAgent) || /CriOS|FxiOS|EdgiOS/.test(navigator.userAgent)) $('chrome').hidden = false; };
  $('here').onclick = () => door(false);
  $('ask').onsubmit = async (e) => {
    e.preventDefault(); const p = $('pass').value.trim().toLowerCase().replace(/[\s\-\u2010-\u2015]+/g, '-'); if (!p) return;
    $('open').disabled = true; $('say').textContent = 'Opening…'; let k;
    try { await files.app; } catch (x) { $('say').textContent = 'You need a signal the first time. Connect, then open the app again.'; $('open').disabled = false; return; }
    try { k = await derive(p); await open(k, await files.app); } catch (x) { $('say').textContent = 'That passcode isn’t right. Check it and try again.'; $('open').disabled = false; return; }
    try { $('pass').blur(); await key(k); } catch (x) {}
    try { await start(k); } catch (x) { $('door').hidden = false; $('say').textContent = 'The app didn’t finish loading. Close it and open it again.'; $('open').disabled = false; }
  };
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((r) => { document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); }); }).catch(() => {});
  (async () => { let k = null; try { k = await key(); } catch (e) {} if (k) { try { return await start(k); } catch (e) {} } door(ios && !app); })();
})();

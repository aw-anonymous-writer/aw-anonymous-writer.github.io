const DB_NAME = 'aw-site';
const STORE = 'prefs';
const KEY = 'theme';

function openDB() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function getTheme() {
  try {
    const db = await openDB();
    return await new Promise(resolve => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).get(KEY);
      req.onsuccess = () => resolve(req.result === 'dark' ? 'dark' : 'light');
      req.onerror = () => resolve('light');
    });
  } catch {
    try { return localStorage.getItem(KEY) === 'dark' ? 'dark' : 'light'; }
    catch { return 'light'; }
  }
}

async function setTheme(theme) {
  try {
    localStorage.setItem(KEY, theme);
    const db = await openDB();
    db.transaction(STORE, 'readwrite').objectStore(STORE).put(theme, KEY);
  } catch {
    // Theme still applies for this page when browser storage is unavailable.
  }
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const button = document.getElementById('theme-toggle');
  if (button) {
    button.textContent = theme === 'dark' ? '🌙' : '☀️';
    button.setAttribute('aria-label', theme === 'dark' ? 'ライトテーマに切り替え' : 'ダークテーマに切り替え');
    button.setAttribute('aria-pressed', String(theme === 'dark'));
  }
}

function installMobileNavigation() {
  const css = document.createElement('style');
  css.textContent = `
    .mood-nav{position:relative!important}
    .mood-nav-toggle{display:none;align-items:center;justify-content:center;gap:8px;min-height:40px;padding:0 12px;border:1px solid rgba(255,255,255,.42);border-radius:8px;background:rgba(255,255,255,.1);color:#fff;font:700 .75rem "Zen Kaku Gothic New",sans-serif;cursor:pointer}
    .mood-nav-toggle .menu-lines,.mood-nav-toggle .menu-lines:before,.mood-nav-toggle .menu-lines:after{display:block;width:15px;height:2px;background:currentColor;border-radius:2px;transition:transform .2s}
    .mood-nav-toggle .menu-lines{position:relative}.mood-nav-toggle .menu-lines:before,.mood-nav-toggle .menu-lines:after{content:"";position:absolute;left:0}.mood-nav-toggle .menu-lines:before{top:-5px}.mood-nav-toggle .menu-lines:after{top:5px}
    .mood-nav.menu-open .mood-nav-toggle .menu-lines{background:transparent}.mood-nav.menu-open .mood-nav-toggle .menu-lines:before{top:0;transform:rotate(45deg)}.mood-nav.menu-open .mood-nav-toggle .menu-lines:after{top:0;transform:rotate(-45deg)}
    @media(max-width:680px){.mood-nav{z-index:50!important}.mood-nav-toggle{display:inline-flex;order:2}.mood-nav .nav-library{order:3;margin-left:auto}.mood-nav #theme-toggle{order:4;flex:none}.mood-nav-links{display:none!important;position:absolute;top:calc(100% + 8px);left:0;right:0;z-index:60;margin:0!important;padding:10px;border:1px solid rgba(255,255,255,.19);border-radius:14px;background:rgba(30,23,46,.97);box-shadow:0 18px 42px rgba(8,5,14,.32);backdrop-filter:blur(16px)}.mood-nav.menu-open .mood-nav-links{display:grid!important;gap:4px}.mood-nav-links a{display:flex;align-items:center;min-height:46px;padding:0 13px;border-radius:9px;color:rgba(255,255,255,.88)!important;font-size:.85rem}.mood-nav-links a:hover,.mood-nav-links a:focus-visible{background:rgba(255,255,255,.1);color:#ffe8ad!important}.mood-home .hero-main{min-height:0}.mood-home .hero-bottom{padding-inline:1rem}.mood-home .bottom-scroll{display:none}.mood-search .library-results{grid-template-columns:1fr}.mood-id .anatomy-grid{grid-template-columns:1fr}.mood-home .id-teaser,.mood-home .search-invitation,.mood-id .guide-outro{max-width:calc(100% - 2rem)}.mood-footer{gap:12px;flex-wrap:wrap}.mood-footer>span{margin-left:0}}
    @media(max-width:390px){.mood-nav{width:calc(100% - 1.25rem)!important;gap:6px!important}.mood-brand{font-size:.62rem!important}.mood-brand small{font-size:.34rem!important}.mood-nav-toggle{min-height:36px;padding:0 9px;font-size:.68rem}.mood-nav .nav-library{padding:7px!important;font-size:.6rem!important}.mood-nav .theme-btn{width:30px!important;height:30px!important}}
    @media(prefers-reduced-motion:reduce){.mood-nav-toggle *{transition:none!important}}
  `;
  document.head.appendChild(css);

  document.querySelectorAll('.mood-nav').forEach(nav => {
    const links = nav.querySelector('.mood-nav-links');
    if (!links || nav.querySelector('.mood-nav-toggle')) return;
    const button = document.createElement('button');
    button.className = 'mood-nav-toggle';
    button.type = 'button';
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-label', 'メニューを開く');
    button.setAttribute('aria-controls', `mobile-menu-${Math.random().toString(36).slice(2, 9)}`);
    links.id = button.getAttribute('aria-controls');
    button.innerHTML = '<span class="menu-lines" aria-hidden="true"></span><span class="menu-label">メニュー</span>';

    const close = () => {
      nav.classList.remove('menu-open');
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-label', 'メニューを開く');
      button.querySelector('.menu-label').textContent = 'メニュー';
    };
    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') !== 'true';
      nav.classList.toggle('menu-open', open);
      button.setAttribute('aria-expanded', String(open));
      button.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
      button.querySelector('.menu-label').textContent = open ? '閉じる' : 'メニュー';
    });
    links.addEventListener('click', event => {
      if (event.target.closest('a')) close();
    });
    document.addEventListener('pointerdown', event => {
      if (!nav.contains(event.target)) close();
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') { close(); button.focus(); }
    });
    nav.insertBefore(button, nav.querySelector('.nav-library') || nav.querySelector('#theme-toggle'));
  });
}

async function initTheme() {
  const theme = await getTheme();
  applyTheme(theme);
  const button = document.getElementById('theme-toggle');
  if (button) {
    button.addEventListener('click', async () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      await setTheme(next);
    });
  }
}

installMobileNavigation();
initTheme();

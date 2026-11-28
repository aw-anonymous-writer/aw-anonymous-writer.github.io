(function() {
  'use strict';
  // Zero UI v2 - hamburger only

  let pages = [];
  let hamburgerOpen = false;

  async function loadSitemap() {
    try {
      const res = await fetch('sitemap-zero.json');
      if (!res.ok) throw new Error('fetch failed');
      const data = await res.json();
      pages = data.pages || [];
    } catch (e) {
      console.warn('Zero UI sitemap load failed', e);
      pages = [
        { title: 'トップ', url: '/' },
        { title: '作品検索', url: '/search.html' },
        { title: 'てくてくダンジョン', url: '/tekuteku_dungeon/' },
        { title: '特例国家保全士', url: '/tokurei-hozen/' }
      ];
    }
  }

  function createHiddenNav() {
    const nav = document.createElement('nav');
    nav.setAttribute('aria-label', 'サイトナビゲーション');
    nav.style.cssText = 'position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0;';
    pages.forEach(p => {
      const a = document.createElement('a');
      a.href = p.url;
      a.textContent = p.title;
      if (p.external) a.target = '_blank';
      nav.appendChild(a);
    });
    document.body.appendChild(nav);
  }

  function createUI() {
    const style = document.createElement('style');
    style.textContent = `
      #zero-hamburger {
        position: fixed;
        bottom: 1.2rem;
        right: 1.2rem;
        z-index: 9999;
        width: 3rem;
        height: 3rem;
        border-radius: 50%;
        border: 1px solid rgba(255,255,255,0.25);
        background: rgba(20,20,28,0.9);
        color: #fff;
        font-size: 1.5rem;
        cursor: pointer;
        backdrop-filter: blur(10px);
        transition: transform 0.2s;
      }
      #zero-hamburger:hover { transform: scale(1.1); }
      .zero-ham-menu {
        position: fixed;
        bottom: 5rem;
        right: 1.2rem;
        z-index: 9999;
        background: rgba(18,18,26,0.97);
        border-radius: 14px;
        min-width: 200px;
        box-shadow: 0 12px 40px rgba(0,0,0,0.55);
        overflow: hidden;
        transform: scale(0.85);
        opacity: 0;
        pointer-events: none;
        transition: all 0.28s cubic-bezier(0.34, 1.56, 0.64, 1);
        transform-origin: bottom right;
      }
      .zero-ham-menu.open {
        transform: scale(1);
        opacity: 1;
        pointer-events: auto;
      }
      .zero-ham-menu a, .zero-ham-menu button {
        display: block;
        width: 100%;
        padding: 0.8rem 1.2rem;
        color: #f0e6ff;
        text-decoration: none;
        font-size: 0.9rem;
        background: transparent;
        border: none;
        text-align: left;
        cursor: pointer;
        border-bottom: 1px solid rgba(255,255,255,0.06);
      }
      .zero-ham-menu a:hover, .zero-ham-menu button:hover { background: rgba(155,126,217,0.35); }
      .zero-help-overlay {
        position: fixed;
        inset: 0;
        background: rgba(0,0,0,0.6);
        z-index: 10001;
        display: flex;
        align-items: center;
        justify-content: center;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.3s;
      }
      .zero-help-overlay.open { opacity: 1; pointer-events: auto; }
      .zero-help-box {
        background: #16161e;
        color: #f0e6ff;
        padding: 1.8rem;
        border-radius: 16px;
        max-width: 420px;
        width: 90%;
        box-shadow: 0 20px 60px rgba(0,0,0,0.6);
      }
      .zero-help-box h3 { margin: 0 0 1rem; color: #d4c4f0; }
      .zero-help-box p { margin: 0.6rem 0; font-size: 0.92rem; line-height: 1.6; }
      .zero-help-box button {
        margin-top: 1.2rem;
        background: #9b7ed9;
        color: #fff;
        border: none;
        padding: 0.5rem 1.2rem;
        border-radius: 8px;
        cursor: pointer;
      }
    `;
    document.head.appendChild(style);

    const ham = document.createElement('button');
    ham.id = 'zero-hamburger';
    ham.innerHTML = '☰';
    ham.setAttribute('aria-label', 'メニュー');
    document.body.appendChild(ham);
  }

  function showHelp(firstTime = false) {
    const overlay = document.createElement('div');
    overlay.className = 'zero-help-overlay';
    overlay.innerHTML = `
      <div class="zero-help-box">
        <h3>メニューの使い方</h3>
        <p>右下のハンバーガーボタン（☰）を押すとメニューが開きます。</p>
        <p>メニュー内の「❓ ヘルプ」から、いつでもこの説明を見られます。</p>
        <button type="button">わかった</button>
      </div>
    `;
    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add('open'));

    const close = () => {
      overlay.classList.remove('open');
      setTimeout(() => overlay.remove(), 300);
      if (firstTime) localStorage.setItem('zero-ui-seen', '1');
    };
    overlay.querySelector('button').addEventListener('click', close);
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
  }

  function openHamburger() {
    if (hamburgerOpen) { closeHamburger(); return; }
    hamburgerOpen = true;

    const menu = document.createElement('div');
    menu.className = 'zero-ham-menu';
    menu.innerHTML = pages.map(p =>
      `<a href="${p.url}" ${p.external ? 'target="_blank"' : ''}>${p.title}</a>`
    ).join('') + '<button type="button" id="zero-help-btn">❓ ヘルプ</button>';
    document.body.appendChild(menu);
    requestAnimationFrame(() => menu.classList.add('open'));

    menu.querySelector('#zero-help-btn').addEventListener('click', () => {
      closeHamburger();
      showHelp();
    });

    const close = (e) => {
      if (!menu.contains(e.target) && e.target.id !== 'zero-hamburger') {
        closeHamburger();
        document.removeEventListener('click', close);
      }
    };
    setTimeout(() => document.addEventListener('click', close), 10);
  }

  function closeHamburger() {
    document.querySelectorAll('.zero-ham-menu').forEach(el => {
      el.classList.remove('open');
      setTimeout(() => el.remove(), 250);
    });
    hamburgerOpen = false;
  }

  function setupEvents() {
    const btn = document.getElementById('zero-hamburger');
    if (btn) {
      btn.addEventListener('click', function(e) {
        e.stopPropagation();
        openHamburger();
      });
    }
  }

  async function init() {
    await loadSitemap();
    createHiddenNav();
    createUI();
    setupEvents();

    if (!localStorage.getItem('zero-ui-seen')) {
      setTimeout(() => showHelp(true), 600);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

(function() {
  'use strict';
  // Zero UI v4 - radial (pointer) + hamburger

  let pages = [];
  let radialOpen = false;
  let hamburgerOpen = false;
  let pressTimer = null;
  let startX = 0, startY = 0;
  let tapCount = 0;
  let lastTapTime = 0;
  let isPressing = false;

  async function loadSitemap() {
    try {
      const res = await fetch('sitemap-zero.json');
      if (!res.ok) throw new Error('fetch failed');
      const data = await res.json();
      pages = data.pages || [];
      console.log('[ZeroUI] pages loaded:', pages.length);
    } catch (e) {
      console.warn('[ZeroUI] sitemap load failed', e);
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
      .zero-radial {
        position: fixed;
        z-index: 10000;
        pointer-events: none;
      }
      .zero-radial .item {
        position: absolute;
        width: 70px;
        height: 70px;
        margin: -35px 0 0 -35px;
        border-radius: 50%;
        background: rgba(20,20,28,0.94);
        color: #f0e6ff;
        display: flex;
        align-items: center;
        justify-content: center;
        text-align: center;
        font-size: 0.66rem;
        line-height: 1.2;
        cursor: pointer;
        pointer-events: auto;
        border: 1px solid rgba(212,196,240,0.45);
        box-shadow: 0 4px 18px rgba(0,0,0,0.45);
        transform: scale(0);
        transition: transform 0.32s cubic-bezier(0.34, 1.56, 0.64, 1);
      }
      .zero-radial.open .item { transform: scale(1); }
      .zero-radial .item:hover { background: #9b7ed9; color: #fff; }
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
        <p><strong>放射状メニュー</strong>：画面の任意の場所を長押し（PCは右クリック）、またはトリプルタップすると開きます。</p>
        <p><strong>ハンバーガー</strong>：右下の☰ボタンを押すと通常のメニューが開きます。</p>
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

  function openRadial(x, y) {
    console.log('[ZeroUI] openRadial', x, y);
    if (radialOpen || !pages.length) return;
    closeHamburger();
    radialOpen = true;

    const container = document.createElement('div');
    container.className = 'zero-radial';
    document.body.appendChild(container);

    const radius = 110;
    const count = Math.min(pages.length, 6);
    const angleStep = (Math.PI * 2) / count;

    pages.slice(0, count).forEach((p, i) => {
      const angle = angleStep * i - Math.PI / 2;
      let px = x + Math.cos(angle) * radius;
      let py = y + Math.sin(angle) * radius;
      px = Math.max(50, Math.min(window.innerWidth - 50, px));
      py = Math.max(50, Math.min(window.innerHeight - 50, py));

      const item = document.createElement('a');
      item.className = 'item';
      item.href = p.url;
      item.textContent = p.title;
      if (p.external) item.target = '_blank';
      item.style.left = px + 'px';
      item.style.top = py + 'px';
      item.style.transitionDelay = (i * 0.04) + 's';
      container.appendChild(item);
    });

    requestAnimationFrame(() => container.classList.add('open'));

    const close = () => {
      container.classList.remove('open');
      setTimeout(() => container.remove(), 300);
      radialOpen = false;
      document.removeEventListener('click', close);
    };
    setTimeout(() => document.addEventListener('click', close), 100);
  }

  function openHamburger() {
    if (hamburgerOpen) { closeHamburger(); return; }
    document.querySelectorAll('.zero-radial').forEach(el => el.remove());
    radialOpen = false;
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

  function cancelPress() {
    if (pressTimer) {
      clearTimeout(pressTimer);
      pressTimer = null;
    }
    isPressing = false;
  }

  function setupEvents() {
    console.log('[ZeroUI] setting up events');

    // Pointer events for both mouse and touch (modern browsers)
    document.addEventListener('pointerdown', function(e) {
      if (e.button === 2) return; // ignore right click here
      if (e.target.closest('#zero-hamburger, .zero-ham-menu, input, textarea, a, button')) return;
      startX = e.clientX;
      startY = e.clientY;
      isPressing = true;
      pressTimer = setTimeout(function() {
        if (isPressing) {
          console.log('[ZeroUI] long press detected');
          openRadial(startX, startY);
          isPressing = false;
        }
      }, 450);
    });

    document.addEventListener('pointermove', function(e) {
      if (!isPressing) return;
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 18) {
        cancelPress();
      }
    });

    document.addEventListener('pointerup', function() {
      cancelPress();
    });

    document.addEventListener('pointercancel', cancelPress);

    // Right click (desktop)
    document.addEventListener('contextmenu', function(e) {
      if (e.target.closest('input, textarea, a, button, #zero-hamburger')) return;
      e.preventDefault();
      console.log('[ZeroUI] contextmenu');
      openRadial(e.clientX, e.clientY);
    });

    // Triple tap (touch)
    document.addEventListener('touchend', function(e) {
      if (e.changedTouches.length !== 1) return;
      if (e.target.closest('#zero-hamburger, .zero-ham-menu')) return;
      const now = Date.now();
      if (now - lastTapTime < 400) {
        tapCount++;
      } else {
        tapCount = 1;
      }
      lastTapTime = now;
      if (tapCount >= 3) {
        tapCount = 0;
        const t = e.changedTouches[0];
        console.log('[ZeroUI] triple tap');
        openRadial(t.clientX, t.clientY);
      }
    }, { passive: true });

    // Hamburger
    const btn = document.getElementById('zero-hamburger');
    if (btn) {
      btn.addEventListener('click', function(e) {
        e.stopPropagation();
        openHamburger();
      });
    }
  }

  async function init() {
    console.log('[ZeroUI] init');
    await loadSitemap();
    createHiddenNav();
    createUI();
    setupEvents();

    if (!localStorage.getItem('zero-ui-seen')) {
      setTimeout(() => showHelp(true), 800);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

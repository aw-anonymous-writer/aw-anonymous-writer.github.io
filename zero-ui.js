(function() {
  'use strict';
  // Zero UI v5 - robust radial

  let pages = [];
  let radialOpen = false;
  let hamburgerOpen = false;
  let pressTimer = null;
  let startX = 0, startY = 0;
  let tapTimes = [];

  async function loadSitemap() {
    try {
      const res = await fetch('sitemap-zero.json');
      const data = await res.json();
      pages = data.pages || [];
    } catch (e) {
      pages = [
        { title: 'トップ', url: '/' },
        { title: '作品検索', url: '/search.html' },
        { title: 'てくてくダンジョン', url: '/tekuteku_dungeon/' },
        { title: '特例国家保全士', url: '/tokurei-hozen/' }
      ];
    }
    if (!pages.length) pages = [{ title: 'トップ', url: '/' }];
    console.log('[ZeroUI] ready, pages:', pages.length);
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
      }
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
      .zero-ham-menu.open { transform: scale(1); opacity: 1; pointer-events: auto; }
      .zero-ham-menu a, .zero-ham-menu button {
        display: block; width: 100%; padding: 0.8rem 1.2rem;
        color: #f0e6ff; text-decoration: none; font-size: 0.9rem;
        background: transparent; border: none; text-align: left; cursor: pointer;
        border-bottom: 1px solid rgba(255,255,255,0.06);
      }
      .zero-ham-menu a:hover, .zero-ham-menu button:hover { background: rgba(155,126,217,0.35); }
      .zero-radial { position: fixed; z-index: 10000; pointer-events: none; }
      .zero-radial .item {
        position: absolute; width: 74px; height: 74px; margin: -37px 0 0 -37px;
        border-radius: 50%; background: rgba(20,20,28,0.95); color: #f0e6ff;
        display: flex; align-items: center; justify-content: center;
        text-align: center; font-size: 0.68rem; line-height: 1.2; cursor: pointer;
        pointer-events: auto; border: 1px solid rgba(212,196,240,0.5);
        box-shadow: 0 6px 20px rgba(0,0,0,0.5);
        transform: scale(0);
        transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
      }
      .zero-radial.open .item { transform: scale(1); }
      .zero-radial .item:hover { background: #9b7ed9; color: #fff; }
      .zero-help-overlay {
        position: fixed; inset: 0; background: rgba(0,0,0,0.65);
        z-index: 10001; display: flex; align-items: center; justify-content: center;
        opacity: 0; pointer-events: none; transition: opacity 0.3s;
      }
      .zero-help-overlay.open { opacity: 1; pointer-events: auto; }
      .zero-help-box {
        background: #16161e; color: #f0e6ff; padding: 1.8rem; border-radius: 16px;
        max-width: 420px; width: 90%; box-shadow: 0 20px 60px rgba(0,0,0,0.6);
      }
      .zero-help-box h3 { margin: 0 0 1rem; color: #d4c4f0; }
      .zero-help-box p { margin: 0.6rem 0; font-size: 0.92rem; line-height: 1.6; }
      .zero-help-box button {
        margin-top: 1.2rem; background: #9b7ed9; color: #fff; border: none;
        padding: 0.5rem 1.2rem; border-radius: 8px; cursor: pointer;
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
        <p><strong>放射状メニュー</strong><br>・画面の空いている場所を長押し（約0.5秒）<br>・またはトリプルタップ<br>・PCは右クリックでも開きます</p>
        <p><strong>ハンバーガー</strong>：右下の☰ボタン</p>
        <p>メニュー内の「❓ ヘルプ」からいつでもこの説明を見られます。</p>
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
    overlay.querySelector('button').onclick = close;
    overlay.onclick = e => { if (e.target === overlay) close(); };
  }

  function openRadial(x, y) {
    console.log('[ZeroUI] opening radial at', x, y);
    if (radialOpen) return;
    closeHamburger();
    radialOpen = true;

    const container = document.createElement('div');
    container.className = 'zero-radial';
    document.body.appendChild(container);

    const radius = 115;
    const count = Math.min(pages.length, 6);
    const step = (Math.PI * 2) / count;

    pages.slice(0, count).forEach((p, i) => {
      const ang = step * i - Math.PI / 2;
      let px = x + Math.cos(ang) * radius;
      let py = y + Math.sin(ang) * radius;
      px = Math.max(55, Math.min(window.innerWidth - 55, px));
      py = Math.max(55, Math.min(window.innerHeight - 55, py));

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
      setTimeout(() => container.remove(), 280);
      radialOpen = false;
      document.removeEventListener('click', close);
    };
    setTimeout(() => document.addEventListener('click', close), 80);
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

    menu.querySelector('#zero-help-btn').onclick = () => { closeHamburger(); showHelp(); };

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

  function isInteractive(el) {
    return el.closest && el.closest('a, button, input, textarea, select, #zero-hamburger, .zero-ham-menu, .zero-radial');
  }

  function setupEvents() {
    // === Long press (mouse + touch) ===
    function startPress(clientX, clientY, target) {
      if (isInteractive(target)) return;
      startX = clientX;
      startY = clientY;
      clearTimeout(pressTimer);
      pressTimer = setTimeout(() => {
        openRadial(startX, startY);
      }, 420);
    }

    function movePress(clientX, clientY) {
      if (!pressTimer) return;
      if (Math.hypot(clientX - startX, clientY - startY) > 20) {
        clearTimeout(pressTimer);
        pressTimer = null;
      }
    }

    function endPress() {
      clearTimeout(pressTimer);
      pressTimer = null;
    }

    // Mouse
    document.addEventListener('mousedown', e => {
      if (e.button !== 0) return;
      startPress(e.clientX, e.clientY, e.target);
    }, true);

    document.addEventListener('mousemove', e => movePress(e.clientX, e.clientY), true);
    document.addEventListener('mouseup', endPress, true);

    // Touch
    document.addEventListener('touchstart', e => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      startPress(t.clientX, t.clientY, e.target);
    }, { capture: true, passive: true });

    document.addEventListener('touchmove', e => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      movePress(t.clientX, t.clientY);
    }, { capture: true, passive: true });

    document.addEventListener('touchend', endPress, { capture: true, passive: true });
    document.addEventListener('touchcancel', endPress, { capture: true, passive: true });

    // Right click
    document.addEventListener('contextmenu', e => {
      if (isInteractive(e.target)) return;
      e.preventDefault();
      openRadial(e.clientX, e.clientY);
    }, true);

    // Triple tap
    document.addEventListener('touchend', e => {
      if (e.changedTouches.length !== 1) return;
      if (isInteractive(e.target)) return;
      const now = Date.now();
      tapTimes.push(now);
      tapTimes = tapTimes.filter(t => now - t < 500);
      if (tapTimes.length >= 3) {
        tapTimes = [];
        const t = e.changedTouches[0];
        openRadial(t.clientX, t.clientY);
      }
    }, { capture: true, passive: true });

    // Hamburger
    document.getElementById('zero-hamburger').addEventListener('click', e => {
      e.stopPropagation();
      openHamburger();
    });
  }

  async function init() {
    await loadSitemap();
    createHiddenNav();
    createUI();
    setupEvents();
    console.log('[ZeroUI] events attached');

    if (!localStorage.getItem('zero-ui-seen')) {
      setTimeout(() => showHelp(true), 700);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

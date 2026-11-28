(function() {
  'use strict';
  // Zero UI v6 - defensive radial + debug

  let pages = [];
  let radialOpen = false;
  let hamburgerOpen = false;

  async function loadSitemap() {
    try {
      const res = await fetch('sitemap-zero.json');
      const data = await res.json();
      pages = data.pages || [];
    } catch {
      pages = [
        { title: 'トップ', url: '/' },
        { title: '作品検索', url: '/search.html' },
        { title: 'てくてくダンジョン', url: '/tekuteku_dungeon/' },
        { title: '特例国家保全士', url: '/tokurei-hozen/' }
      ];
    }
    if (!pages.length) pages = [{ title: 'トップ', url: '/' }];
    console.log('[ZeroUI v6] pages:', pages.length);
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
    // Prevent browser long-press menu as much as possible
    document.body.style.webkitTouchCallout = 'none';
    document.body.style.webkitUserSelect = 'none';
    document.body.style.userSelect = 'none';
    document.body.style.touchAction = 'manipulation';

    const style = document.createElement('style');
    style.textContent = `
      #zero-hamburger {
        position: fixed; bottom: 1.2rem; right: 1.2rem; z-index: 9999;
        width: 3rem; height: 3rem; border-radius: 50%;
        border: 1px solid rgba(255,255,255,0.25);
        background: rgba(20,20,28,0.9); color: #fff; font-size: 1.5rem;
        cursor: pointer; backdrop-filter: blur(10px);
      }
      #zero-debug {
        position: fixed; bottom: 1.2rem; left: 1.2rem; z-index: 9999;
        background: #9b7ed9; color: #fff; border: none;
        padding: 0.5rem 0.8rem; border-radius: 8px; font-size: 0.75rem;
        cursor: pointer;
      }
      .zero-ham-menu {
        position: fixed; bottom: 5rem; right: 1.2rem; z-index: 9999;
        background: rgba(18,18,26,0.97); border-radius: 14px; min-width: 200px;
        box-shadow: 0 12px 40px rgba(0,0,0,0.55); overflow: hidden;
        transform: scale(0.85); opacity: 0; pointer-events: none;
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

    // Temporary debug button to force-open radial
    const dbg = document.createElement('button');
    dbg.id = 'zero-debug';
    dbg.textContent = '放射テスト';
    dbg.onclick = () => openRadial(window.innerWidth / 2, window.innerHeight / 2);
    document.body.appendChild(dbg);
  }

  function showHelp(firstTime = false) {
    const overlay = document.createElement('div');
    overlay.className = 'zero-help-overlay';
    overlay.innerHTML = `
      <div class="zero-help-box">
        <h3>メニューの使い方</h3>
        <p><strong>放射状メニュー</strong><br>空いている場所を長押し（約0.4秒）またはトリプルタップ。<br>PCは右クリックでも開きます。</p>
        <p><strong>ハンバーガー</strong>：右下の☰</p>
        <p>左下の「放射テスト」ボタンでも確認できます。</p>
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
    console.log('[ZeroUI] openRadial', x, y);
    if (radialOpen) return;
    closeHamburger();
    radialOpen = true;

    const container = document.createElement('div');
    container.className = 'zero-radial';
    document.body.appendChild(container);

    const radius = 120;
    const count = Math.min(pages.length, 6);
    const step = (Math.PI * 2) / count;

    pages.slice(0, count).forEach((p, i) => {
      const ang = step * i - Math.PI / 2;
      let px = x + Math.cos(ang) * radius;
      let py = y + Math.sin(ang) * radius;
      px = Math.max(60, Math.min(window.innerWidth - 60, px));
      py = Math.max(60, Math.min(window.innerHeight - 60, py));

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

  function setupEvents() {
    let timer = null;
    let sx = 0, sy = 0;
    let taps = [];

    function begin(x, y, target) {
      if (target.closest && target.closest('#zero-hamburger, #zero-debug, .zero-ham-menu, a, button, input, textarea')) return;
      sx = x; sy = y;
      clearTimeout(timer);
      timer = setTimeout(() => {
        console.log('[ZeroUI] longpress fired');
        openRadial(sx, sy);
      }, 400);
    }

    function move(x, y) {
      if (timer && Math.hypot(x - sx, y - sy) > 25) {
        clearTimeout(timer);
        timer = null;
      }
    }

    function end() {
      clearTimeout(timer);
      timer = null;
    }

    // Pointer (covers mouse + touch on modern browsers)
    document.addEventListener('pointerdown', e => {
      if (e.button > 0) return;
      begin(e.clientX, e.clientY, e.target);
    }, true);

    document.addEventListener('pointermove', e => move(e.clientX, e.clientY), true);
    document.addEventListener('pointerup', end, true);
    document.addEventListener('pointercancel', end, true);

    // Extra touch for older devices
    document.addEventListener('touchstart', e => {
      if (e.touches.length === 1) {
        const t = e.touches[0];
        begin(t.clientX, t.clientY, e.target);
      }
    }, { capture: true, passive: true });

    document.addEventListener('touchmove', e => {
      if (e.touches.length === 1) {
        const t = e.touches[0];
        move(t.clientX, t.clientY);
      }
    }, { capture: true, passive: true });

    document.addEventListener('touchend', end, { capture: true, passive: true });

    // Right click
    document.addEventListener('contextmenu', e => {
      if (e.target.closest && e.target.closest('a, button, input, textarea')) return;
      e.preventDefault();
      e.stopPropagation();
      openRadial(e.clientX, e.clientY);
    }, true);

    // Triple tap
    document.addEventListener('touchend', e => {
      if (e.changedTouches.length !== 1) return;
      if (e.target.closest && e.target.closest('#zero-hamburger, #zero-debug, .zero-ham-menu')) return;
      const now = Date.now();
      taps.push(now);
      taps = taps.filter(t => now - t < 450);
      if (taps.length >= 3) {
        taps = [];
        const t = e.changedTouches[0];
        console.log('[ZeroUI] triple');
        openRadial(t.clientX, t.clientY);
      }
    }, { capture: true, passive: true });

    document.getElementById('zero-hamburger').onclick = e => {
      e.stopPropagation();
      openHamburger();
    };
  }

  async function init() {
    await loadSitemap();
    createHiddenNav();
    createUI();
    setupEvents();
    console.log('[ZeroUI v6] ready');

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

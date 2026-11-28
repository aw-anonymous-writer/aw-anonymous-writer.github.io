(function() {
  'use strict';

  const SCRIPT = document.currentScript || document.querySelector('script[src*="zero-ui.js"]');
  const BASE = SCRIPT ? SCRIPT.src.replace(/zero-ui\.js.*$/, '') : '/';

  let pages = [];
  let radialOpen = false;
  let paletteOpen = false;
  let longPressTimer = null;
  let startX = 0, startY = 0;

  async function loadSitemap() {
    try {
      const res = await fetch(BASE + 'sitemap-zero.json');
      const data = await res.json();
      pages = data.pages || [];
    } catch (e) {
      console.warn('Zero UI sitemap load failed', e);
      pages = [];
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

  function createAmbientBar() {
    const bar = document.createElement('div');
    bar.id = 'zero-ambient';
    bar.innerHTML = '<span class="pill">タップ / 右クリックでメニュー · 任意のキーでコマンド</span>';
    document.body.appendChild(bar);

    const style = document.createElement('style');
    style.textContent = `
      #zero-ambient {
        position: fixed;
        bottom: 1.2rem;
        left: 50%;
        transform: translateX(-50%);
        z-index: 9998;
        pointer-events: none;
      }
      #zero-ambient .pill {
        background: rgba(0,0,0,0.55);
        color: #fff;
        font-size: 0.72rem;
        padding: 0.4rem 1rem;
        border-radius: 999px;
        backdrop-filter: blur(8px);
        letter-spacing: 0.04em;
        opacity: 0.7;
        transition: opacity 0.3s;
      }
      #zero-ambient:hover .pill { opacity: 1; }
      .zero-radial {
        position: fixed;
        z-index: 9999;
        pointer-events: none;
      }
      .zero-radial .item {
        position: absolute;
        width: 72px;
        height: 72px;
        margin: -36px 0 0 -36px;
        border-radius: 50%;
        background: rgba(20,20,28,0.92);
        color: #f0e6ff;
        display: flex;
        align-items: center;
        justify-content: center;
        text-align: center;
        font-size: 0.68rem;
        line-height: 1.2;
        cursor: pointer;
        pointer-events: auto;
        border: 1px solid rgba(212,196,240,0.4);
        box-shadow: 0 4px 20px rgba(0,0,0,0.4);
        transform: scale(0);
        transition: transform 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
      }
      .zero-radial.open .item { transform: scale(1); }
      .zero-radial .item:hover {
        background: #9b7ed9;
        color: #fff;
      }
      .zero-palette {
        position: fixed;
        inset: 0;
        background: rgba(0,0,0,0.4);
        z-index: 10000;
        display: flex;
        align-items: flex-start;
        justify-content: center;
        padding-top: 15vh;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.25s cubic-bezier(0.4, 0, 0.2, 1);
      }
      .zero-palette.open {
        opacity: 1;
        pointer-events: auto;
      }
      .zero-palette .box {
        width: min(480px, 90vw);
        background: rgba(18,18,26,0.96);
        border-radius: 12px;
        overflow: hidden;
        box-shadow: 0 20px 60px rgba(0,0,0,0.5);
        transform: translateY(-20px);
        transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
      }
      .zero-palette.open .box { transform: translateY(0); }
      .zero-palette input {
        width: 100%;
        padding: 1rem 1.2rem;
        border: none;
        background: transparent;
        color: #fff;
        font-size: 1rem;
        outline: none;
      }
      .zero-palette .list {
        max-height: 50vh;
        overflow-y: auto;
      }
      .zero-palette .list a {
        display: block;
        padding: 0.7rem 1.2rem;
        color: #e0d8f0;
        text-decoration: none;
        border-top: 1px solid rgba(255,255,255,0.06);
      }
      .zero-palette .list a:hover,
      .zero-palette .list a.active {
        background: rgba(155,126,217,0.3);
        color: #fff;
      }
    `;
    document.head.appendChild(style);
  }

  function openRadial(x, y) {
    if (radialOpen || !pages.length) return;
    closePalette();
    radialOpen = true;

    const container = document.createElement('div');
    container.className = 'zero-radial';
    document.body.appendChild(container);

    const radius = 110;
    const count = Math.min(pages.length, 8);
    const angleStep = (Math.PI * 2) / count;

    pages.slice(0, count).forEach((p, i) => {
      const angle = angleStep * i - Math.PI / 2;
      let px = x + Math.cos(angle) * radius;
      let py = y + Math.sin(angle) * radius;

      // Clamp to viewport
      px = Math.max(40, Math.min(window.innerWidth - 40, px));
      py = Math.max(40, Math.min(window.innerHeight - 40, py));

      const item = document.createElement('a');
      item.className = 'item';
      item.href = p.url;
      item.textContent = p.title.replace(/\s+/g, '\n');
      if (p.external) item.target = '_blank';
      item.style.left = px + 'px';
      item.style.top = py + 'px';
      item.style.transitionDelay = (i * 0.04) + 's';
      container.appendChild(item);
    });

    requestAnimationFrame(() => container.classList.add('open'));

    const close = () => {
      container.classList.remove('open');
      setTimeout(() => container.remove(), 350);
      radialOpen = false;
      document.removeEventListener('click', close);
      document.removeEventListener('contextmenu', close);
    };
    setTimeout(() => {
      document.addEventListener('click', close);
      document.addEventListener('contextmenu', close);
    }, 10);
  }

  function openPalette() {
    if (paletteOpen) return;
    closeRadial();
    paletteOpen = true;

    const overlay = document.createElement('div');
    overlay.className = 'zero-palette';
    overlay.innerHTML = `
      <div class="box">
        <input type="text" placeholder="ページを検索..." autocomplete="off">
        <div class="list"></div>
      </div>
    `;
    document.body.appendChild(overlay);

    const input = overlay.querySelector('input');
    const list = overlay.querySelector('.list');

    function render(q = '') {
      const lower = q.toLowerCase();
      const filtered = pages.filter(p =>
        p.title.toLowerCase().includes(lower) ||
        (p.keywords || []).some(k => k.toLowerCase().includes(lower))
      );
      list.innerHTML = filtered.map(p =>
        `<a href="${p.url}" ${p.external ? 'target="_blank"' : ''}>${p.title}</a>`
      ).join('') || '<div style="padding:1rem;color:#888;text-align:center;">見つかりません</div>';
    }

    render();
    input.focus();
    input.addEventListener('input', () => render(input.value));

    requestAnimationFrame(() => overlay.classList.add('open'));

    const close = () => {
      overlay.classList.remove('open');
      setTimeout(() => overlay.remove(), 250);
      paletteOpen = false;
    };
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    document.addEventListener('keydown', function esc(e) {
      if (e.key === 'Escape') { close(); document.removeEventListener('keydown', esc); }
    });
  }

  function closeRadial() {
    document.querySelectorAll('.zero-radial').forEach(el => el.remove());
    radialOpen = false;
  }
  function closePalette() {
    document.querySelectorAll('.zero-palette').forEach(el => el.remove());
    paletteOpen = false;
  }

  function setupEvents() {
    // Right click / context menu
    document.addEventListener('contextmenu', e => {
      if (e.target.closest('input, textarea, select, button, a')) return;
      e.preventDefault();
      openRadial(e.clientX, e.clientY);
    });

    // Long press for mobile
    document.addEventListener('touchstart', e => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      startX = t.clientX;
      startY = t.clientY;
      longPressTimer = setTimeout(() => {
        openRadial(startX, startY);
      }, 550);
    }, { passive: true });

    document.addEventListener('touchmove', e => {
      if (!longPressTimer) return;
      const t = e.touches[0];
      if (Math.hypot(t.clientX - startX, t.clientY - startY) > 10) {
        clearTimeout(longPressTimer);
        longPressTimer = null;
      }
    }, { passive: true });

    document.addEventListener('touchend', () => {
      clearTimeout(longPressTimer);
      longPressTimer = null;
    });

    // Command palette on any key (except when typing in input)
    document.addEventListener('keydown', e => {
      if (e.target.matches('input, textarea, select') || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key.length === 1 && !paletteOpen) {
        e.preventDefault();
        openPalette();
        setTimeout(() => {
          const inp = document.querySelector('.zero-palette input');
          if (inp) inp.value = e.key;
          inp && inp.dispatchEvent(new Event('input'));
        }, 50);
      }
    });

    // Ambient bar tap opens palette
    document.addEventListener('click', e => {
      if (e.target.closest('#zero-ambient')) openPalette();
    });
  }

  async function init() {
    await loadSitemap();
    createHiddenNav();
    createAmbientBar();
    setupEvents();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

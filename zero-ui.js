(function() {
  'use strict';

  let pages = [];
  let radialOpen = false;
  let hamburgerOpen = false;
  let radialCloseHandler = null;
  let hamburgerCloseHandler = null;

  async function loadSitemap() {
    try {
      const response = await fetch('sitemap-zero.json');
      if (!response.ok) throw new Error('Sitemap request failed');
      const data = await response.json();
      pages = Array.isArray(data.pages) ? data.pages : [];
    } catch (error) {
      pages = [
        { title: 'トップ', url: '/' },
        { title: '作品検索データベース', url: '/search.html' },
        { title: 'てくてくダンジョン', url: '/tekuteku_dungeon/' },
        { title: '特例国家保全士', url: '/tokurei-hozen/' }
      ];
    }
    if (!pages.length) pages = [{ title: 'トップ', url: '/' }];
  }

  function createHiddenNav() {
    const nav = document.createElement('nav');
    nav.setAttribute('aria-label', 'サイトナビゲーション');
    nav.className = 'visually-hidden';
    pages.forEach(page => {
      const link = document.createElement('a');
      link.href = page.url;
      link.textContent = page.title;
      if (page.external) { link.target = '_blank'; link.rel = 'noopener noreferrer'; }
      nav.appendChild(link);
    });
    document.body.appendChild(nav);
  }

  function createUI() {
    const navStyle = document.createElement('style');
    navStyle.textContent = '.visually-hidden{position:absolute!important;width:1px!important;height:1px!important;padding:0!important;margin:-1px!important;overflow:hidden!important;clip:rect(0,0,0,0)!important;white-space:nowrap!important;border:0!important}';
    document.head.appendChild(navStyle);

    const button = document.createElement('button');
    button.id = 'zero-hamburger';
    button.type = 'button';
    button.textContent = '☰';
    button.setAttribute('aria-label', 'サイトメニューを開く');
    button.setAttribute('aria-expanded', 'false');
    document.body.appendChild(button);
    button.addEventListener('click', event => {
      event.stopPropagation();
      openHamburger();
    });
  }

  function showHelp(firstTime = false) {
    const overlay = document.createElement('div');
    overlay.className = 'zero-help-overlay';
    overlay.innerHTML = '<div class="zero-help-box" role="dialog" aria-modal="true" aria-labelledby="zero-help-title"><h3 id="zero-help-title">メニューの使い方</h3><p><strong>指でもマウスでも</strong>、画面の空いている場所を長押しすると放射状メニューが開きます。マウスは右クリックでも開けます。</p><p>右下のメニューボタンからも、いつでもページ一覧を開けます。</p><button type="button">わかった</button></div>';
    document.body.appendChild(overlay);
    requestAnimationFrame(() => overlay.classList.add('open'));
    const close = () => {
      overlay.classList.remove('open');
      setTimeout(() => overlay.remove(), 280);
      if (firstTime) {
        try { localStorage.setItem('zero-ui-seen', '1'); } catch (error) { /* storage may be unavailable */ }
      }
    };
    overlay.querySelector('button').addEventListener('click', close);
    overlay.addEventListener('click', event => { if (event.target === overlay) close(); });
    document.addEventListener('keydown', function onKey(event) {
      if (event.key === 'Escape') { close(); document.removeEventListener('keydown', onKey); }
    });
  }

  function closeRadial() {
    const radial = document.querySelector('.zero-radial');
    if (radial) {
      radial.classList.remove('open');
      setTimeout(() => radial.remove(), 320);
    }
    if (radialCloseHandler) {
      document.removeEventListener('pointerdown', radialCloseHandler, true);
      radialCloseHandler = null;
    }
    radialOpen = false;
  }

  function openRadial(x, y) {
    if (radialOpen || !pages.length) return;
    closeHamburger();
    radialOpen = true;

    const container = document.createElement('div');
    container.className = 'zero-radial';
    container.setAttribute('role', 'navigation');
    container.setAttribute('aria-label', 'サイトナビゲーション');
    document.body.appendChild(container);

    const count = Math.min(pages.length, 6);
    const radius = Math.max(78, Math.min(132, Math.min(window.innerWidth, window.innerHeight) * .27));
    const itemRadius = window.innerWidth <= 420 ? 40 : 47;
    const step = (Math.PI * 2) / count;
    const safeX = Math.max(itemRadius + 8, Math.min(window.innerWidth - itemRadius - 8, x));
    const safeY = Math.max(itemRadius + 8, Math.min(window.innerHeight - itemRadius - 8, y));

    pages.slice(0, count).forEach((page, index) => {
      const angle = step * index - Math.PI / 2;
      const px = Math.max(itemRadius + 8, Math.min(window.innerWidth - itemRadius - 8, safeX + Math.cos(angle) * radius));
      const py = Math.max(itemRadius + 8, Math.min(window.innerHeight - itemRadius - 8, safeY + Math.sin(angle) * radius));
      const link = document.createElement('a');
      link.className = 'item';
      link.href = page.url;
      link.textContent = page.title;
      link.setAttribute('aria-label', page.title);
      if (page.external) { link.target = '_blank'; link.rel = 'noopener noreferrer'; }
      link.style.left = `${px}px`;
      link.style.top = `${py}px`;
      link.style.transitionDelay = `${index * 35}ms`;
      container.appendChild(link);
    });

    requestAnimationFrame(() => container.classList.add('open'));
    radialCloseHandler = event => {
      if (event.target.closest && event.target.closest('.zero-radial .item')) return;
      closeRadial();
    };
    setTimeout(() => {
      if (radialOpen && radialCloseHandler) document.addEventListener('pointerdown', radialCloseHandler, true);
    }, 100);
  }

  function closeHamburger() {
    const menu = document.querySelector('.zero-ham-menu');
    if (menu) {
      menu.classList.remove('open');
      setTimeout(() => menu.remove(), 240);
    }
    if (hamburgerCloseHandler) {
      document.removeEventListener('pointerdown', hamburgerCloseHandler, true);
      hamburgerCloseHandler = null;
    }
    hamburgerOpen = false;
    const trigger = document.getElementById('zero-hamburger');
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
  }

  function openHamburger() {
    if (hamburgerOpen) { closeHamburger(); return; }
    closeRadial();
    hamburgerOpen = true;
    const trigger = document.getElementById('zero-hamburger');
    if (trigger) trigger.setAttribute('aria-expanded', 'true');

    const menu = document.createElement('nav');
    menu.className = 'zero-ham-menu';
    menu.setAttribute('aria-label', 'サイトメニュー');
    pages.forEach(page => {
      const link = document.createElement('a');
      link.href = page.url;
      link.textContent = page.title;
      if (page.external) { link.target = '_blank'; link.rel = 'noopener noreferrer'; }
      menu.appendChild(link);
    });
    const help = document.createElement('button');
    help.type = 'button';
    help.textContent = 'メニューの使い方';
    help.addEventListener('click', () => { closeHamburger(); showHelp(); });
    menu.appendChild(help);
    document.body.appendChild(menu);
    requestAnimationFrame(() => menu.classList.add('open'));

    hamburgerCloseHandler = event => {
      if (!menu.contains(event.target) && event.target !== trigger) closeHamburger();
    };
    setTimeout(() => {
      if (hamburgerOpen && hamburgerCloseHandler) document.addEventListener('pointerdown', hamburgerCloseHandler, true);
    }, 50);
  }

  function setupEvents() {
    let pressTimer = null;
    let startX = 0;
    let startY = 0;
    let activePointerId = null;
    let openedByPress = false;

    function excluded(target) {
      return Boolean(target && target.closest && target.closest('#zero-hamburger, .zero-ham-menu, .zero-radial, a, button, input, textarea, select, label'));
    }
    function clearPress() {
      if (pressTimer) clearTimeout(pressTimer);
      pressTimer = null;
      activePointerId = null;
    }

    document.addEventListener('pointerdown', event => {
      if (event.isPrimary === false || (event.pointerType === 'mouse' && event.button !== 0) || excluded(event.target)) return;
      startX = event.clientX;
      startY = event.clientY;
      activePointerId = event.pointerId;
      openedByPress = false;
      clearPress();
      activePointerId = event.pointerId;
      pressTimer = setTimeout(() => {
        openedByPress = true;
        openRadial(startX, startY);
      }, 450);
    }, true);

    document.addEventListener('pointermove', event => {
      if (activePointerId !== event.pointerId || !pressTimer) return;
      if (Math.hypot(event.clientX - startX, event.clientY - startY) > 14) clearPress();
    }, true);
    document.addEventListener('pointerup', clearPress, true);
    document.addEventListener('pointercancel', clearPress, true);

    document.addEventListener('contextmenu', event => {
      if (excluded(event.target)) return;
      event.preventDefault();
      openRadial(event.clientX, event.clientY);
    }, true);

    document.addEventListener('click', event => {
      if (!openedByPress) return;
      event.preventDefault();
      event.stopPropagation();
      openedByPress = false;
    }, true);

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') { closeRadial(); closeHamburger(); }
    });
  }

  async function init() {
    await loadSitemap();
    createHiddenNav();
    createUI();
    setupEvents();
    let hasSeen = false;
    try { hasSeen = localStorage.getItem('zero-ui-seen') === '1'; } catch (error) { hasSeen = true; }
    if (!hasSeen) setTimeout(() => showHelp(true), 900);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();

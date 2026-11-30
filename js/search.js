(() => {
  'use strict';

  const REPO = 'aw-anonymous-writer/novels_lists';
  const API = `https://api.github.com/repos/${REPO}/contents/works?ref=main&per_page=100`;
  const CACHE_KEY = 'aw-works-index-v2';
  const CACHE_TTL = 15 * 60 * 1000;
  const FIELDS = {
    title: work => [work.title, work.short_title],
    tags: work => work.tags,
    genre: work => work.genre,
    intro: work => [work.catchphrase, work.introduction],
    meta: work => [work.id, work.status]
  };
  const $ = (selector, root = document) => root.querySelector(selector);
  const normalise = value => String(value ?? '').normalize('NFKC').toLocaleLowerCase('ja').replace(/[ァ-ヶ]/g, char => String.fromCharCode(char.charCodeAt(0) - 0x60)).trim();
  const flatten = value => Array.isArray(value) ? value : value == null ? [] : [value];
  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]);

  function safeURL(value) {
    try {
      const url = new URL(value);
      return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
    } catch { return ''; }
  }

  function cleanWork(raw) {
    if (!raw || typeof raw !== 'object' || !raw.id || !raw.title) return null;
    return {
      id: String(raw.id), title: String(raw.title), short_title: String(raw.short_title || ''),
      genre: String(raw.genre || 'ジャンル未設定'), tags: flatten(raw.tags).filter(Boolean).map(String),
      catchphrase: String(raw.catchphrase || ''), introduction: String(raw.introduction || ''),
      status: String(raw.status || '状態未設定'), kakuyomu_url: safeURL(raw.kakuyomu_url),
      special_site: safeURL(raw.special_site)
    };
  }

  function readCache() {
    try {
      const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
      if (cached && Array.isArray(cached.works)) return cached;
    } catch { /* Storage can be disabled or full. */ }
    return null;
  }

  function writeCache(works) {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), works })); }
    catch { /* The live index remains usable without local storage. */ }
  }

  async function fetchWithTimeout(url, options = {}, timeout = 12000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try { return await fetch(url, { ...options, signal: controller.signal }); }
    finally { clearTimeout(timer); }
  }

  async function fetchWorks() {
    const cached = readCache();
    if (cached?.works.length && Date.now() - cached.savedAt < CACHE_TTL) return cached.works;

    try {
      const response = await fetchWithTimeout(API, { headers: { Accept: 'application/vnd.github+json' } });
      if (!response.ok) throw new Error(`一覧取得に失敗しました (${response.status})`);
      const folders = await response.json();
      const workFolders = folders.filter(item => item.type === 'dir' && /^AWN-[\w-]+$/i.test(item.name));
      const settled = await Promise.allSettled(workFolders.map(async folder => {
        const infoURL = `https://raw.githubusercontent.com/${REPO}/main/${folder.path}/info.json`;
        const result = await fetchWithTimeout(infoURL);
        if (!result.ok) throw new Error(`${folder.name}: ${result.status}`);
        return cleanWork(await result.json());
      }));
      const works = settled.filter(item => item.status === 'fulfilled' && item.value).map(item => item.value);
      if (!works.length && workFolders.length) throw new Error('作品データを読み込めませんでした');
      works.sort((a, b) => a.id.localeCompare(b.id, 'ja'));
      writeCache(works);
      return works;
    } catch (error) {
      if (cached?.works.length) return cached.works;
      throw error;
    }
  }

  function termScore(work, term, filters) {
    let best = 0;
    const weights = { title: 12, tags: 9, genre: 7, intro: 2, meta: 5 };
    for (const [field, getter] of Object.entries(FIELDS)) {
      if (!filters[field]) continue;
      const value = flatten(getter(work)).map(normalise).join(' ');
      if (value.includes(term)) best = Math.max(best, weights[field] + (value.startsWith(term) ? 2 : 0));
    }
    return best;
  }

  function highlight(text, terms) {
    const source = escapeHTML(text);
    if (!terms.length) return source;
    const unique = [...new Set(terms)].sort((a, b) => b.length - a.length);
    const pattern = unique.map(term => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
    if (!pattern) return source;
    return source.replace(new RegExp(`(${pattern})`, 'giu'), '<mark>$1</mark>');
  }

  function getFilters() {
    const filters = {};
    document.querySelectorAll('#filters [data-filter]').forEach(button => { filters[button.dataset.filter] = button.classList.contains('on'); });
    return filters;
  }

  function matchesStatus(work, value) { return !value || work.status === value; }

  function cardMarkup(work, terms, index) {
    const kakuyomu = safeURL(work.kakuyomu_url);
    const special = safeURL(work.special_site);
    const intro = work.introduction || '紹介文は準備中です。';
    const tags = work.tags.map(tag => `<span>${highlight(tag, terms)}</span>`).join('');
    return `<article class="result-card" style="animation-delay:${Math.min(index * 45, 270)}ms">
      <div class="result-card-head"><span class="result-id">${highlight(work.id, terms)}</span><span class="result-status">${highlight(work.status, terms)}</span></div>
      <h3>${kakuyomu ? `<a href="${escapeHTML(kakuyomu)}" target="_blank" rel="noopener noreferrer">${highlight(work.title, terms)}</a>` : highlight(work.title, terms)}</h3>
      <p class="result-genre">${highlight(work.genre, terms)}${work.short_title ? ` <span aria-hidden="true">·</span> ${highlight(work.short_title, terms)}` : ''}</p>
      ${work.catchphrase ? `<p class="result-catch">${highlight(work.catchphrase, terms)}</p>` : ''}
      ${tags ? `<div class="result-tags" aria-label="タグ">${tags}</div>` : ''}
      <p class="result-intro is-collapsed">${highlight(intro, terms).replace(/\n/g, '<br>')}</p>
      <div class="card-actions">${kakuyomu ? `<a class="card-link" href="${escapeHTML(kakuyomu)}" target="_blank" rel="noopener noreferrer">カクヨムで読む <span aria-hidden="true">↗</span></a>` : ''}${special ? `<a class="card-link secondary" href="${escapeHTML(special)}" target="_blank" rel="noopener noreferrer">特設サイト <span aria-hidden="true">↗</span></a>` : ''}<button class="more" type="button" aria-expanded="false">あらすじを読む</button></div>
    </article>`;
  }

  function updateURL(query) {
    const url = new URL(location.href);
    if (query) url.searchParams.set('q', query); else url.searchParams.delete('q');
    history.replaceState(null, '', url);
  }

  function render(works, input) {
    const resultRoot = $('#results');
    const query = input.value.trim();
    const terms = normalise(query).split(/\s+/).filter(Boolean);
    const filters = getFilters();
    const status = $('#status-filter').value;
    const sort = $('#sort').value;
    let list = works.map(work => ({ work, score: terms.reduce((sum, term) => sum + termScore(work, term, filters), 0) }))
      .filter(item => matchesStatus(item.work, status) && (!terms.length || item.score > 0));

    if (sort === 'title') list.sort((a, b) => a.work.title.localeCompare(b.work.title, 'ja'));
    else if (sort === 'id') list.sort((a, b) => a.work.id.localeCompare(b.work.id, 'ja'));
    else if (sort === 'status') list.sort((a, b) => a.work.status.localeCompare(b.work.status, 'ja') || a.work.id.localeCompare(b.work.id, 'ja'));
    else list.sort((a, b) => b.score - a.score || a.work.id.localeCompare(b.work.id, 'ja'));

    $('#clear-search').hidden = !query;
    updateURL(query);
    resultRoot.setAttribute('aria-busy', 'false');
    if (!list.length) {
      resultRoot.innerHTML = `<div class="empty-state"><strong>物語が見つかりませんでした</strong><p>キーワードを短くするか、検索項目を増やしてみてください。</p></div>`;
      return;
    }
    resultRoot.innerHTML = `<p class="result-count"><strong>${list.length}</strong> 件の作品${terms.length ? 'が見つかりました' : ''}</p>${list.map(({ work }, index) => cardMarkup(work, terms, index)).join('')}`;
    resultRoot.querySelectorAll('.more').forEach(button => button.addEventListener('click', () => {
      const intro = button.closest('.result-card').querySelector('.result-intro');
      const expanded = button.getAttribute('aria-expanded') === 'true';
      button.setAttribute('aria-expanded', String(!expanded));
      intro.classList.toggle('is-collapsed', expanded);
      button.textContent = expanded ? 'あらすじを読む' : '閉じる';
    }));
  }

  async function init() {
    const input = $('#search');
    const resultRoot = $('#results');
    input.value = new URLSearchParams(location.search).get('q') || '';
    input.addEventListener('input', () => render(window.awWorks, input));
    $('#clear-search').addEventListener('click', () => { input.value = ''; input.focus(); render(window.awWorks, input); });
    document.querySelectorAll('#filters [data-filter]').forEach(button => button.addEventListener('click', () => {
      button.classList.toggle('on');
      button.setAttribute('aria-pressed', String(button.classList.contains('on')));
      render(window.awWorks, input);
    }));
    $('#reset-filters').addEventListener('click', () => {
      document.querySelectorAll('#filters [data-filter]').forEach(button => { button.classList.add('on'); button.setAttribute('aria-pressed', 'true'); });
      render(window.awWorks, input);
    });
    document.querySelectorAll('[data-query]').forEach(button => button.addEventListener('click', () => {
      input.value = button.dataset.query;
      render(window.awWorks, input);
      input.focus();
    }));
    $('#sort').addEventListener('change', () => render(window.awWorks, input));
    $('#status-filter').addEventListener('change', () => render(window.awWorks, input));
    document.addEventListener('keydown', event => {
      if (event.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName) && !event.metaKey && !event.ctrlKey) {
        event.preventDefault(); input.focus();
      }
      if (event.key === 'Escape' && document.activeElement === input && input.value) {
        input.value = ''; render(window.awWorks, input);
      }
    });

    try {
      window.awWorks = await fetchWorks();
      $('#archive-total').textContent = String(window.awWorks.length).padStart(2, '0');
      const statuses = [...new Set(window.awWorks.map(work => work.status))].sort((a, b) => a.localeCompare(b, 'ja'));
      statuses.forEach(value => $('#status-filter').insertAdjacentHTML('beforeend', `<option value="${escapeHTML(value)}">${escapeHTML(value)}</option>`));
      render(window.awWorks, input);
    } catch (error) {
      console.error('作品データの読み込みに失敗しました', error);
      resultRoot.setAttribute('aria-busy', 'false');
      resultRoot.innerHTML = '<div class="empty-state"><strong>作品データを読み込めませんでした</strong><p>通信状況をご確認のうえ、時間をおいて再度お試しください。</p></div>';
      $('#archive-total').textContent = '—';
    }
  }

  init();
})();

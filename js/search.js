const REPO = 'aw-anonymous-writer/novels_lists';

async function fetchWorks() {
  const res = await fetch(`https://api.github.com/repos/${REPO}/contents/works`);
  if (!res.ok) throw new Error('list failed');
  const folders = await res.json();
  const works = [];
  for (const folder of folders) {
    if (folder.type !== 'dir') continue;
    try {
      const infoRes = await fetch(`https://raw.githubusercontent.com/${REPO}/main/${folder.path}/info.json`);
      if (!infoRes.ok) continue;
      works.push(await infoRes.json());
    } catch (e) { console.warn(folder.name, e); }
  }
  return works;
}

function matches(work, q, filters) {
  if (!q) return true;
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return true;

  const check = (text) => text && terms.every(t => text.toLowerCase().includes(t));

  if (filters.title && check(work.title + ' ' + (work.short_title || ''))) return true;
  if (filters.tags && work.tags.some(t => check(t))) return true;
  if (filters.intro && check(work.introduction)) return true;
  if (filters.genre && check(work.genre)) return true;
  return false;
}

function highlight(text, query) {
  if (!query || !text) return text;
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  let result = text;
  terms.forEach(term => {
    const re = new RegExp(`(${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    result = result.replace(re, '<mark>$1</mark>');
  });
  return result;
}

function render(works, query, filters, sortBy) {
  const el = document.getElementById('results');
  let list = works.filter(w => matches(w, query, filters));

  if (sortBy === 'title') {
    list.sort((a, b) => (a.title || '').localeCompare(b.title || '', 'ja'));
  } else if (sortBy === 'id') {
    list.sort((a, b) => (a.id || '').localeCompare(b.id || ''));
  } else if (sortBy === 'status') {
    list.sort((a, b) => (a.status || '').localeCompare(b.status || '', 'ja'));
  }

  if (!list.length) {
    el.innerHTML = '<div class="no-results">該当する作品がありません</div>';
    return;
  }

  const count = `<div class="result-count">${list.length} 件見つかりました</div>`;
  el.innerHTML = count + list.map(w => `
    <article class="result-card">
      <h3><a href="${w.kakuyomu_url || '#'}" target="_blank" rel="noopener">${highlight(w.title, query)}</a></h3>
      <div class="result-meta">${w.id} · ${w.genre} · ${w.status || ''}</div>
      ${w.catchphrase ? `<p class="catch">${highlight(w.catchphrase, query)}</p>` : ''}
      <div class="result-tags">${w.tags.map(t => `<span>${highlight(t, query)}</span>`).join('')}</div>
      <div class="intro" style="max-height:4.5em; overflow:hidden; transition:max-height 0.3s;">${highlight(w.introduction.replace(/\n/g, '<br>'), query)}</div>
      <button class="more" type="button" style="margin-top:0.8rem; background:transparent; border:1px solid var(--border); color:var(--text-muted); padding:0.35rem 0.9rem; border-radius:6px; cursor:pointer;">続きを読む</button>
      ${w.special_site ? `<p class="links" style="margin-top:0.9rem;"><a href="${w.special_site}">特設サイト</a></p>` : ''}
    </article>
  `).join('');

  el.querySelectorAll('.more').forEach(btn => {
    btn.addEventListener('click', () => {
      const intro = btn.previousElementSibling;
      if (intro.style.maxHeight === 'none' || intro.style.maxHeight === '') {
        intro.style.maxHeight = '4.5em';
        btn.textContent = '続きを読む';
      } else {
        intro.style.maxHeight = 'none';
        btn.textContent = '閉じる';
      }
    });
  });
}

async function init() {
  const input = document.getElementById('search');
  const filterBtns = document.querySelectorAll('#filters button');
  const sortSelect = document.getElementById('sort');
  let works = [];
  const getFilters = () => {
    const f = { title: false, tags: false, intro: false, genre: false };
    filterBtns.forEach(b => { if (b.classList.contains('on')) f[b.dataset.filter] = true; });
    return f;
  };
  try {
    works = await fetchWorks();
  } catch {
    document.getElementById('results').innerHTML = '<div class="no-results">データを読み込めませんでした</div>';
    return;
  }
  const update = () => render(works, input.value.trim(), getFilters(), sortSelect ? sortSelect.value : 'relevance');
  input.addEventListener('input', update);
  filterBtns.forEach(b => b.addEventListener('click', () => { b.classList.toggle('on'); update(); }));
  if (sortSelect) sortSelect.addEventListener('change', update);
  update();
}

init();

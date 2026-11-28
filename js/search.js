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
  const lower = q.toLowerCase();
  if (filters.title && (work.title.toLowerCase().includes(lower) || (work.short_title || '').toLowerCase().includes(lower))) return true;
  if (filters.tags && work.tags.some(t => t.toLowerCase().includes(lower))) return true;
  if (filters.intro && work.introduction.toLowerCase().includes(lower)) return true;
  if (filters.genre && work.genre.toLowerCase().includes(lower)) return true;
  return false;
}

function render(works, query, filters) {
  const el = document.getElementById('results');
  const list = works.filter(w => matches(w, query, filters));
  if (!list.length) {
    el.innerHTML = '<div class="empty">該当する作品がありません</div>';
    return;
  }
  el.innerHTML = list.map(w => `
    <article class="card">
      <h2><a href="${w.kakuyomu_url}" target="_blank" rel="noopener">${w.title}</a></h2>
      <div class="meta">${w.id} · ${w.genre}</div>
      ${w.catchphrase ? `<p class="catch">${w.catchphrase}</p>` : ''}
      <div class="tags">${w.tags.map(t => `<span class="tag">${t}</span>`).join('')}</div>
      <div class="intro">${w.introduction}</div>
      <button class="more" type="button">続きを読む</button>
      ${w.special_site ? `<p class="links"><a href="${w.special_site}">特設サイト</a></p>` : ''}
    </article>
  `).join('');

  el.querySelectorAll('.more').forEach(btn => {
    btn.addEventListener('click', () => {
      const intro = btn.previousElementSibling;
      intro.classList.toggle('open');
      btn.textContent = intro.classList.contains('open') ? '閉じる' : '続きを読む';
    });
  });
}

async function init() {
  const input = document.getElementById('search');
  const filterBtns = document.querySelectorAll('#filters button');
  let works = [];
  const getFilters = () => {
    const f = { title: false, tags: false, intro: false, genre: false };
    filterBtns.forEach(b => { if (b.classList.contains('on')) f[b.dataset.filter] = true; });
    return f;
  };
  try {
    works = await fetchWorks();
  } catch {
    document.getElementById('results').innerHTML = '<div class="empty">データを読み込めませんでした</div>';
    return;
  }
  const update = () => render(works, input.value.trim(), getFilters());
  input.addEventListener('input', update);
  filterBtns.forEach(b => b.addEventListener('click', () => { b.classList.toggle('on'); update(); }));
  update();
}

init();

const REPO = 'aw-anonymous-writer/novels_lists';
const WORKS_PATH = 'works';

async function fetchWorks() {
  const treeUrl = `https://api.github.com/repos/${REPO}/contents/${WORKS_PATH}`;
  const res = await fetch(treeUrl);
  if (!res.ok) throw new Error('Failed to list works');
  const folders = await res.json();

  const works = [];
  for (const folder of folders) {
    if (folder.type !== 'dir') continue;
    try {
      const infoRes = await fetch(`https://api.github.com/repos/${REPO}/contents/${folder.path}/info.json`);
      if (!infoRes.ok) continue;
      const infoData = await infoRes.json();
      const content = atob(infoData.content.replace(/\n/g, ''));
      works.push(JSON.parse(content));
    } catch (e) {
      console.warn('Failed to load', folder.name, e);
    }
  }
  return works;
}

function matches(work, query, filters) {
  if (!query) return true;
  const q = query.toLowerCase();
  if (filters.title && (work.title.toLowerCase().includes(q) || (work.short_title && work.short_title.toLowerCase().includes(q)))) return true;
  if (filters.tags && work.tags.some(t => t.toLowerCase().includes(q))) return true;
  if (filters.intro && work.introduction.toLowerCase().includes(q)) return true;
  if (filters.genre && work.genre.toLowerCase().includes(q)) return true;
  return false;
}

function render(works, query, filters) {
  const container = document.getElementById('results');
  const filtered = works.filter(w => matches(w, query, filters));

  if (filtered.length === 0) {
    container.innerHTML = '<div class="empty">該当する作品が見つかりませんでした</div>';
    return;
  }

  container.innerHTML = filtered.map(work => `
    <article class="card">
      <h2><a href="${work.kakuyomu_url}" target="_blank" rel="noopener">${work.title}</a></h2>
      <div class="meta">${work.id} ・ ${work.genre} ・ ${work.status || ''}</div>
      ${work.catchphrase ? `<p class="catch">${work.catchphrase}</p>` : ''}
      <div class="tags">${work.tags.map(t => `<span class="tag">${t}</span>`).join('')}</div>
      <div class="intro" id="intro-${work.id}">${work.introduction}</div>
      <button class="expand" onclick="this.previousElementSibling.classList.toggle('expanded'); this.textContent = this.previousElementSibling.classList.contains('expanded') ? '閉じる' : 'もっと見る';">もっと見る</button>
    </article>
  `).join('');
}

async function init() {
  const searchInput = document.getElementById('search');
  const filterInputs = document.querySelectorAll('.filters input');
  let works = [];

  try {
    works = await fetchWorks();
  } catch (e) {
    document.getElementById('results').innerHTML = '<div class="empty">データの取得に失敗しました</div>';
    return;
  }

  const update = () => {
    const filters = {
      title: document.querySelector('input[value="title"]').checked,
      tags: document.querySelector('input[value="tags"]').checked,
      intro: document.querySelector('input[value="intro"]').checked,
      genre: document.querySelector('input[value="genre"]').checked,
    };
    render(works, searchInput.value.trim(), filters);
  };

  searchInput.addEventListener('input', update);
  filterInputs.forEach(i => i.addEventListener('change', update));
  update();
}

init();

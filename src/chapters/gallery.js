/* ========================================================
   chapters/gallery.js — 章节 2：时光（照片墙占位）
   用户可在 config.assets.photos 中追加照片条目，
   没有照片时显示带日期/标题的彩色占位卡片。
   ========================================================= */
(function () {
  const LS = window.LoveStory;
  const { emit, addListener } = LS.utils;

  // 默认占位（渐变配色）
  const DEFAULT_PLACEHOLDERS = [
    { date: '第 1 天',   caption: '那一天',   c1: '#ffc8d0', c2: '#ffddaa' },
    { date: '第 50 天',  caption: '初次同行',  c1: '#d4b8ff', c2: '#ffc8e0' },
    { date: '第 200 天', caption: '第一次旅行', c1: '#aee0ff', c2: '#d4b8ff' },
    { date: '第 365 天', caption: '一周年',     c1: '#ffe3a3', c2: '#ffa8b5' },
    { date: '第 2 年',   caption: '共同的家',   c1: '#b8f0d4', c2: '#fff4b8' },
    { date: '第 3 年',   caption: '走过山海',   c1: '#ffd8a8', c2: '#ff9ab5' },
    { date: '第 4 年',   caption: '未完待续',   c1: '#c6b8ff', c2: '#ffc8e0' },
    { date: '第 5 年',   caption: '此刻与你',   c1: '#ffb8c8', c2: '#ffddaa' },
  ];

  LS.chapters.gallery = {
    mount(root) {
      const items = (LS.config.assets.photos && LS.config.assets.photos.length)
        ? LS.config.assets.photos
        : DEFAULT_PLACEHOLDERS;

      const cards = items.map((it, i) => {
        const hasImg = !!it.src;
        const inner = hasImg
          ? `<img src="${it.src}" alt="${it.caption || ''}" loading="lazy"/>`
          : `<div class="photo-placeholder" style="--c1:${it.c1 || '#ffc8d0'};--c2:${it.c2 || '#ffddaa'}">${(i+1).toString().padStart(2,'0')}</div>`;
        return `
          <figure class="photo-card" data-idx="${i}" style="animation-delay: ${0.15 + i * 0.08}s">
            ${inner}
            <figcaption class="photo-meta">
              <div class="photo-date">${it.date || ''}</div>
              <div class="photo-caption">${it.caption || ''}</div>
            </figcaption>
          </figure>`;
      }).join('');

      root.innerHTML = `
        <section class="scene scene-gallery">
          <header class="gallery-header">
            <div class="gallery-kicker">OUR · TIMELINE</div>
            <h1 class="gallery-title">一起走过的日子</h1>
            <p class="gallery-sub">点开每一张照片，回忆那些小瞬间</p>
          </header>

          <div class="gallery-grid js-grid">${cards}</div>

          <footer class="gallery-footer">
            <div class="gallery-progress js-progress">已回忆 0 / ${items.length}</div>
            <button class="gallery-next js-next">继续旅程 →</button>
          </footer>
        </section>
      `;

      const state = { cleanups: [], viewed: new Set(), total: items.length };
      const grid     = root.querySelector('.js-grid');
      const progress = root.querySelector('.js-progress');
      const nextBtn  = root.querySelector('.js-next');

      const checkReady = () => {
        progress.textContent = `已回忆 ${state.viewed.size} / ${state.total}`;
        // 至少点开过 3 张（或全部，如果数量更少）即可解锁下一章
        const needed = Math.min(3, state.total);
        if (state.viewed.size >= needed) nextBtn.classList.add('ready');
      };

      // 点击照片卡
      addListener(state, grid, 'click', (e) => {
        const card = e.target.closest('.photo-card');
        if (!card) return;
        card.classList.add('viewed');
        state.viewed.add(card.dataset.idx);
        checkReady();
      });

      // 继续按钮
      addListener(state, nextBtn, 'click', () => {
        if (!nextBtn.classList.contains('ready')) return;
        emit('chapter:complete', { id: 'gallery' });
      });

      return state;
    },

    unmount(state) {
      state.cleanups.forEach((fn) => fn());
    },
  };
})();

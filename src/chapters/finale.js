/* ========================================================
   chapters/finale.js — 章节 4：未来（结尾）
   ========================================================= */
(function () {
  const LS = window.LoveStory;
  const { addListener } = LS.utils;

  LS.chapters.finale = {
    mount(root) {
      const words = ['开', '始', '我', '们', '的'];
      const title = words.map((w, i) =>
        `<span class="w" style="animation-delay:${0.35 + i * 0.1}s">${w}</span>`
      ).join('') + `<span class="w wide" style="animation-delay:0.95s">旅程</span>`;

      const days = LS.config.daysSince();

      root.innerHTML = `
        <section class="scene scene-finale">
          <div class="finale-content">
            <div class="finale-kicker">OUR · JOURNEY · CONTINUES</div>
            <h1 class="finale-title">${title}</h1>
            <p class="finale-subtitle">
              已经一起走过 <strong>${days}</strong> 天。<br/>
              未知的远方，正等着我们一起去发现。
            </p>
            <button class="btn finale-btn js-again">
              <span>重新回顾</span>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 0 1 13.5-5.8L21 3v7h-7l2.9-2.9A6 6 0 1 0 18 12h2a8 8 0 1 1-16 0z" fill="currentColor"/></svg>
            </button>
          </div>
        </section>
      `;

      const state = { cleanups: [] };
      const again = root.querySelector('.js-again');
      addListener(state, again, 'click', () => LS.progression.reset());
      return state;
    },

    unmount(state) {
      state.cleanups.forEach((fn) => fn());
    },
  };
})();

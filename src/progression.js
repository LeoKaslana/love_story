/* ========================================================
   progression.js — 章节进度 / 解锁 / 切换
   ========================================================= */
(function () {
  const LS = window.LoveStory;
  const STORAGE_KEY = 'love-story-progress-v1';

  const state = {
    currentIdx:  0,
    unlockedIdx: 0,
    root: null,
    mounted: null,       // 当前章节 mount() 返回的 state
    currentChapter: null,
  };

  function loadProgress() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      state.unlockedIdx = Math.min(
        Math.max(0, data.unlockedIdx | 0),
        LS.config.chapters.length - 1
      );
    } catch (e) { /* ignore */ }
  }

  function saveProgress() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      unlockedIdx: state.unlockedIdx,
    }));
  }

  function getChapterByIdx(idx) {
    const cfg = LS.config.chapters[idx];
    if (!cfg) return null;
    return { cfg, module: LS.chapters[cfg.id] };
  }

  // 播放过渡遮罩
  function withTransition(fn) {
    const t = document.getElementById('transition');
    if (!t) return;
    t.classList.add('show');
    setTimeout(() => {
      try {
        fn();
      } finally {
        requestAnimationFrame(() => {
          t.classList.remove('show');
        });
      }
    }, 420);
  }

  function unmountCurrent() {
    if (state.mounted && state.currentChapter?.unmount) {
      try { state.currentChapter.unmount(state.mounted, state.root); } catch (e) { console.error(e); }
    }
    state.root.innerHTML = '';
    state.mounted = null;
    state.currentChapter = null;
  }

  function mountChapter(idx) {
    const { cfg, module } = getChapterByIdx(idx) || {};
    if (!module) {
      console.error('Chapter module missing:', cfg?.id);
      return;
    }
    state.root.dataset.chapter = cfg.id;
    state.currentChapter = module;
    state.currentIdx = idx;
    state.mounted = module.mount(state.root, { cfg, progression: LS.progression });
    LS.hud?.update();
  }

  function goTo(idx) {
    if (idx < 0 || idx >= LS.config.chapters.length) return;
    if (idx > state.unlockedIdx) return; // 未解锁
    if (idx === state.currentIdx && state.mounted) return;
    withTransition(() => {
      unmountCurrent();
      mountChapter(idx);
    });
  }

  // 章节主动上报"完成"（通常由互动 / 小游戏胜利触发）
  function complete() {
    const nextIdx = state.currentIdx + 1;
    if (nextIdx < LS.config.chapters.length) {
      state.unlockedIdx = Math.max(state.unlockedIdx, nextIdx);
      saveProgress();
      LS.hud?.update();
      // 给当前章节一点收尾时间，再切到下一章
      setTimeout(() => goTo(nextIdx), 900);
    } else {
      // 已是最后一章
      state.unlockedIdx = LS.config.chapters.length - 1;
      saveProgress();
      LS.hud?.update();
    }
  }

  function reset() {
    state.unlockedIdx = 0;
    saveProgress();
    withTransition(() => {
      unmountCurrent();
      mountChapter(0);
    });
  }

  LS.progression = {
    init(rootEl) {
      state.root = rootEl;
      loadProgress();
    },
    get currentIdx()  { return state.currentIdx; },
    get unlockedIdx() { return state.unlockedIdx; },
    get chapters()    { return LS.config.chapters; },
    goTo, next: () => goTo(state.currentIdx + 1),
    complete, reset,
  };

  // 监听自定义事件：章节完成
  window.addEventListener('chapter:complete', () => LS.progression.complete());
})();

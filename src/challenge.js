/* ========================================================
   challenge.js —— 挑战模式数据与工具
   · isUnlocked(chapId)：该关卡的挑战模式是否已解锁（默认模式完成后解锁）
   · markDone(chapId)：标记默认（记录）模式完成
   · getBest(chapId, mode) / setBest(chapId, mode, value)：本地最高分
   ========================================================= */
(function () {
  const LS = window.LoveStory;
  const KEY = 'love-story-challenge-v1';

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY) || '{}'); }
    catch (e) { return {}; }
  }
  function save(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
  }

  LS.challenge = {
    isUnlocked(chapId) {
      return !!load()[chapId + '_done'];
    },
    markDone(chapId) {
      const d = load();
      if (!d[chapId + '_done']) {
        d[chapId + '_done'] = 1;
        save(d);
      }
    },
    getBest(chapId, mode) {
      const v = load()[chapId + '_best_' + (mode || 'challenge')];
      return v == null ? null : Number(v);
    },
    setBest(chapId, mode, value) {
      const d = load();
      const k = chapId + '_best_' + (mode || 'challenge');
      const cur = d[k] == null ? -Infinity : Number(d[k]);
      if (Number(value) > cur) {
        d[k] = Number(value);
        save(d);
        return true;
      }
      return false;
    },
    resetAll() { save({}); },
  };
})();

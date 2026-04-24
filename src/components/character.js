/* ========================================================
   components/character.js — 角色渲染（SVG 占位 / PNG 切换）

   将来把 config.assets.characters.kid.type 改成 'image' 并填 src，
   界面会自动切换显示 <img>，不用改 chapter 代码。
   ========================================================= */
(function () {
  const LS = window.LoveStory;

  // --- SVG 占位（当前章节 1 里的小孩） ---
  function svgKid() {
    return `
      <svg viewBox="-110 -110 220 220" class="ch-kid-svg" aria-hidden="true">
        <defs>
          <linearGradient id="cShirt" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#ffcf5c"/>
            <stop offset="100%" stop-color="#ff8a3d"/>
          </linearGradient>
        </defs>
        <g class="kid" transform="translate(0,-6)">
          <path class="scarf" d="M -6,6 Q -22,6 -36,14 Q -28,18 -18,18 Q -10,20 -6,12 Z" fill="#ff4d6d"/>
          <ellipse class="body-shape" cx="0" cy="2" rx="10" ry="11" fill="url(#cShirt)" stroke="#b85a1a" stroke-width="0.4"/>
          <rect x="-6" y="11" width="4.5" height="7" rx="2" fill="#3a6fb8"/>
          <rect x="1.5" y="11" width="4.5" height="7" rx="2" fill="#3a6fb8"/>
          <circle class="head" cx="0" cy="-12" r="9" fill="#ffd7a8" stroke="#d29f6b" stroke-width="0.4"/>
          <path d="M-9,-14 Q-6,-23 0,-22 Q7,-23 9,-14 L9,-10 Q5,-13 0,-13 Q-5,-13 -9,-10 Z" fill="#3b2a1e"/>
          <circle cx="-3" cy="-11" r="1.1" fill="#2a2320"/>
          <circle cx="3" cy="-11" r="1.1" fill="#2a2320"/>
          <circle cx="-5.2" cy="-8" r="1.4" fill="#ff9eb4" opacity="0.7"/>
          <circle cx="5.2" cy="-8" r="1.4" fill="#ff9eb4" opacity="0.7"/>
          <path d="M-2.5,-7 Q0,-4.5 2.5,-7" stroke="#2a2320" stroke-width="1.1" fill="none" stroke-linecap="round"/>
          <g class="arm arm-left">
            <rect x="-2" y="-1" width="5" height="14" rx="2.4" fill="url(#cShirt)"/>
            <circle cx="0.5" cy="13" r="2.8" fill="#ffd7a8" stroke="#d29f6b" stroke-width="0.3"/>
          </g>
          <g class="arm arm-right">
            <rect x="-3" y="-1" width="5" height="14" rx="2.4" fill="url(#cShirt)"/>
            <circle cx="-0.5" cy="13" r="2.8" fill="#ffd7a8" stroke="#d29f6b" stroke-width="0.3"/>
          </g>
        </g>
      </svg>`;
  }

  // --- 对 <img> 的兼容占位：未来用 PNG 替换 ---
  function imageCharacter(src, alt = '') {
    return `<img class="ch-img" src="${src}" alt="${alt}" draggable="false"/>`;
  }

  /**
   * 通用入口：依据 config 渲染一个角色
   * @param {string} id - 角色 id，对应 config.assets.characters[id]
   * @returns {string} HTML 片段
   */
  function render(id) {
    const cfg = LS.config.assets.characters[id];
    if (!cfg) return '';
    if (cfg.type === 'image' && cfg.src) return imageCharacter(cfg.src, id);
    // 默认 svg 占位；目前只有 kid 一种；可扩展更多
    if (id === 'kid' || id === 'partner') return svgKid();
    return '';
  }

  LS.components.character = { render, svgKid, imageCharacter };
})();

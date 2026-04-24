/* ========================================================
   main.js — 启动入口：构建 HUD、初始化进度、挂载第一章
   ========================================================= */
(function () {
  const LS = window.LoveStory;
  const { $ } = LS.utils;

  function buildHUD() {
    const dots = $('#hudDots');
    const days = $('#hudDays');

    days.textContent = `相识第 ${LS.config.daysSince()} 天`;

    LS.config.chapters.forEach((ch, idx) => {
      const btn = document.createElement('button');
      btn.className = 'hud-dot';
      btn.dataset.idx = idx;
      btn.innerHTML = `<span class="dot-core"></span><span class="dot-label">${ch.title}</span>`;
      btn.title = `${ch.title} · ${ch.subtitle}`;
      btn.addEventListener('click', () => {
        if (idx <= LS.progression.unlockedIdx) LS.progression.goTo(idx);
      });
      dots.appendChild(btn);
    });

    $('#hudReset').addEventListener('click', () => {
      if (confirm('重新开始整个故事？（当前进度会被清除）')) {
        LS.progression.reset();
      }
    });
  }

  function updateHUD() {
    const dots = document.querySelectorAll('.hud-dot');
    dots.forEach((d, idx) => {
      d.classList.toggle('active',   idx === LS.progression.currentIdx);
      d.classList.toggle('unlocked', idx <= LS.progression.unlockedIdx);
    });
  }

  LS.hud = { update: updateHUD };

  window.addEventListener('DOMContentLoaded', () => {
    const app = $('#app');
    buildHUD();
    LS.progression.init(app);
    // 默认从最远进度开始（方便测试），想每次从第一章开始可改成 goTo(0)
    LS.progression.goTo(LS.progression.unlockedIdx);
  });
})();

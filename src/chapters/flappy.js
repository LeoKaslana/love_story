/* ========================================================
   chapters/flappy.js — 章节 4：同行《让一颗心不再孤单》
   - 类 Flappy Bird 玩法（逻辑在 games/flappyHeart.js）
   - 空中漂浮 10 个负面词语，每捡一颗心，一个词烟消云散 → 变成对应的正面词
   - 沿用粉色闪屏 + 心电图
   ========================================================= */
(function () {
  const LS = window.LoveStory;
  const { emit, addListener, rand } = LS.utils;

  // 与上一关相同的心电图路径
  const ECG_PATH = 'M 0 50 L 80 50 L 90 43 L 100 50 L 115 50 L 125 58 L 135 15 L 145 65 L 150 50 L 165 50 L 180 45 L 195 50 L 300 50 L 380 50 L 390 43 L 400 50 L 415 50 L 425 58 L 435 15 L 445 65 L 450 50 L 465 50 L 480 45 L 495 50 L 600 50 L 680 50 L 690 43 L 700 50 L 715 50 L 725 58 L 735 15 L 745 65 L 750 50 L 765 50 L 780 45 L 795 50 L 900 50 L 980 50 L 990 43 L 1000 50 L 1015 50 L 1025 58 L 1035 15 L 1045 65 L 1050 50 L 1065 50 L 1080 45 L 1095 50 L 1200 50';

  // 10 对词语（负面 → 正面）
  const WORD_PAIRS = [
    { bad: '烦恼', good: '快乐' },
    { bad: '孤独', good: '陪伴' },
    { bad: '疲惫', good: '活力' },
    { bad: '距离', good: '亲近' },
    { bad: '焦虑', good: '安心' },
    { bad: '争吵', good: '和好' },
    { bad: '冷漠', good: '温暖' },
    { bad: '误解', good: '理解' },
    { bad: '沉默', good: '倾诉' },
    { bad: '犹豫', good: '笃定' },
  ];

  LS.chapters.flappy = {
    mount(root) {
      root.innerHTML = `
        <section class="scene scene-flappy js-scene">
          <!-- 心电图背景层 -->
          <svg class="ecg-wrap" viewBox="0 0 1200 100" preserveAspectRatio="none" aria-hidden="true">
            <path class="ecg-baseline" d="${ECG_PATH}"/>
            <path class="ecg-line js-ecg" d="${ECG_PATH}"/>
          </svg>

          <!-- 漂浮词语场（在 canvas 下方，不阻挡道具视野） -->
          <div class="word-field js-wordField" aria-hidden="true"></div>

          <!-- 顶部进度 -->
          <div class="game-topbar">
            <div class="slot"><span class="lbl">已修补</span><span class="val js-score">0</span><span class="lbl">/ <span class="js-goal">10</span></span></div>
          </div>

          <!-- 游戏舞台 -->
          <div class="game-stage js-stage"></div>

          <!-- 粉色闪屏 -->
          <div class="catch-flash js-flash"></div>

          <!-- 心跳震波（中心扩散的一圈粉色光环） -->
          <div class="heart-shock js-shock" aria-hidden="true"></div>

          <div class="game-hint">点击 / 空格 / ↑ 让心扑动</div>

          <!-- 开始遮罩 -->
          <div class="game-overlay show js-startOverlay">
            <div class="game-card">
              <h2>让一颗心不再孤单</h2>
              <p>恋爱里，总会有大大小小的摩擦。<br/>轻点屏幕让心扑动前行，别撞上那些墙壁。<br/>每穿过一道墙，破碎的心就会多补回一块。</p>
              <button class="btn js-startBtn">
                <span>开 始</span>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>
              </button>
            </div>
          </div>

          <!-- 失败遮罩 -->
          <div class="game-overlay js-loseOverlay">
            <div class="game-card">
              <h2>再试一次</h2>
              <p>每段关系都会有磕绊。<br/>愿意重新出发，本身就是最温柔的勇气。</p>
              <div style="display:flex; gap:12px; justify-content:center;">
                <button class="btn js-retryBtn">重新开始</button>
              </div>
            </div>
          </div>

          <!-- 胜利遮罩 -->
          <div class="game-overlay js-winOverlay">
            <div class="game-card">
              <h2>✨ 完整如初 ✨</h2>
              <p>10 道墙，10 颗心。<br/>所有的烦恼都化成了温柔的陪伴。</p>
              <div style="display:flex; gap:12px; justify-content:center;">
                <button class="btn js-retry2Btn">再玩一次</button>
                <button class="btn js-nextBtn">继续旅程</button>
              </div>
            </div>
          </div>
        </section>
      `;

      const state = { cleanups: [], game: null };

      const stage       = root.querySelector('.js-stage');
      const scoreEl     = root.querySelector('.js-score');
      const goalEl      = root.querySelector('.js-goal');
      const flashEl     = root.querySelector('.js-flash');
      const shockEl     = root.querySelector('.js-shock');
      const sceneEl     = root.querySelector('.js-scene');
      const ecgWrap     = root.querySelector('.ecg-wrap');
      const wordField   = root.querySelector('.js-wordField');
      const startOver   = root.querySelector('.js-startOverlay');
      const loseOver    = root.querySelector('.js-loseOverlay');
      const winOver     = root.querySelector('.js-winOverlay');
      const startBtn    = root.querySelector('.js-startBtn');
      const retryBtn    = root.querySelector('.js-retryBtn');
      const retry2Btn   = root.querySelector('.js-retry2Btn');
      const nextBtn     = root.querySelector('.js-nextBtn');

      /** 触发一次心电图"跳动"：整条线胀起 → 回缩 → 再胀一下 → 归于平静 */
      function pulseEcg() {
        ecgWrap.classList.remove('pulse');
        void ecgWrap.offsetWidth;
        ecgWrap.classList.add('pulse');
      }
      function flashScreen() {
        flashEl.classList.remove('flash');
        void flashEl.offsetWidth;
        flashEl.classList.add('flash');
      }
      /** 屏幕中心扩散的心跳震波 */
      function shockWave() {
        shockEl.classList.remove('shock');
        void shockEl.offsetWidth;
        shockEl.classList.add('shock');
      }
      /** 整个背景墙的心跳辉光 */
      function sceneBeat() {
        sceneEl.classList.remove('heartbeat');
        void sceneEl.offsetWidth;
        sceneEl.classList.add('heartbeat');
      }

      // === 词语场 ===
      function layoutWords() {
        wordField.innerHTML = '';
        // 打乱显示顺序，避免每次都一样
        const pairs = WORD_PAIRS.map((p, i) => ({ ...p, i }));
        // 用一个简单的网格分布，避免重叠
        const cols = 4, rows = 3;
        const cells = [];
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells.push({ r, c });
        // 洗牌
        for (let i = cells.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [cells[i], cells[j]] = [cells[j], cells[i]];
        }

        pairs.forEach((p, idx) => {
          const cell = cells[idx % cells.length];
          const left = ((cell.c + 0.5) / cols) * 100 + rand(-6, 6);
          const top  = ((cell.r + 0.5) / rows) * 80 + 10 + rand(-5, 5);

          const el = document.createElement('div');
          el.className = 'floater is-bad';
          el.textContent = p.bad;
          el.dataset.pair = p.i;
          el.dataset.state = 'bad';
          el.style.left = left + '%';
          el.style.top  = top  + '%';
          el.style.fontSize = rand(20, 32).toFixed(0) + 'px';
          el.style.animationDuration = rand(8, 13).toFixed(1) + 's';
          el.style.animationDelay    = rand(-6, 0).toFixed(1) + 's';
          wordField.appendChild(el);
        });
      }

      /** 随机挑一个还没变换的词 → 烟消云散 → 换成正面词 → 重新浮现 */
      function transformOneWord() {
        const bads = wordField.querySelectorAll('[data-state="bad"]');
        if (!bads.length) return;
        const pick = bads[Math.floor(Math.random() * bads.length)];
        const idx = parseInt(pick.dataset.pair, 10);
        const good = WORD_PAIRS[idx].good;

        pick.dataset.state = 'changing';
        pick.classList.remove('is-bad');
        pick.classList.add('dissolve');

        setTimeout(() => {
          pick.textContent = good;
          pick.classList.remove('dissolve');
          pick.classList.add('is-good', 'appear');
          pick.dataset.state = 'good';
          setTimeout(() => pick.classList.remove('appear'), 900);
        }, 620);
      }

      // === 游戏控制 ===
      function handleCatch(n) {
        sceneBeat();
        shockWave();
        flashScreen();
        pulseEcg();
        transformOneWord();
        scoreEl.textContent = n;
      }

      function hideAllOverlays() {
        startOver.classList.remove('show');
        loseOver.classList.remove('show');
        winOver.classList.remove('show');
      }

      const startGame = () => {
        hideAllOverlays();
        scoreEl.textContent = '0';
        if (state.game) state.game.stop();

        layoutWords();

        state.game = LS.games.flappyHeart.start(stage, {
          onScoreChange: (s) => { scoreEl.textContent = s; },
          onCatch:       (n) => { handleCatch(n); },
          onWin:         () => { setTimeout(() => winOver.classList.add('show'), 300); },
          onLose:        () => { setTimeout(() => loseOver.classList.add('show'), 600); },
        });
        goalEl.textContent = state.game.GOAL_SCORE;
      };

      addListener(state, startBtn,  'click', startGame);
      addListener(state, retryBtn,  'click', startGame);
      addListener(state, retry2Btn, 'click', startGame);
      addListener(state, nextBtn,   'click', () => emit('chapter:complete', { id: 'flappy' }));

      // 初始摆好词语（开始前就让玩家看见）
      layoutWords();

      return state;
    },

    unmount(state) {
      if (state.game) state.game.stop();
      state.cleanups.forEach((fn) => fn());
    },
  };
})();

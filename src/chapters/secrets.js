/* ========================================================
   chapters/secrets.js — 章节 5：可以说的秘密
   两档难度：
     - easy（默认）: 12 张 / 6 对，通关后解锁"挑战完整版"
     - hard:        30 张 / 15 对
   宿主负责：UI / 大粉红爱心 / 右栏秘密槽 / 步数 / 动态遮罩
   ========================================================= */
(function () {
  const LS = window.LoveStory;
  const { emit, addListener } = LS.utils;

  /* 15 个优点词 —— 每个都有自己的颜色 */
  const TRAITS = [
    { word: '可爱', color: '#ff7bb0' },
    { word: '温柔', color: '#ff9cc9' },
    { word: '上进', color: '#ff8a3d' },
    { word: '漂亮', color: '#ff5e7e' },
    { word: '聪明', color: '#5cb8ff' },
    { word: '勇敢', color: '#ff4d7a' },
    { word: '善良', color: '#ffc56b' },
    { word: '体贴', color: '#c98aff' },
    { word: '幽默', color: '#ffd35a' },
    { word: '真诚', color: '#7bc8ff' },
    { word: '独立', color: '#6adfae' },
    { word: '乐观', color: '#ffdb5e' },
    { word: '坚强', color: '#ff6b8e' },
    { word: '细心', color: '#a795ff' },
    { word: '浪漫', color: '#ff85c4' },
  ];

  const HEART_PATH = 'M50,86 C20,64 0,44 0,24 C0,10 11,0 25,0 C34,0 43,5 50,15 C57,5 66,0 75,0 C89,0 100,10 100,24 C100,44 80,64 50,86 Z';

  LS.chapters.secrets = {
    mount(root) {
      root.innerHTML = `
        <section class="scene scene-secrets js-scene">
          <!-- 大模糊粉红爱心背景 -->
          <div class="big-heart js-bigHeart" aria-hidden="true">
            <svg viewBox="0 0 100 90" preserveAspectRatio="xMidYMid meet">
              <defs>
                <radialGradient id="heartGradSecrets" cx="45%" cy="38%" r="65%">
                  <stop offset="0%"   stop-color="#ffb0d0"/>
                  <stop offset="55%"  stop-color="#ff5a8a"/>
                  <stop offset="100%" stop-color="#b83070"/>
                </radialGradient>
              </defs>
              <path d="${HEART_PATH}" fill="url(#heartGradSecrets)"/>
            </svg>
          </div>

          <!-- 卡牌散落区 -->
          <div class="card-area js-cardArea"></div>

          <!-- 右侧玻璃面板：你的 "秘密" 优点（不拦截点击） -->
          <aside class="secret-list">
            <h3>你的<span>&nbsp;"秘密"&nbsp;</span>优点</h3>
            <div class="slot-list js-slotList"></div>
          </aside>

          <!-- 底部浮动：剩余步数 -->
          <div class="secrets-bottom">
            <div class="moves-pill js-movesPill">
              <span class="lbl">剩余步数</span>
              <span class="val js-moves">--</span>
            </div>
          </div>

          <!-- 粒子特效 canvas -->
          <canvas class="secrets-fx-canvas js-fx"></canvas>

          <!-- 开始遮罩 -->
          <div class="game-overlay show js-startOverlay">
            <div class="game-card">
              <h2>可以说的秘密</h2>
              <p>你有太多好看的地方，可我很少当面夸你。<br/>
                 这里有 <strong>6</strong> 个秘密 —— 每个都是你的优点。<br/>
                 把同样的两张配在一起，我就告诉你一个。</p>
              <button class="btn js-startBtn">
                <span>开 始</span>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>
              </button>
            </div>
          </div>

          <!-- 失败遮罩 -->
          <div class="game-overlay js-loseOverlay">
            <div class="game-card">
              <h2>再试一次吧</h2>
              <p>有些秘密，需要更耐心地去记。<br/>反正我有一辈子可以讲给你听。</p>
              <div class="js-loseActions" style="display:flex; gap:12px; justify-content:center;"></div>
            </div>
          </div>

          <!-- 胜利遮罩（按钮区由 JS 根据难度动态渲染） -->
          <div class="game-overlay js-winOverlay">
            <div class="game-card">
              <h2 class="js-winTitle">✨ 都告诉你啦 ✨</h2>
              <p class="js-winDesc">这几个秘密，其实每天都写在我眼里。</p>
              <div class="js-winActions" style="display:flex; gap:12px; justify-content:center;"></div>
            </div>
          </div>
        </section>
      `;

      const state = {
        cleanups: [],
        game: null,
        mode: 'easy',            // 'easy' | 'hard'
        activeTraits: [],        // 本局用到的词语（与 slot 顺序一一对应）
      };

      const scene      = root.querySelector('.js-scene');
      const bigHeart   = root.querySelector('.js-bigHeart');
      const slotList   = root.querySelector('.js-slotList');
      const cardArea   = root.querySelector('.js-cardArea');
      const movesEl    = root.querySelector('.js-moves');
      const movesPill  = root.querySelector('.js-movesPill');
      const fxCanvas   = root.querySelector('.js-fx');
      const startOver  = root.querySelector('.js-startOverlay');
      const loseOver   = root.querySelector('.js-loseOverlay');
      const winOver    = root.querySelector('.js-winOverlay');
      const winTitle   = root.querySelector('.js-winTitle');
      const winDesc    = root.querySelector('.js-winDesc');
      const winActions = root.querySelector('.js-winActions');
      const loseActions= root.querySelector('.js-loseActions');
      const startBtn   = root.querySelector('.js-startBtn');

      /** 随机抽 N 个优点（不改原数组） */
      function pickTraits(n) {
        const arr = TRAITS.slice();
        for (let i = arr.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr.slice(0, Math.min(n, arr.length));
      }

      /** 根据本局词语渲染右栏空槽 */
      function renderSlots(traits) {
        slotList.innerHTML = '';
        traits.forEach((t) => {
          const el = document.createElement('div');
          el.className = 'slot';
          el.dataset.word = t.word;
          el.style.setProperty('--slot-color', t.color);
          el.innerHTML = `<span class="slot-word-text"></span>`;
          slotList.appendChild(el);
        });
      }

      /** 点亮一个槽 */
      function fillSlot(word) {
        const el = slotList.querySelector(`.slot[data-word="${word}"]`);
        if (!el || el.classList.contains('filled')) return;
        el.classList.add('filled');
        el.querySelector('.slot-word-text').textContent = word;
      }

      /** 粒子系统要的：右栏某槽在 fxCanvas 坐标系下的中心点 */
      function getSlotCenter(word) {
        const el = slotList.querySelector(`.slot[data-word="${word}"]`);
        const canvasR = fxCanvas.getBoundingClientRect();
        if (!el) return { x: canvasR.width - 140, y: canvasR.height / 2 };
        const r = el.getBoundingClientRect();
        return {
          x: r.left + r.width  / 2 - canvasR.left,
          y: r.top  + r.height / 2 - canvasR.top,
        };
      }

      /** 大爱心跳动一次 */
      function beatHeart() {
        bigHeart.classList.remove('beat');
        void bigHeart.offsetWidth;
        bigHeart.classList.add('beat');
      }

      /** 步数 UI */
      function setMoves(left) {
        movesEl.textContent = left;
        movesPill.classList.toggle('low', left > 0 && left <= 4);
      }

      /** 根据当前难度渲染胜利遮罩的文案和按钮 */
      function renderWinOverlay() {
        if (state.mode === 'easy') {
          winTitle.textContent = '✨ 这 6 个秘密告诉你啦 ✨';
          winDesc.innerHTML   = '不过，其实还有更多优点藏在心里。<br/>要不要挑战<strong>完整版（30 张牌）</strong>听完全部？';
          winActions.innerHTML = `
            <button class="btn js-nextBtn">继续旅程</button>
            <button class="btn primary js-upgradeBtn">挑战 30 张</button>
          `;
          winActions.querySelector('.js-upgradeBtn').addEventListener('click', () => startGame('hard'));
        } else {
          winTitle.textContent = '✨ 全部告诉你啦 ✨';
          winDesc.innerHTML    = '15 个秘密，都是我想对你说的话。<br/>谢谢你就是你。';
          winActions.innerHTML = `
            <button class="btn js-againBtn">再玩一次</button>
            <button class="btn primary js-nextBtn">继续旅程</button>
          `;
          winActions.querySelector('.js-againBtn').addEventListener('click', () => startGame('hard'));
        }
        winActions.querySelector('.js-nextBtn').addEventListener('click',
          () => emit('chapter:complete', { id: 'secrets' }));
      }

      /** 失败遮罩按钮 */
      function renderLoseOverlay() {
        loseActions.innerHTML = `<button class="btn js-retryBtn">重新开始</button>`;
        loseActions.querySelector('.js-retryBtn').addEventListener('click', () => startGame(state.mode));
      }

      /** 启动一局（mode: 'easy' | 'hard'） */
      function startGame(mode) {
        state.mode = mode || 'easy';
        const pairs = state.mode === 'hard' ? 15 : 6;

        startOver.classList.remove('show');
        loseOver.classList.remove('show');
        winOver.classList.remove('show');

        const chosen = pickTraits(pairs);
        state.activeTraits = chosen;
        renderSlots(chosen);

        if (state.game) state.game.stop();

        state.game = LS.games.secretMatch.start({
          cardArea,
          fxCanvas,
          traits: chosen,
          pairs,
          onMove:        (left) => setMoves(left),
          onMatch:       (word) => { beatHeart(); },
          onMatchArrive: (word) => { fillSlot(word); },
          getSlotCenter,
          onWin:  () => {
            renderWinOverlay();
            setTimeout(() => winOver.classList.add('show'), 300);
          },
          onLose: () => {
            renderLoseOverlay();
            setTimeout(() => loseOver.classList.add('show'), 300);
          },
        });
      }

      addListener(state, startBtn, 'click', () => startGame('easy'));

      return state;
    },

    unmount(state) {
      if (state.game) state.game.stop();
      state.cleanups.forEach((fn) => fn());
    },
  };
})();

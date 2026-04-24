/* ========================================================
   chapters/game.js — 章节 3：拾光（接爱心）
   宿主职责：UI、弹窗、心电图、闪屏；游戏逻辑在 games/catchHearts.js
   ========================================================= */
(function () {
  const LS = window.LoveStory;
  const { emit, addListener } = LS.utils;

  // 心电图路径（viewBox 0 0 1200 100，含 4 次心跳）
  const ECG_PATH = 'M 0 50 L 80 50 L 90 43 L 100 50 L 115 50 L 125 58 L 135 15 L 145 65 L 150 50 L 165 50 L 180 45 L 195 50 L 300 50 L 380 50 L 390 43 L 400 50 L 415 50 L 425 58 L 435 15 L 445 65 L 450 50 L 465 50 L 480 45 L 495 50 L 600 50 L 680 50 L 690 43 L 700 50 L 715 50 L 725 58 L 735 15 L 745 65 L 750 50 L 765 50 L 780 45 L 795 50 L 900 50 L 980 50 L 990 43 L 1000 50 L 1015 50 L 1025 58 L 1035 15 L 1045 65 L 1050 50 L 1065 50 L 1080 45 L 1095 50 L 1200 50';

  /** 读取第 n 颗心对应的文案 */
  function textFor(n) {
    const arr = LS.config.assets.gameHearts?.texts || [];
    return arr[n - 1] && arr[n - 1].trim() ? arr[n - 1] : `wenben_${n}`;
  }

  /** 读取第 n 颗心对应的图片 src（没开启则返回 null → 用色块占位） */
  function imageFor(n) {
    const cfg = LS.config.assets.gameHearts;
    if (!cfg?.useImage) return null;
    return cfg.imageSrc.replace('{n}', n);
  }

  LS.chapters.game = {
    mount(root) {
      root.innerHTML = `
        <section class="scene scene-game js-scene">
          <!-- 心电图层（在 canvas 之下的背景层） -->
          <svg class="ecg-wrap" viewBox="0 0 1200 100" preserveAspectRatio="none" aria-hidden="true">
            <path class="ecg-baseline" d="${ECG_PATH}"/>
            <path class="ecg-line js-ecg" d="${ECG_PATH}"/>
          </svg>

          <!-- 顶部信息栏（只剩进度） -->
          <div class="game-topbar">
            <div class="slot"><span class="lbl">已拾起</span><span class="val js-score">0</span><span class="lbl">/ <span class="js-goal">20</span></span></div>
          </div>

          <!-- 游戏舞台 -->
          <div class="game-stage js-stage"></div>

          <!-- 粉色闪屏 -->
          <div class="catch-flash js-flash"></div>

          <!-- 心跳震波（中心扩散的一圈粉色光环） -->
          <div class="heart-shock js-shock" aria-hidden="true"></div>

          <div class="game-hint">使用鼠标 / ← → / A D 移动篮子</div>

          <!-- 图文弹窗（浮在篮子右上方，不阻挡游玩） -->
          <div class="heart-popup js-popup" aria-hidden="true">
            <div class="heart-popup-card">
              <div class="popup-img-wrap">
                <img class="popup-img js-popupImg" alt="" />
                <div class="popup-img-placeholder js-popupPlaceholder">heart_1</div>
              </div>
              <div class="popup-text js-popupText">wenben_1</div>
            </div>
          </div>

          <!-- 开始遮罩 -->
          <div class="game-overlay show js-startOverlay">
            <div class="game-card">
              <h2>拾 · 光</h2>
              <p>每一颗心意都藏着一段回忆。<br/>按顺序接住 <strong>20</strong> 颗爱心，就能看到我们的故事。</p>
              <button class="btn js-startBtn">
                <span>开 始</span>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>
              </button>
            </div>
          </div>

          <!-- 结束遮罩 -->
          <div class="game-overlay js-endOverlay">
            <div class="game-card">
              <h2>✨ 全部拾起了 ✨</h2>
              <p>20 颗心意，都稳稳地收到了。<br/>准备好继续旅程了吗？</p>
              <div style="display:flex; gap:12px; justify-content:center;">
                <button class="btn js-retryBtn">再玩一次</button>
                <button class="btn js-nextBtn">继续旅程</button>
              </div>
            </div>
          </div>
        </section>
      `;

      const state = { cleanups: [], game: null, popupTimer: 0 };

      const stage       = root.querySelector('.js-stage');
      const scoreEl     = root.querySelector('.js-score');
      const goalEl      = root.querySelector('.js-goal');
      const flashEl     = root.querySelector('.js-flash');
      const shockEl     = root.querySelector('.js-shock');
      const sceneEl     = root.querySelector('.js-scene');
      const popup       = root.querySelector('.js-popup');
      const popupImg    = root.querySelector('.js-popupImg');
      const popupPh     = root.querySelector('.js-popupPlaceholder');
      const popupText   = root.querySelector('.js-popupText');
      const ecgWrap     = root.querySelector('.ecg-wrap');
      const startOver   = root.querySelector('.js-startOverlay');
      const endOver     = root.querySelector('.js-endOverlay');
      const startBtn    = root.querySelector('.js-startBtn');
      const retryBtn    = root.querySelector('.js-retryBtn');
      const nextBtn     = root.querySelector('.js-nextBtn');

      /** 触发一次心电图"跳动"：整条线胀起 → 回缩 → 再胀一下 → 归于平静 */
      function pulseEcg() {
        ecgWrap.classList.remove('pulse');
        void ecgWrap.offsetWidth;   // 强制重绘以重播动画
        ecgWrap.classList.add('pulse');
      }

      /** 触发粉色闪屏 */
      function flashScreen() {
        flashEl.classList.remove('flash');
        void flashEl.offsetWidth;
        flashEl.classList.add('flash');
      }

      /** 触发屏幕中心扩散的心跳震波 */
      function shockWave() {
        shockEl.classList.remove('shock');
        void shockEl.offsetWidth;
        shockEl.classList.add('shock');
      }

      /** 触发整个背景墙的心跳辉光 */
      function sceneBeat() {
        sceneEl.classList.remove('heartbeat');
        void sceneEl.offsetWidth;
        sceneEl.classList.add('heartbeat');
      }

      /** 把弹窗定位到篮子右上方；右边放不下就翻到左上方，上下都会被屏幕边界夹紧 */
      function positionPopup() {
        if (!state.game) return;
        const bp = state.game.getBasketPos();
        const stageW = stage.clientWidth;
        const stageH = stage.clientHeight;
        const W = 150;                        // 与 CSS 中 .heart-popup width 一致
        const H = popup.offsetHeight || 230;  // show 后读真实高度；首次有个估计值兜底
        const MARGIN = 16;
        const BASKET_HALF = 48;
        const GAP = 12;

        // 默认：篮子右上方
        let left = bp.x + BASKET_HALF * 0.6 + GAP;
        let top  = bp.y - BASKET_HALF * 0.4 - H - 10;

        // 右边放不下 → 翻到左上方
        if (left + W > stageW - MARGIN) {
          left = bp.x - BASKET_HALF * 0.6 - GAP - W;
        }
        // 左右夹紧
        left = Math.max(MARGIN, Math.min(stageW - W - MARGIN, left));
        // 上下夹紧
        top  = Math.max(MARGIN, Math.min(stageH - H - MARGIN, top));

        popup.style.left = left + 'px';
        popup.style.top  = top  + 'px';
      }

      /** 展示第 n 颗心对应的图文弹窗（不暂停游戏） */
      function showPopup(n) {
        const imgSrc = imageFor(n);

        // 占位色块的色相随 n 轮转
        popupPh.style.setProperty('--hue', (n * 18) % 360);
        popupPh.textContent = `heart_${n}`;

        if (imgSrc) {
          popupImg.src = imgSrc;
          popupImg.style.display = '';
          popupPh.style.display  = 'none';
          popupImg.onerror = () => {
            popupImg.style.display = 'none';
            popupPh.style.display  = 'flex';
          };
        } else {
          popupImg.removeAttribute('src');
          popupImg.style.display = 'none';
          popupPh.style.display  = 'flex';
        }

        popupText.textContent = textFor(n);

        // 先定位再展示（避免出现在旧位置闪一下）
        positionPopup();

        const alreadyShowing = popup.classList.contains('show');
        popup.classList.add('show');
        // 如果弹窗还在展示（连续接到），重播一次"bump"动画表示内容换了
        if (alreadyShowing) {
          popup.classList.remove('bump');
          void popup.offsetWidth;
          popup.classList.add('bump');
        }

        clearTimeout(state.popupTimer);
        const duration = LS.config.assets.gameHearts?.popupDuration || 1800;
        state.popupTimer = setTimeout(() => {
          popup.classList.remove('show', 'bump');
        }, duration);
      }

      /** 接到一颗心：背景墙心跳 + 震波 + 粉闪 + 心电图 + 浮动弹窗（游戏继续） */
      function handleCatch(n) {
        sceneBeat();
        shockWave();
        flashScreen();
        pulseEcg();
        showPopup(n);
      }

      /** 启动游戏 */
      const startGame = () => {
        startOver.classList.remove('show');
        endOver.classList.remove('show');
        scoreEl.textContent = '0';
        popup.classList.remove('show');

        if (state.game) state.game.stop();

        state.game = LS.games.catchHearts.start(stage, {
          onScoreChange: (s) => { scoreEl.textContent = s; },
          onCatch:       (n) => { handleCatch(n); },
          onWin:         () => {
            // 等最后一次弹窗完整淡出后再显示胜利
            const d = (LS.config.assets.gameHearts?.popupDuration || 1800) + 700;
            setTimeout(() => endOver.classList.add('show'), d);
          },
        });
        goalEl.textContent = state.game.GOAL_SCORE;
      };

      addListener(state, startBtn, 'click', startGame);
      addListener(state, retryBtn, 'click', startGame);
      addListener(state, nextBtn,  'click', () => emit('chapter:complete', { id: 'game' }));

      return state;
    },

    unmount(state) {
      clearTimeout(state.popupTimer);
      if (state.game) state.game.stop();
      state.cleanups.forEach((fn) => fn());
    },
  };
})();

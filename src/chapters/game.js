/* ========================================================
   chapters/game.js — 章节 3：拾光（接爱心）
   · record 记录模式：按顺序接 20 颗通关
   · challenge 挑战模式：5 生命，漏一个 -1，记分数
   ========================================================= */
(function () {
  const LS = window.LoveStory;
  const { emit, addListener } = LS.utils;
  const CHAP_ID = 'game';

  const ECG_PATH = 'M 0 50 L 80 50 L 90 43 L 100 50 L 115 50 L 125 58 L 135 15 L 145 65 L 150 50 L 165 50 L 180 45 L 195 50 L 300 50 L 380 50 L 390 43 L 400 50 L 415 50 L 425 58 L 435 15 L 445 65 L 450 50 L 465 50 L 480 45 L 495 50 L 600 50 L 680 50 L 690 43 L 700 50 L 715 50 L 725 58 L 735 15 L 745 65 L 750 50 L 765 50 L 780 45 L 795 50 L 900 50 L 980 50 L 990 43 L 1000 50 L 1015 50 L 1025 58 L 1035 15 L 1045 65 L 1050 50 L 1065 50 L 1080 45 L 1095 50 L 1200 50';

  function textFor(n) {
    const arr = LS.config.assets.gameHearts?.texts || [];
    return arr[n - 1] && arr[n - 1].trim() ? arr[n - 1] : `wenben_${n}`;
  }
  function imageFor(n) {
    const cfg = LS.config.assets.gameHearts;
    if (!cfg?.useImage) return null;
    return cfg.imageSrc.replace('{n}', n);
  }

  LS.chapters.game = {
    mount(root) {
      root.innerHTML = `
        <section class="scene scene-game js-scene">
          <svg class="ecg-wrap" viewBox="0 0 1200 100" preserveAspectRatio="none" aria-hidden="true">
            <path class="ecg-baseline" d="${ECG_PATH}"/>
            <path class="ecg-line js-ecg" d="${ECG_PATH}"/>
          </svg>

          <div class="game-topbar">
            <div class="slot"><span class="lbl">已拾起</span><span class="val js-score">0</span><span class="lbl js-goalWrap">/ <span class="js-goal">20</span></span></div>
            <div class="slot js-livesSlot" style="display:none;">
              <span class="lbl">生命</span>
              <span class="val js-livesEmoji">❤❤❤❤❤</span>
            </div>
          </div>

          <div class="game-stage js-stage"></div>

          <div class="catch-flash js-flash"></div>
          <div class="heart-shock js-shock" aria-hidden="true"></div>

          <div class="game-hint">使用鼠标 / ← → / A D 移动篮子</div>

          <div class="heart-popup js-popup" aria-hidden="true">
            <div class="heart-popup-card">
              <div class="popup-img-wrap">
                <img class="popup-img js-popupImg" alt="" />
                <div class="popup-img-placeholder js-popupPlaceholder">heart_1</div>
              </div>
              <div class="popup-text js-popupText">wenben_1</div>
            </div>
          </div>

          <div class="game-overlay show js-startOverlay">
            <div class="game-card">
              <h2>拾 · 光</h2>
              <p class="js-startDesc">每一颗心意都藏着一段回忆。<br/>按顺序接住 <strong>20</strong> 颗爱心，就能看到我们的故事。</p>
              <div class="js-startActions" style="display:flex; gap:12px; justify-content:center; flex-wrap:wrap;"></div>
            </div>
          </div>

          <div class="game-overlay js-endOverlay">
            <div class="game-card">
              <h2 class="js-endTitle">✨ 全部拾起了 ✨</h2>
              <p class="js-endDesc">20 颗心意，都稳稳地收到了。<br/>准备好继续旅程了吗？</p>
              <div class="js-endActions" style="display:flex; gap:12px; justify-content:center; flex-wrap:wrap;"></div>
            </div>
          </div>
        </section>
      `;

      const state = { cleanups: [], game: null, popupTimer: 0, mode: 'record' };

      const stage       = root.querySelector('.js-stage');
      const scoreEl     = root.querySelector('.js-score');
      const goalEl      = root.querySelector('.js-goal');
      const goalWrap    = root.querySelector('.js-goalWrap');
      const livesSlot   = root.querySelector('.js-livesSlot');
      const livesEmoji  = root.querySelector('.js-livesEmoji');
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
      const startActions= root.querySelector('.js-startActions');
      const endActions  = root.querySelector('.js-endActions');
      const endTitle    = root.querySelector('.js-endTitle');
      const endDesc     = root.querySelector('.js-endDesc');
      const startDesc   = root.querySelector('.js-startDesc');

      function pulseEcg() { ecgWrap.classList.remove('pulse'); void ecgWrap.offsetWidth; ecgWrap.classList.add('pulse'); }
      function flashScreen() { flashEl.classList.remove('flash'); void flashEl.offsetWidth; flashEl.classList.add('flash'); }
      function shockWave() { shockEl.classList.remove('shock'); void shockEl.offsetWidth; shockEl.classList.add('shock'); }
      function sceneBeat() { sceneEl.classList.remove('heartbeat'); void sceneEl.offsetWidth; sceneEl.classList.add('heartbeat'); }

      function positionPopup() {
        if (!state.game) return;
        const bp = state.game.getBasketPos();
        const stageW = stage.clientWidth;
        const stageH = stage.clientHeight;
        const W = 150;
        const H = popup.offsetHeight || 230;
        const MARGIN = 16;
        const BASKET_HALF = 48;
        const GAP = 12;
        let left = bp.x + BASKET_HALF * 0.6 + GAP;
        let top  = bp.y - BASKET_HALF * 0.4 - H - 10;
        if (left + W > stageW - MARGIN) left = bp.x - BASKET_HALF * 0.6 - GAP - W;
        left = Math.max(MARGIN, Math.min(stageW - W - MARGIN, left));
        top  = Math.max(MARGIN, Math.min(stageH - H - MARGIN, top));
        popup.style.left = left + 'px';
        popup.style.top  = top  + 'px';
      }

      function showPopup(n) {
        const imgSrc = imageFor(n);
        popupPh.style.setProperty('--hue', (n * 18) % 360);
        popupPh.textContent = `heart_${n}`;
        if (imgSrc) {
          popupImg.src = imgSrc;
          popupImg.style.display = '';
          popupPh.style.display  = 'none';
          popupImg.onerror = () => { popupImg.style.display = 'none'; popupPh.style.display = 'flex'; };
        } else {
          popupImg.removeAttribute('src');
          popupImg.style.display = 'none';
          popupPh.style.display  = 'flex';
        }
        popupText.textContent = textFor(n);
        positionPopup();
        const alreadyShowing = popup.classList.contains('show');
        popup.classList.add('show');
        if (alreadyShowing) { popup.classList.remove('bump'); void popup.offsetWidth; popup.classList.add('bump'); }
        clearTimeout(state.popupTimer);
        const duration = LS.config.assets.gameHearts?.popupDuration || 1800;
        state.popupTimer = setTimeout(() => popup.classList.remove('show', 'bump'), duration);
      }

      function handleCatch(n) {
        sceneBeat();
        shockWave();
        flashScreen();
        pulseEcg();
        if (state.mode === 'record') showPopup(n);
      }

      function renderLives(l) {
        livesEmoji.textContent = '❤'.repeat(Math.max(0, l)) + '♡'.repeat(Math.max(0, 5 - l));
      }

      function renderStartActions() {
        const hasRecord = LS.challenge.isUnlocked(CHAP_ID);
        const best = LS.challenge.getBest(CHAP_ID, 'challenge');
        startDesc.innerHTML = hasRecord
          ? `记录模式通关过啦！你随时可以再来一次，或者进入<strong>挑战模式</strong>试手。${best != null ? `<br/><span style="color:#ffd5e8">挑战模式最高分：${best}</span>` : ''}`
          : `每一颗心意都藏着一段回忆。<br/>按顺序接住 <strong>20</strong> 颗爱心，就能看到我们的故事。`;

        startActions.innerHTML = '';
        const btnRec = document.createElement('button');
        btnRec.className = 'btn';
        btnRec.innerHTML = `<span>${hasRecord ? '再玩记录模式' : '开 始'}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>`;
        btnRec.addEventListener('click', () => startGame('record'));
        startActions.appendChild(btnRec);
        if (hasRecord) {
          const btnCh = document.createElement('button');
          btnCh.className = 'btn primary';
          btnCh.innerHTML = `🏆 挑战模式`;
          btnCh.addEventListener('click', () => startGame('challenge'));
          startActions.appendChild(btnCh);
        }
      }

      function renderEndOverlay(reason, score) {
        endActions.innerHTML = '';
        if (reason === 'record-win') {
          endTitle.textContent = '✨ 全部拾起了 ✨';
          endDesc.innerHTML = '20 颗心意，都稳稳地收到了。<br/>试试看<strong>挑战模式</strong>？还是先继续旅程？';
          const btnCh = document.createElement('button');
          btnCh.className = 'btn primary';
          btnCh.innerHTML = '🏆 挑战模式';
          btnCh.addEventListener('click', () => startGame('challenge'));
          const btnNext = document.createElement('button');
          btnNext.className = 'btn';
          btnNext.textContent = '继续旅程';
          btnNext.addEventListener('click', () => emit('chapter:complete', { id: CHAP_ID }));
          endActions.appendChild(btnCh);
          endActions.appendChild(btnNext);
        } else if (reason === 'challenge-end') {
          const isNewBest = LS.challenge.setBest(CHAP_ID, 'challenge', score);
          const best = LS.challenge.getBest(CHAP_ID, 'challenge');
          endTitle.textContent = isNewBest ? '🏆 新纪录！' : '挑战结束';
          endDesc.innerHTML = `本次接住 <strong>${score}</strong> 颗爱心。<br/>历史最佳：${best}`;
          const btnAgain = document.createElement('button');
          btnAgain.className = 'btn primary';
          btnAgain.textContent = '再 挑 战';
          btnAgain.addEventListener('click', () => startGame('challenge'));
          const btnBack = document.createElement('button');
          btnBack.className = 'btn';
          btnBack.textContent = '返 回';
          btnBack.addEventListener('click', () => { endOver.classList.remove('show'); renderStartActions(); startOver.classList.add('show'); });
          const btnNext = document.createElement('button');
          btnNext.className = 'btn';
          btnNext.textContent = '继续旅程';
          btnNext.addEventListener('click', () => emit('chapter:complete', { id: CHAP_ID }));
          endActions.appendChild(btnAgain);
          endActions.appendChild(btnBack);
          endActions.appendChild(btnNext);
        }
      }

      function startGame(mode) {
        state.mode = mode;
        startOver.classList.remove('show');
        endOver.classList.remove('show');
        scoreEl.textContent = '0';
        popup.classList.remove('show');

        if (mode === 'challenge') {
          goalWrap.style.display = 'none';
          livesSlot.style.display = '';
          renderLives(5);
        } else {
          goalWrap.style.display = '';
          livesSlot.style.display = 'none';
        }

        if (state.game) state.game.stop();

        state.game = LS.games.catchHearts.start(stage, {
          mode,
          onScoreChange: (s) => { scoreEl.textContent = s; },
          onCatch:       (n) => { handleCatch(n); },
          onLivesChange: (l) => { renderLives(l); },
          onWin: () => {
            LS.challenge.markDone(CHAP_ID);
            const d = (LS.config.assets.gameHearts?.popupDuration || 1800) + 700;
            setTimeout(() => { renderEndOverlay('record-win'); endOver.classList.add('show'); }, d);
          },
          onLose: (score) => {
            setTimeout(() => { renderEndOverlay('challenge-end', score); endOver.classList.add('show'); }, 600);
          },
        });
        if (mode === 'record') goalEl.textContent = state.game.GOAL_SCORE;
      }

      renderStartActions();

      return state;
    },

    unmount(state) {
      clearTimeout(state.popupTimer);
      if (state.game) state.game.stop();
      state.cleanups.forEach((fn) => fn());
    },
  };
})();

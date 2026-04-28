/* ========================================================
   chapters/flappy.js — 章节 4：同行《让一颗心不再孤单》
   · record 记录模式：飞过 10 个柱子通关
   · challenge 挑战模式：无限飞行，撞墙结束，记分
   ========================================================= */
(function () {
  const LS = window.LoveStory;
  const { emit, addListener, rand } = LS.utils;
  const CHAP_ID = 'flappy';

  const ECG_PATH = 'M 0 50 L 80 50 L 90 43 L 100 50 L 115 50 L 125 58 L 135 15 L 145 65 L 150 50 L 165 50 L 180 45 L 195 50 L 300 50 L 380 50 L 390 43 L 400 50 L 415 50 L 425 58 L 435 15 L 445 65 L 450 50 L 465 50 L 480 45 L 495 50 L 600 50 L 680 50 L 690 43 L 700 50 L 715 50 L 725 58 L 735 15 L 745 65 L 750 50 L 765 50 L 780 45 L 795 50 L 900 50 L 980 50 L 990 43 L 1000 50 L 1015 50 L 1025 58 L 1035 15 L 1045 65 L 1050 50 L 1065 50 L 1080 45 L 1095 50 L 1200 50';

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
          <svg class="ecg-wrap" viewBox="0 0 1200 100" preserveAspectRatio="none" aria-hidden="true">
            <path class="ecg-baseline" d="${ECG_PATH}"/>
            <path class="ecg-line js-ecg" d="${ECG_PATH}"/>
          </svg>

          <div class="word-field js-wordField" aria-hidden="true"></div>

          <div class="game-topbar">
            <div class="slot"><span class="lbl js-scoreLbl">已修补</span><span class="val js-score">0</span><span class="lbl js-goalWrap">/ <span class="js-goal">10</span></span></div>
          </div>

          <div class="game-stage js-stage"></div>

          <div class="catch-flash js-flash"></div>
          <div class="heart-shock js-shock" aria-hidden="true"></div>

          <div class="game-hint">点击 / 空格 / ↑ 让心扑动</div>

          <div class="game-overlay show js-startOverlay">
            <div class="game-card">
              <h2 class="js-startTitle">让一颗心不再孤单</h2>
              <p class="js-startDesc"></p>
              <div class="js-startActions" style="display:flex; gap:12px; justify-content:center; flex-wrap:wrap;"></div>
            </div>
          </div>

          <div class="game-overlay js-loseOverlay">
            <div class="game-card">
              <h2 class="js-loseTitle">再试一次</h2>
              <p class="js-loseDesc"></p>
              <div class="js-loseActions" style="display:flex; gap:12px; justify-content:center; flex-wrap:wrap;"></div>
            </div>
          </div>

          <div class="game-overlay js-winOverlay">
            <div class="game-card">
              <h2>✨ 完整如初 ✨</h2>
              <p>10 道墙，10 颗心。<br/>所有的烦恼都化成了温柔的陪伴。</p>
              <div class="js-winActions" style="display:flex; gap:12px; justify-content:center; flex-wrap:wrap;"></div>
            </div>
          </div>
        </section>
      `;

      const state = { cleanups: [], game: null, mode: 'record' };

      const stage        = root.querySelector('.js-stage');
      const scoreEl      = root.querySelector('.js-score');
      const scoreLbl     = root.querySelector('.js-scoreLbl');
      const goalEl       = root.querySelector('.js-goal');
      const goalWrap     = root.querySelector('.js-goalWrap');
      const flashEl      = root.querySelector('.js-flash');
      const shockEl      = root.querySelector('.js-shock');
      const sceneEl      = root.querySelector('.js-scene');
      const ecgWrap      = root.querySelector('.ecg-wrap');
      const wordField    = root.querySelector('.js-wordField');
      const startOver    = root.querySelector('.js-startOverlay');
      const loseOver     = root.querySelector('.js-loseOverlay');
      const winOver      = root.querySelector('.js-winOverlay');
      const startDesc    = root.querySelector('.js-startDesc');
      const startActions = root.querySelector('.js-startActions');
      const loseTitle    = root.querySelector('.js-loseTitle');
      const loseDesc     = root.querySelector('.js-loseDesc');
      const loseActions  = root.querySelector('.js-loseActions');
      const winActions   = root.querySelector('.js-winActions');

      function pulseEcg() { ecgWrap.classList.remove('pulse'); void ecgWrap.offsetWidth; ecgWrap.classList.add('pulse'); }
      function flashScreen() { flashEl.classList.remove('flash'); void flashEl.offsetWidth; flashEl.classList.add('flash'); }
      function shockWave() { shockEl.classList.remove('shock'); void shockEl.offsetWidth; shockEl.classList.add('shock'); }
      function sceneBeat() { sceneEl.classList.remove('heartbeat'); void sceneEl.offsetWidth; sceneEl.classList.add('heartbeat'); }

      function layoutWords() {
        wordField.innerHTML = '';
        const pairs = WORD_PAIRS.map((p, i) => ({ ...p, i }));
        const cols = 4, rows = 3;
        const cells = [];
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells.push({ r, c });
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

      function handleCatch(n) {
        sceneBeat();
        shockWave();
        flashScreen();
        pulseEcg();
        if (state.mode === 'record') transformOneWord();
        scoreEl.textContent = n;
      }

      function hideAllOverlays() {
        startOver.classList.remove('show');
        loseOver.classList.remove('show');
        winOver.classList.remove('show');
      }

      function renderStartOverlay() {
        const hasRecord = LS.challenge.isUnlocked(CHAP_ID);
        const best = LS.challenge.getBest(CHAP_ID, 'challenge');
        startDesc.innerHTML = hasRecord
          ? `记录模式通关啦！可以再玩一次，也可以去<strong>挑战模式</strong>飞得更远。${best != null ? `<br/><span style="color:#ffd5e8">挑战模式最高：${best} 根柱子</span>` : ''}`
          : `恋爱里，总会有大大小小的摩擦。<br/>轻点屏幕让心扑动前行，别撞上那些墙壁。<br/>每穿过一道墙，破碎的心就会多补回一块。`;

        startActions.innerHTML = '';
        const btnRec = document.createElement('button');
        btnRec.className = 'btn';
        btnRec.innerHTML = `<span>${hasRecord ? '再玩记录模式' : '开 始'}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>`;
        btnRec.addEventListener('click', () => startGame('record'));
        startActions.appendChild(btnRec);
        if (hasRecord) {
          const btnCh = document.createElement('button');
          btnCh.className = 'btn primary';
          btnCh.innerHTML = '🏆 挑战模式 · 无限飞行';
          btnCh.addEventListener('click', () => startGame('challenge'));
          startActions.appendChild(btnCh);
        }
      }

      function renderLoseOverlay(score) {
        if (state.mode === 'challenge') {
          const isNew = LS.challenge.setBest(CHAP_ID, 'challenge', score);
          const best = LS.challenge.getBest(CHAP_ID, 'challenge');
          loseTitle.textContent = isNew ? '🏆 新纪录！' : '挑战结束';
          loseDesc.innerHTML = `这次穿越了 <strong>${score}</strong> 根柱子。<br/>历史最佳：${best}`;
          loseActions.innerHTML = '';
          const again = document.createElement('button');
          again.className = 'btn primary'; again.textContent = '再 挑 战';
          again.addEventListener('click', () => startGame('challenge'));
          const back = document.createElement('button');
          back.className = 'btn'; back.textContent = '返 回';
          back.addEventListener('click', () => { loseOver.classList.remove('show'); renderStartOverlay(); startOver.classList.add('show'); });
          const next = document.createElement('button');
          next.className = 'btn'; next.textContent = '继续旅程';
          next.addEventListener('click', () => emit('chapter:complete', { id: CHAP_ID }));
          loseActions.appendChild(again);
          loseActions.appendChild(back);
          loseActions.appendChild(next);
        } else {
          loseTitle.textContent = '再试一次';
          loseDesc.innerHTML = `每段关系都会有磕绊。<br/>愿意重新出发，本身就是最温柔的勇气。`;
          loseActions.innerHTML = '';
          const retry = document.createElement('button');
          retry.className = 'btn'; retry.textContent = '重新开始';
          retry.addEventListener('click', () => startGame('record'));
          loseActions.appendChild(retry);
        }
      }

      function renderWinOverlay() {
        winActions.innerHTML = '';
        const btnCh = document.createElement('button');
        btnCh.className = 'btn primary';
        btnCh.innerHTML = '🏆 挑战模式';
        btnCh.addEventListener('click', () => startGame('challenge'));
        const btnAgain = document.createElement('button');
        btnAgain.className = 'btn';
        btnAgain.textContent = '再玩一次';
        btnAgain.addEventListener('click', () => startGame('record'));
        const btnNext = document.createElement('button');
        btnNext.className = 'btn';
        btnNext.textContent = '继续旅程';
        btnNext.addEventListener('click', () => emit('chapter:complete', { id: CHAP_ID }));
        winActions.appendChild(btnCh);
        winActions.appendChild(btnAgain);
        winActions.appendChild(btnNext);
      }

      function startGame(mode) {
        state.mode = mode;
        hideAllOverlays();
        scoreEl.textContent = '0';
        if (mode === 'challenge') {
          scoreLbl.textContent = '穿越';
          goalWrap.style.display = 'none';
        } else {
          scoreLbl.textContent = '已修补';
          goalWrap.style.display = '';
        }

        if (state.game) state.game.stop();
        layoutWords();

        state.game = LS.games.flappyHeart.start(stage, {
          mode,
          onScoreChange: (s) => { scoreEl.textContent = s; },
          onCatch:       (n) => { handleCatch(n); },
          onWin:         () => {
            LS.challenge.markDone(CHAP_ID);
            renderWinOverlay();
            setTimeout(() => winOver.classList.add('show'), 300);
          },
          onLose:        (score) => {
            renderLoseOverlay(score);
            setTimeout(() => loseOver.classList.add('show'), 600);
          },
        });
        if (mode === 'record') goalEl.textContent = state.game.GOAL_SCORE;
      }

      renderStartOverlay();
      layoutWords();

      return state;
    },

    unmount(state) {
      if (state.game) state.game.stop();
      state.cleanups.forEach((fn) => fn());
    },
  };
})();

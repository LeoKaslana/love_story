/* ========================================================
   chapters/merge.js — 章节 6：未来，我们一起！  v2
   负责：HUD / 任务栏骨架 / 未来祭坛按钮 / 配方 / 开始&轮次&胜利 overlay
   ========================================================= */
(function () {
  const LS = window.LoveStory;
  const { emit, addListener } = LS.utils;
  const CHAP_ID = 'merge';

  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  LS.chapters.merge = {
    mount(root) {
      root.innerHTML = `
        <section class="scene scene-merge js-scene">

          <!-- 顶部 HUD -->
          <div class="merge-hud">
            <div class="merge-chip round js-roundChip">
              <span class="lbl">轮次</span>
              <span class="val js-roundCur">1</span>
              <span class="lbl">/ <span class="js-roundMax">3</span></span>
            </div>
            <div class="merge-chip round js-timeChip" style="display:none;">
              <span class="lbl">剩余</span>
              <span class="val js-remainT">3:00</span>
            </div>
            <div class="merge-chip score js-scoreChip">
              <span class="lbl">分数</span>
              <span class="val js-score">0</span>
            </div>
            <div class="merge-chip heart js-heartChip">
              <span class="lbl">爱心</span>
              <span class="val js-hearts">0</span>
            </div>
            <div class="merge-chip merges">
              <span class="lbl">合成</span>
              <span class="val js-merges">0</span>
              <span class="lbl">/ 3</span>
            </div>
          </div>

          <!-- 合成板（仅作视觉背景） -->
          <div class="merge-board js-board"></div>

          <!-- 未来祭坛 -->
          <div class="future-altar js-altar" title="未来合成台">
            <span class="need"></span>
            <div class="ring">💞</div>
            <span class="hint">合 成 未 来</span>
          </div>

          <!-- 物品 tooltip -->
          <div class="merge-tooltip js-tooltip"></div>

          <!-- 右侧任务栏 -->
          <aside class="merge-tasks">
            <div class="t-head js-taskHead"></div>
            <div class="t-sub js-taskSub"></div>
            <div class="task-list js-taskList"></div>
          </aside>

          <!-- 底部：时间碎片 -->
          <div class="merge-bottom">
            <button class="time-btn js-timeBtn" type="button">
              <span>时 间 碎 片</span>
              <span class="val js-tokens">0</span>
              <span class="hint">点一下，天又亮了</span>
            </button>
          </div>

          <!-- 配方提示 -->
          <button class="recipe-toggle js-recipeToggle" type="button" title="配方提示">?</button>
          <div class="recipe-panel js-recipePanel">
            <h4>合成配方</h4>

            <div class="line"><span class="em">📘</span><span class="plus">+</span><span class="em">📘</span><span class="arr">→</span><span class="em">📚</span><span class="nm">&nbsp;书堆</span></div>
            <div class="line"><span class="em">👜</span><span class="plus">+</span><span class="em">👜</span><span class="arr">→</span><span class="em">💼</span><span class="nm">&nbsp;办公包</span></div>
            <div class="line"><span class="em">🏃</span><span class="plus">+</span><span class="em">🏃</span><span class="arr">→</span><span class="em">🏋️</span><span class="nm">&nbsp;健身</span></div>
            <div class="line"><span class="em">🎮</span><span class="plus">+</span><span class="em">🎮</span><span class="arr">→</span><span class="em">🕹️</span><span class="nm">&nbsp;游戏机</span></div>
            <div class="line"><span class="em">💉</span><span class="plus">+</span><span class="em">💉</span><span class="arr">→</span><span class="em">💊</span><span class="nm">&nbsp;药丸</span></div>

            <div class="line"><span class="em">📚</span><span class="plus">+</span><span class="em">💖</span><span class="arr">→</span><span class="em">🎓</span><span class="nm">&nbsp;学士帽</span></div>
            <div class="line"><span class="em">💼</span><span class="plus">+</span><span class="em">💖</span><span class="arr">→</span><span class="em">💰</span><span class="nm">&nbsp;钱</span></div>
            <div class="line"><span class="em">🏋️</span><span class="plus">+</span><span class="em">💖</span><span class="arr">→</span><span class="em">💪</span><span class="nm">&nbsp;肌肉</span></div>
            <div class="line"><span class="em">🕹️</span><span class="plus">+</span><span class="em">💖</span><span class="arr">→</span><span class="em">😊</span><span class="nm">&nbsp;笑脸</span></div>
            <div class="line"><span class="em">💊</span><span class="plus">+</span><span class="em">💖</span><span class="arr">→</span><span class="em">😴</span><span class="nm">&nbsp;睡觉</span></div>

            <div class="line"><span class="em">💰</span><span class="plus">+</span><span class="em">🎓</span><span class="arr">→</span><span class="em">🏠</span><span class="nm">&nbsp;家</span></div>
            <div class="line"><span class="em">💪</span><span class="plus">+</span><span class="em">😊</span><span class="arr">→</span><span class="em">✈️</span><span class="nm">&nbsp;远方</span></div>
            <div class="line"><span class="em">💰</span><span class="plus">+</span><span class="em">😊</span><span class="arr">→</span><span class="em">🌠</span><span class="nm">&nbsp;梦想</span></div>
            <div class="line"><span class="em">😴</span><span class="plus">+</span><span class="em">💪</span><span class="arr">→</span><span class="em">💗</span><span class="nm">&nbsp;健康</span></div>

            <div class="line"><span class="em">✈️</span><span class="plus">+</span><span class="em">🏠</span><span class="plus">+</span><span class="em">🌠</span><span class="plus">+</span><span class="em">💗</span><span class="plus">+</span><span class="em">💖</span><span class="em">💖</span><span class="arr">→</span><span class="em">💞</span><span class="nm">&nbsp;未来</span></div>

            <div class="tip">
              · 在 2 级物品上点击 <strong style="color:#ff9cc9">💖</strong> 注入爱心 → 升为 3 级彩色物<br/>
              · 2 级=1分 / 3 级=3分 / 4 级=8分 / 💞=20分<br/>
              · 每合成 3 次获得 1 枚「时间碎片」<br/>
              · 鼠标悬停物品可以看到它的小故事
            </div>
          </div>

          <!-- 粒子 canvas -->
          <canvas class="merge-fx-canvas js-fx"></canvas>

          <!-- 开始遮罩 -->
          <div class="game-overlay show js-startOverlay">
            <div class="game-card">
              <h2>未 来，我 们 一 起 ！</h2>
              <p class="js-startDesc"></p>
              <div class="js-startActions" style="display:flex; gap:12px; justify-content:center; flex-wrap:wrap;"></div>
            </div>
          </div>

          <!-- 挑战结束遮罩 -->
          <div class="game-overlay js-endOverlay">
            <div class="game-card">
              <h2 class="js-endTitle">时 间 到</h2>
              <p class="js-endDesc"></p>
              <div class="js-endActions" style="display:flex; gap:12px; justify-content:center; flex-wrap:wrap;"></div>
            </div>
          </div>

          <!-- 轮次完成遮罩 -->
          <div class="game-overlay js-roundOverlay">
            <div class="game-card">
              <span class="round-badge js-roundBadge">第 1 轮 完 成</span>
              <h2 class="js-roundTitle">继续我们的故事</h2>
              <p class="js-roundDesc"></p>
              <button class="btn primary js-roundNextBtn" type="button">继 续</button>
            </div>
          </div>

          <!-- 胜利遮罩（记录模式） -->
          <div class="game-overlay js-winOverlay">
            <div class="game-card">
              <h2>💞&nbsp;我 们 的 未 来&nbsp;💞</h2>
              <p>
                从书本、手提包，一点点走到家、远方、梦想、健康 ——<br/>
                我们合成的，其实一直都是"我们"。<br/>
                以后的日子，也一格一格拼下去。
              </p>
              <div class="js-winActions" style="display:flex; gap:12px; justify-content:center; flex-wrap:wrap;"></div>
            </div>
          </div>
        </section>
      `;

      const state = { cleanups: [], game: null, mode: 'record' };

      const scene        = root.querySelector('.js-scene');
      const board        = root.querySelector('.js-board');
      const fxCanvas     = root.querySelector('.js-fx');
      const taskListEl   = root.querySelector('.js-taskList');
      const taskHeadEl   = root.querySelector('.js-taskHead');
      const taskSubEl    = root.querySelector('.js-taskSub');
      const altarEl      = root.querySelector('.js-altar');
      const tooltipEl    = root.querySelector('.js-tooltip');
      const scoreEl      = root.querySelector('.js-score');
      const scoreChip    = root.querySelector('.js-scoreChip');
      const heartChip    = root.querySelector('.js-heartChip');
      const heartsEl     = root.querySelector('.js-hearts');
      const mergesEl     = root.querySelector('.js-merges');
      const tokensEl     = root.querySelector('.js-tokens');
      const roundChip    = root.querySelector('.js-roundChip');
      const timeChip     = root.querySelector('.js-timeChip');
      const remainTEl    = root.querySelector('.js-remainT');
      const roundCurEl   = root.querySelector('.js-roundCur');
      const roundMaxEl   = root.querySelector('.js-roundMax');
      const timeBtn      = root.querySelector('.js-timeBtn');
      const startOver    = root.querySelector('.js-startOverlay');
      const roundOver    = root.querySelector('.js-roundOverlay');
      const winOver      = root.querySelector('.js-winOverlay');
      const endOver      = root.querySelector('.js-endOverlay');
      const startDesc    = root.querySelector('.js-startDesc');
      const startActions = root.querySelector('.js-startActions');
      const winActions   = root.querySelector('.js-winActions');
      const endTitle     = root.querySelector('.js-endTitle');
      const endDesc      = root.querySelector('.js-endDesc');
      const endActions   = root.querySelector('.js-endActions');
      const roundNextBtn = root.querySelector('.js-roundNextBtn');
      const roundBadge   = root.querySelector('.js-roundBadge');
      const roundTitle   = root.querySelector('.js-roundTitle');
      const roundDesc    = root.querySelector('.js-roundDesc');
      const recipeToggle = root.querySelector('.js-recipeToggle');
      const recipePanel  = root.querySelector('.js-recipePanel');

      addListener(state, recipeToggle, 'click', () => recipePanel.classList.toggle('show'));

      // 位置祭坛 —— 放在板右上角内侧
      function positionAltar() {
        const sR = scene.getBoundingClientRect();
        const bR = board.getBoundingClientRect();
        const w = altarEl.offsetWidth  || 112;
        const h = altarEl.offsetHeight || 112;
        const x = (bR.right - sR.left) - w - 24;
        const y = (bR.top   - sR.top)  + 32;
        altarEl.style.left = x + 'px';
        altarEl.style.top  = y + 'px';
      }
      requestAnimationFrame(() => requestAnimationFrame(positionAltar));
      addListener(state, window, 'resize', positionAltar);

      function renderStartOverlay() {
        const hasRecord = LS.challenge.isUnlocked(CHAP_ID);
        const best = LS.challenge.getBest(CHAP_ID, 'challenge');
        startDesc.innerHTML = hasRecord
          ? `记录模式通关啦！<br/>可以再玩一次，或进入<strong>挑战模式</strong>比拼 3 分钟内的总分。${best != null ? `<br/><span style="color:#ffd5e8">挑战模式最高分：${best}</span>` : ''}`
          : `把两个一样的东西叠在一起，<br/>再注入一颗爱心 —— 它就变成我们想要的样子。<br/>共 <strong>3 轮</strong>，最后一起合成 <strong>💞&nbsp;未&nbsp;来</strong>。`;

        startActions.innerHTML = '';
        const btnRec = document.createElement('button');
        btnRec.className = 'btn';
        btnRec.innerHTML = `<span>${hasRecord ? '再玩记录模式' : '开 始 拼 接'}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>`;
        btnRec.addEventListener('click', () => startGame('record'));
        startActions.appendChild(btnRec);
        if (hasRecord) {
          const btnCh = document.createElement('button');
          btnCh.className = 'btn primary';
          btnCh.innerHTML = '🏆 挑战 · 3 分钟累计分';
          btnCh.addEventListener('click', () => startGame('challenge'));
          startActions.appendChild(btnCh);
        }
      }

      function renderWinActions() {
        winActions.innerHTML = '';
        const btnCh = document.createElement('button');
        btnCh.className = 'btn primary';
        btnCh.innerHTML = '🏆 挑战模式';
        btnCh.addEventListener('click', () => startGame('challenge'));
        const btnNext = document.createElement('button');
        btnNext.className = 'btn';
        btnNext.textContent = '继 续 旅 程';
        btnNext.addEventListener('click', () => emit('chapter:complete', { id: CHAP_ID }));
        winActions.appendChild(btnCh);
        winActions.appendChild(btnNext);
      }

      function renderEndOverlay(score) {
        const isNew = LS.challenge.setBest(CHAP_ID, 'challenge', score);
        const best = LS.challenge.getBest(CHAP_ID, 'challenge');
        endTitle.textContent = isNew ? '🏆 新纪录！' : '时 间 到';
        endDesc.innerHTML = `3 分钟里你凑出了 <strong>${score}</strong> 分。<br/>历史最佳：${best}`;
        endActions.innerHTML = '';
        const again = document.createElement('button');
        again.className = 'btn primary'; again.textContent = '再 挑 战';
        again.addEventListener('click', () => startGame('challenge'));
        const back = document.createElement('button');
        back.className = 'btn'; back.textContent = '返 回';
        back.addEventListener('click', () => { endOver.classList.remove('show'); renderStartOverlay(); startOver.classList.add('show'); });
        const next = document.createElement('button');
        next.className = 'btn'; next.textContent = '继续旅程';
        next.addEventListener('click', () => emit('chapter:complete', { id: CHAP_ID }));
        endActions.appendChild(again);
        endActions.appendChild(back);
        endActions.appendChild(next);
      }

      function startGame(mode) {
        state.mode = mode;
        startOver.classList.remove('show');
        roundOver.classList.remove('show');
        winOver.classList.remove('show');
        endOver.classList.remove('show');
        recipePanel.classList.remove('show');

        if (mode === 'challenge') {
          roundChip.style.display = 'none';
          timeChip.style.display  = '';
        } else {
          roundChip.style.display = '';
          timeChip.style.display  = 'none';
        }

        if (state.game) state.game.stop();

        state.game = LS.games.merge.start({
          mode,
          challengeTimeLimit: 180,
          scene, board, fxCanvas,
          taskListEl, taskHeadEl, taskSubEl,
          altarEl, tooltipEl,
          timeBtn,
          scoreChipEl: scoreChip,
          heartChipEl: heartChip,

          onScore:   (v) => { scoreEl.textContent  = v; },
          onHearts:  (v) => { heartsEl.textContent = v; },
          onMerges:  (v) => { mergesEl.textContent = v; },
          onTokens:  (v) => {
            tokensEl.textContent = v;
            timeBtn.classList.toggle('ready', v > 0);
          },
          onRound:   (cur, total) => {
            roundCurEl.textContent = cur;
            roundMaxEl.textContent = total;
          },
          onRoundComplete: (idx, isFinal) => {
            if (isFinal) {
              LS.challenge.markDone(CHAP_ID);
              renderWinActions();
              setTimeout(() => winOver.classList.add('show'), 400);
            } else {
              const NEXT = LS.games.merge.ROUNDS[idx + 1];
              roundBadge.textContent = `第 ${idx + 1} 轮 · 完 成`;
              roundTitle.textContent = `下一幕：${NEXT.title}`;
              roundDesc.innerHTML =
                `${NEXT.desc}<br/><br/>` +
                `💖 <strong>+${NEXT.heartsGranted}</strong>&nbsp;爱心`;
              roundNextBtn.textContent = '进 入 下 一 轮';
              roundOver.classList.add('show');
            }
          },
          onAllDone: () => {
            LS.challenge.markDone(CHAP_ID);
            renderWinActions();
            setTimeout(() => winOver.classList.add('show'), 400);
          },
          onChallengeTick: (sec) => { remainTEl.textContent = fmtTime(sec); timeChip.classList.toggle('bump', sec === 30); },
          onChallengeEnd:  (score) => { renderEndOverlay(score); setTimeout(() => endOver.classList.add('show'), 300); },
        });

        requestAnimationFrame(positionAltar);
      }

      addListener(state, roundNextBtn, 'click', () => {
        roundOver.classList.remove('show');
        if (state.game) state.game.advanceRound();
      });

      renderStartOverlay();

      return state;
    },

    unmount(state) {
      if (state.game) state.game.stop();
      state.cleanups.forEach((fn) => fn());
    },
  };
})();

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

          <div class="game-overlay game-story-overlay js-storyOverlay" aria-hidden="true">
            <button type="button" class="story-tap-layer js-storyTapLayer" tabindex="-1" aria-label="点击继续"></button>
            <div class="story-intro-block js-storyIntro">
              <p class="story-line-wrap"><span class="story-line js-storyLine"></span></p>
              <p class="story-tap-hint js-storyTapHint">点击任意处 · 继续</p>
            </div>
            <div class="story-stats-panel js-storyStats" hidden>
              <div class="story-stats-inner glass-card-stats">
                <h3 class="story-stats-title js-storyStatsTitle"></h3>
                <p class="story-stats-hint js-storyStatsHint" aria-hidden="true"></p>
                <div class="story-stats-cards js-storyStatsCards"></div>
                <div class="story-tally-wrap js-storyTallyWrap" hidden>
                  <div class="story-tally-grid js-storyTallyGrid"></div>
                </div>
                <div class="story-stats-actions js-storyStatsActions"></div>
              </div>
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

      const state = {
        cleanups: [],
        game: null,
        popupTimer: 0,
        mode: 'record',
        pickupLineIdx: -1,
        pickupTapOff: null,
        pickupPhase: 'idle',
        pickupStatIdx: 0,
        pickupTallyShown: false,
      };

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

      const storyOver     = root.querySelector('.js-storyOverlay');
      const storyTapLayer = root.querySelector('.js-storyTapLayer');
      const storyIntro    = root.querySelector('.js-storyIntro');
      const storyLineEl   = root.querySelector('.js-storyLine');
      const storyTapHint  = root.querySelector('.js-storyTapHint');
      const storyStats    = root.querySelector('.js-storyStats');
      const storyStatsTitle = root.querySelector('.js-storyStatsTitle');
      const storyStatsCards = root.querySelector('.js-storyStatsCards');
      const storyTallyWrap = root.querySelector('.js-storyTallyWrap');
      const storyTallyGrid = root.querySelector('.js-storyTallyGrid');
      const storyStatsActions = root.querySelector('.js-storyStatsActions');
      const storyStatsHint = root.querySelector('.js-storyStatsHint');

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

      /** 格式化整数（中文千分位） */
      function fmtInt(v) {
        if (v == null || Number.isNaN(v)) return '—';
        return Number(v).toLocaleString('zh-CN');
      }

      /** 拾光叙事：重置并关闭 DOM 状态（再开一局时调用） */
      function resetPickupStoryDom() {
        if (state.pickupTapOff) {
          state.pickupTapOff();
          state.pickupTapOff = null;
        }
        state.pickupPhase = 'idle';
        storyOver.classList.remove('show');
        storyOver.setAttribute('aria-hidden', 'true');
        storyTapLayer.hidden = false;
        storyTapLayer.tabIndex = 0;
        storyIntro.style.display = '';
        storyStats.hidden = true;
        storyStatsCards.innerHTML = '';
        storyTallyGrid.innerHTML = '';
        if (storyTallyWrap) storyTallyWrap.hidden = true;
        storyStatsActions.innerHTML = '';
        if (storyStatsHint) {
          storyStatsHint.textContent = '';
          storyStatsHint.setAttribute('aria-hidden', 'true');
        }
        storyTapLayer.style.zIndex = '';
        storyLineEl.textContent = '';
        storyLineEl.classList.remove('story-line-enter');
        sceneEl.classList.remove('game-story-active');
      }

      function showPickupIntroLine(idx, lines) {
        storyLineEl.classList.remove('story-line-enter');
        void storyLineEl.offsetWidth;
        storyLineEl.textContent = lines[idx] || '';
        storyLineEl.classList.add('story-line-enter');
        storyTapHint.textContent =
          idx < lines.length - 1 ? '点击任意处 · 下一句' : '点击任意处 · 查看我们的记录';
      }

      function escapeHtml(str) {
        if (!str && str !== 0) return '';
        return String(str)
          .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
      }

      /** 单次点击出一条成就：主体先出现，吐槽延迟后以夸张动画单独入场 */
      function appendOnePickupStatCard(row) {
        const val =
          row.valueDecimal != null ? fmtDec(row.valueDecimal) : fmtInt(row.value);
        const card = document.createElement('article');
        card.className = 'story-stat-card story-stat-card-step';
        const hasNote = row.note && String(row.note).trim();
        card.innerHTML = `
          <div class="ssc-main">
            <div class="ssc-head">${escapeHtml(row.title)}</div>
            <div class="ssc-mid">
              <span class="ssc-val">${escapeHtml(val)}</span><span class="ssc-unit">${escapeHtml(row.unit || '')}</span>
            </div>
          </div>
          ${hasNote ? `<div class="ssc-note-shell"><p class="ssc-note ssc-note-idle">${escapeHtml(row.note)}</p></div>` : ''}
        `;
        storyStatsCards.appendChild(card);
        const mainEl = card.querySelector('.ssc-main');
        requestAnimationFrame(() => {
          requestAnimationFrame(() => mainEl?.classList.add('ssc-main-show'));
        });
        if (!hasNote) return;
        const noteEl = card.querySelector('.ssc-note');
        setTimeout(() => {
          if (!noteEl) return;
          noteEl.classList.remove('ssc-note-idle');
          void noteEl.offsetWidth;
          noteEl.classList.add('ssc-note-burst');
        }, 380);
      }

      function updatePickupStatsHint(ps) {
        if (!storyStatsHint) return;
        const items = ps.items || [];
        const n = items.length;
        let t = '';
        if (state.pickupStatIdx === 0 && n > 0) t = '点击屏幕 · 揭晓第一条记录';
        else if (state.pickupStatIdx > 0 && state.pickupStatIdx < n) t = '点击继续 · 下一条记录';
        else if (state.pickupStatIdx >= n && !state.pickupTallyShown) t = '点击继续 · 查看总计';
        else if (state.pickupTallyShown) t = '';
        storyStatsHint.textContent = t;
        storyStatsHint.setAttribute('aria-hidden', t ? 'false' : 'true');
      }

      function fmtDec(v) {
        return Number(v).toLocaleString('zh-CN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
      }

      function buildPickupTally(ps) {
        const names = LS.config.names || {};
        storyTallyGrid.innerHTML = `
          <div class="story-tally-row">
            <div class="st-col">
              <span class="st-lbl">${escapeHtml(names.self || '我')}发</span>
              <span class="st-num">${fmtInt(ps.tallySelf)}</span><span class="ssc-unit">条</span>
            </div>
            <div class="st-col">
              <span class="st-lbl">${escapeHtml(names.partner || '你')}发</span>
              <span class="st-num">${fmtInt(ps.tallyPartner)}</span><span class="ssc-unit">条</span>
            </div>
          </div>
          <p class="story-tally-note story-tally-note-idle">${escapeHtml(ps.tallyNote || '')}</p>
        `;
      }

      function wirePickupEndingActions() {
        storyStatsActions.innerHTML = '';
        const btnCh = document.createElement('button');
        btnCh.type = 'button';
        btnCh.className = 'btn primary';
        btnCh.innerHTML = '🏆 挑战模式';
        btnCh.addEventListener('click', () => {
          resetPickupStoryDom();
          startGame('challenge');
        });
        const btnNext = document.createElement('button');
        btnNext.type = 'button';
        btnNext.className = 'btn';
        btnNext.textContent = '继续旅程';
        btnNext.addEventListener('click', () => emit('chapter:complete', { id: CHAP_ID }));
        storyStatsActions.appendChild(btnCh);
        storyStatsActions.appendChild(btnNext);
      }

      function revealPickupStats(ps) {
        if (state.pickupTapOff) {
          state.pickupTapOff();
          state.pickupTapOff = null;
        }
        const items = ps.items || [];
        state.pickupPhase = 'stats-items';
        state.pickupStatIdx = 0;
        state.pickupTallyShown = false;

        storyIntro.style.display = 'none';
        storyStats.hidden = false;
        storyStatsTitle.textContent = ps.statsTitle || '我们的记录';
        storyStatsCards.innerHTML = '';
        storyTallyGrid.innerHTML = '';
        storyStatsActions.innerHTML = '';
        if (storyTallyWrap) storyTallyWrap.hidden = true;

        storyTapLayer.hidden = false;
        storyTapLayer.tabIndex = 0;
        storyTapLayer.style.zIndex = '8';

        updatePickupStatsHint(ps);

        const finishStatsToTally = () => {
          state.pickupTallyShown = true;
          state.pickupPhase = 'stats-done';
          buildPickupTally(ps);
          if (storyTallyWrap) storyTallyWrap.hidden = false;
          wirePickupEndingActions();
          updatePickupStatsHint(ps);

          storyTapLayer.hidden = true;
          storyTapLayer.tabIndex = -1;
          storyTapLayer.style.zIndex = '';

          requestAnimationFrame(() => {
            const row = storyTallyGrid.querySelector('.story-tally-row');
            const noteEl = storyTallyGrid.querySelector('.story-tally-note');
            if (row) row.classList.add('story-tally-in');
            if (noteEl) {
              void noteEl.offsetWidth;
              noteEl.classList.remove('story-tally-note-idle');
              noteEl.classList.add('story-tally-note-pop');
            }
          });

          if (state.pickupTapOff) {
            state.pickupTapOff();
            state.pickupTapOff = null;
          }
        };

        /* 配置里未写分项时：不点按，直接总计 + 按钮 */
        if (!items.length) {
          finishStatsToTally();
          return;
        }

        const onStatsTap = () => {
          if (state.pickupPhase !== 'stats-items') return;

          if (state.pickupStatIdx < items.length) {
            appendOnePickupStatCard(items[state.pickupStatIdx]);
            state.pickupStatIdx += 1;
            updatePickupStatsHint(ps);
            return;
          }

          if (!state.pickupTallyShown) {
            finishStatsToTally();
          }
        };

        storyTapLayer.addEventListener('click', onStatsTap);
        state.pickupTapOff = () => {
          storyTapLayer.removeEventListener('click', onStatsTap);
          storyTapLayer.style.zIndex = '';
        };
      }

      function beginPickupStory(ps) {
        const lines = ps.introLines || [];
        resetPickupStoryDom();
        if (!lines.length) {
          renderEndOverlay('record-win');
          endOver.classList.add('show');
          return;
        }
        state.pickupPhase = 'intro';
        state.pickupLineIdx = 0;
        sceneEl.classList.add('game-story-active');
        storyOver.classList.add('show');
        storyOver.setAttribute('aria-hidden', 'false');
        showPickupIntroLine(0, lines);

        const onTap = () => {
          if (state.pickupPhase !== 'intro') return;
          state.pickupLineIdx += 1;
          if (state.pickupLineIdx >= lines.length) {
            revealPickupStats(ps);
            return;
          }
          showPickupIntroLine(state.pickupLineIdx, lines);
        };
        storyTapLayer.addEventListener('click', onTap);
        state.pickupTapOff = () => storyTapLayer.removeEventListener('click', onTap);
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
        resetPickupStoryDom();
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
            const ps = LS.config.assets?.gameHearts?.pickupStory;
            setTimeout(() => {
              if (ps && Array.isArray(ps.introLines) && ps.introLines.length) {
                beginPickupStory(ps);
              } else {
                renderEndOverlay('record-win');
                endOver.classList.add('show');
              }
            }, d);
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
      if (state.pickupTapOff) {
        state.pickupTapOff();
        state.pickupTapOff = null;
      }
      if (state.game) state.game.stop();
      state.cleanups.forEach((fn) => fn());
    },
  };
})();

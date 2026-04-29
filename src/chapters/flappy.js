/* ========================================================
   chapters/flappy.js — 章节 4：同行《让一颗心不再孤单》
   · record 通关后：叙事 → 负面词安抚(每词点满 N 次) → 成就页 → 原结束按钮
   · challenge：撞墙记分，沿用原遮罩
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

  function escapeHtml(str) {
    if (str == null) return '';
    return String(str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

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

          <div class="game-overlay flappy-story-overlay js-fsOverlay" aria-hidden="true">
            <button type="button" class="fs-tap-layer js-fsTapLayer" aria-label="点击继续"></button>
            <div class="fs-panel fs-intro js-fsIntro">
              <p class="fs-line-wrap"><span class="fs-line js-fsLine"></span></p>
              <p class="fs-tap-hint js-fsHint"></p>
            </div>
            <div class="fs-panel fs-word-phase js-fsWordPhase" hidden>
              <div class="fs-neg-field js-fsNegField"></div>
              <p class="fs-word-hint js-fsWordHint"></p>
            </div>
            <div class="fs-panel fs-ach-phase js-fsAchPhase" hidden>
              <div class="fs-ach-inner glass-card-flappy">
                <h3 class="fs-ach-title js-fsAchTitle"></h3>
                <p class="fs-ach-hint js-fsAchHint"></p>
                <div class="fs-ach-cards js-fsAchCards"></div>
                <div class="fs-quote-block js-fsQuoteBlock" hidden>
                  <p class="fs-quote-line js-fsQuoteLine"></p>
                  <p class="fs-tap-hint js-fsQuoteHint"></p>
                </div>
                <div class="fs-final-actions js-fsFinalActions"></div>
              </div>
            </div>
          </div>

          <div class="game-overlay show js-startOverlay">
            <div class="game-card">
              <h2 class="js-startTitle">让一颗心免于哀伤💖</h2>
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

      const state = {
        cleanups: [],
        game: null,
        mode: 'record',
        fsPhase: 'idle',
        fsLineIdx: 0,
        fsTapOff: null,
        fsWordClicks: [],
        fsAchIdx: 0,
        fsQuoteIdx: 0,
        fsStoryCfg: null,
      };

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
      const fsOverlay    = root.querySelector('.js-fsOverlay');
      const fsTapLayer   = root.querySelector('.js-fsTapLayer');
      const fsIntro      = root.querySelector('.js-fsIntro');
      const fsLineEl     = root.querySelector('.fs-line');
      const fsHint       = root.querySelector('.fs-tap-hint.js-fsHint');
      const fsWordPhase  = root.querySelector('.js-fsWordPhase');
      const fsNegField   = root.querySelector('.js-fsNegField');
      const fsWordHint   = root.querySelector('.js-fsWordHint');
      const fsAchPhase   = root.querySelector('.js-fsAchPhase');
      const fsAchTitle   = root.querySelector('.js-fsAchTitle');
      const fsAchHint    = root.querySelector('.js-fsAchHint');
      const fsAchCards   = root.querySelector('.js-fsAchCards');
      const fsQuoteBlock = root.querySelector('.js-fsQuoteBlock');
      const fsQuoteLine  = root.querySelector('.fs-quote-line');
      const fsQuoteHint  = root.querySelector('.js-fsQuoteHint');
      const fsFinalActions = root.querySelector('.js-fsFinalActions');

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

      function playHeartEffects() {
        sceneBeat(); shockWave(); flashScreen(); pulseEcg();
      }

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
        flashScreen(); shockWave(); pulseEcg(); sceneBeat();
        if (state.mode === 'record') transformOneWord();
        scoreEl.textContent = n;
      }

      function hideAllOverlays() {
        startOver.classList.remove('show');
        loseOver.classList.remove('show');
        winOver.classList.remove('show');
      }

      function bindFsTapOnce(handler) {
        if (state.fsTapOff) { state.fsTapOff(); state.fsTapOff = null; }
        fsTapLayer.addEventListener('click', handler);
        state.fsTapOff = () => fsTapLayer.removeEventListener('click', handler);
      }

      /* ---------- Flappy Story：重置 ---------- */
      function resetFlappyStory() {
        if (state.fsTapOff) { state.fsTapOff(); state.fsTapOff = null; }
        state.cleanups.forEach((fn) => { try { fn(); } catch (_) { /* noop */ } });
        state.cleanups.length = 0;
        state.fsPhase = 'idle';
        fsOverlay.classList.remove('show');
        fsOverlay.setAttribute('aria-hidden', 'true');
        fsTapLayer.hidden = false;
        fsTapLayer.tabIndex = 0;
        fsTapLayer.style.zIndex = '';
        fsTapLayer.style.pointerEvents = '';
        fsIntro.style.display = '';
        fsIntro.classList.remove('is-hidden');
        fsAchCards.style.display = '';
        fsAchTitle.style.display = '';
        fsAchHint.style.display = '';
        fsWordPhase.hidden = true;
        fsAchPhase.hidden = true;
        fsNegField.innerHTML = '';
        fsAchCards.innerHTML = '';
        fsFinalActions.innerHTML = '';
        fsQuoteBlock.hidden = true;
        fsQuoteLine.textContent = '';
        if (fsLineEl) fsLineEl.textContent = '';
        sceneEl.classList.remove('flappy-story-active');
        fsOverlay.classList.remove('fs-overlay--words');
      }

      /* ---------- Step 叙事 ---------- */
      function showFsIntroLine(lines, idx) {
        fsLineEl.classList.remove('fs-line-enter');
        void fsLineEl.offsetWidth;
        fsLineEl.textContent = lines[idx] || '';
        fsLineEl.classList.add('fs-line-enter');
        fsHint.textContent =
          idx < lines.length - 1 ? '点击任意处 · 下一句' : '点击任意处 · 继续';
      }

      /* ---------- 负面词语场 ---------- */
      function shuffleCells(arr) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
      }

      /**
       * 10 个词 → 固定 5×2 格子各落一词，再打散顺序 + 抖动，铺满屏宽避免出现「全挤在一边」。
       */
      function scatterNegWords() {
        fsNegField.innerHTML = '';
        state.fsWordClicks = WORD_PAIRS.map(() => 0);
        const cols = 5;
        const rows = 2;
        const slots = [];
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) slots.push({ r, c });
        const placement = shuffleCells(slots).slice(0, WORD_PAIRS.length);
        WORD_PAIRS.forEach((p, idx) => {
          const cell = placement[idx];
          const left = ((cell.c + 0.5) / cols) * 100 + rand(-5, 5);
          const top = ((cell.r + 0.5) / rows) * 76 + 10 + rand(-4, 4);
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'floater is-bad fs-neg-target';
          btn.dataset.pair = String(idx);
          btn.setAttribute('aria-label', `${p.bad} · 负面情绪词`);
          btn.textContent = p.bad;
          btn.style.left = `${left}%`;
          btn.style.top = `${top}%`;
          btn.style.fontSize = `${rand(17, 32)}px`;
          btn.style.animationDuration = `${rand(8, 14)}s`;
          btn.style.animationDelay = `${rand(-6, 0)}s`;
          fsNegField.appendChild(btn);
        });
      }

      /** 每次安抚点击：弹跳反馈（与 floatDrift 交替由 class 切换） */
      function playNegTapPop(chip) {
        chip.classList.remove('fs-neg-pop');
        void chip.offsetWidth;
        chip.classList.add('fs-neg-pop');
        window.clearTimeout(chip._popT);
        chip._popT = window.setTimeout(() => {
          chip.classList.remove('fs-neg-pop');
        }, 440);
      }

      function onFsNegPointerDown(ev) {
        const chip = ev.target.closest('.fs-neg-target');
        if (!chip || chip.classList.contains('is-done')) return;
        const idx = parseInt(chip.dataset.pair, 10);
        const tapsNeeded = Number(state.fsStoryCfg.tapsPerWord) || 5;
        if (state.fsWordClicks[idx] >= tapsNeeded) return;

        playNegTapPop(chip);

        state.fsWordClicks[idx] += 1;
        const cur = state.fsWordClicks[idx];

        if (cur < tapsNeeded) return;

        chip.classList.add('is-done');
        chip.classList.remove('is-bad', 'fs-neg-pop');
        chip.classList.add('dissolve');
        playHeartEffects();

        window.setTimeout(() => {
          chip.textContent = WORD_PAIRS[idx].good;
          chip.classList.remove('dissolve');
          chip.classList.add('is-good', 'appear');
          window.setTimeout(() => chip.classList.remove('appear'), 900);
        }, 620);

        const allDone = state.fsWordClicks.every((c, i) =>
          WORD_PAIRS[i] ? c >= tapsNeeded : true,
        );
        if (allDone) {
          state.fsPhase = 'achievements';
          setTimeout(() => startAchievementSteps(), 480);
        }
      }

      function startWordPhase(cfg) {
        state.fsPhase = 'words';
        fsOverlay.classList.add('fs-overlay--words');
        fsIntro.classList.add('is-hidden');
        fsIntro.style.display = 'none';
        fsWordPhase.hidden = false;
        fsTapLayer.pointerEvents = 'none';
        fsTapLayer.hidden = false;
        fsWordHint.textContent = cfg.wordPhaseHint || '';
        scatterNegWords();

        /* 只可冒泡监听：若在父级用 capture:true + stopPropagation，会在事件到达 button 前就掐断，表现为完全点不动 */
        fsNegField.addEventListener('pointerdown', onFsNegPointerDown, { passive: true });
        state.cleanups.push(() => {
          fsNegField.removeEventListener('pointerdown', onFsNegPointerDown);
        });
      }

      function fmtAchievementVal(it) {
        if (it.valueDecimal != null) {
          return Number(it.valueDecimal).toLocaleString('zh-CN', {
            minimumFractionDigits: 1,
            maximumFractionDigits: 1,
          });
        }
        return it.value != null ? String(it.value) : '';
      }

      function appendOneAchCard(cfg, row) {
        const mid = `${escapeHtml(fmtAchievementVal(row))}${escapeHtml(row.unit || '')}`;
        const card = document.createElement('article');
        card.className = 'fs-mini-card fs-mini-enter';
        card.innerHTML = `
          <div class="fs-mini-main">
            <div class="fm-head">${escapeHtml(row.title)}</div>
            <div class="fm-mid">${mid}</div>
          </div>
          ${row.note ? `<div class="fm-shell"><p class="fm-note fm-idle">${escapeHtml(row.note)}</p></div>` : ''}
        `;
        fsAchCards.appendChild(card);
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            card.querySelector('.fs-mini-main').classList.add('fm-in');
          });
        });
        if (row.note) {
          setTimeout(() => {
            const nt = card.querySelector('.fm-note');
            if (!nt) return;
            nt.classList.remove('fm-idle');
            void nt.offsetWidth;
            nt.classList.add('fm-note-burst');
          }, 400);
        }
      }

      function updateAchHint(itemsLen) {
        if (state.fsAchIdx === 0) fsAchHint.textContent = '点击屏幕 · 揭晓第一条成就';
        else if (state.fsAchIdx > 0 && state.fsAchIdx < itemsLen) fsAchHint.textContent = '点击继续 · 下一条成就';
        else if (state.fsAchIdx >= itemsLen) fsAchHint.textContent = '点击继续 · 三句心里话';
        else fsAchHint.textContent = '';
      }

      function startAchievementSteps() {
        const cfg = state.fsStoryCfg;
        fsOverlay.classList.remove('fs-overlay--words');
        fsWordPhase.hidden = true;
        fsAchPhase.hidden = false;
        fsAchTitle.textContent = cfg.achievementTitle || '成就';
        state.fsAchIdx = 0;
        state.fsPhase = 'achievements';
        const items = cfg.achievementItems || [];
        fsAchCards.innerHTML = '';
        fsQuoteBlock.hidden = true;
        fsFinalActions.innerHTML = '';
        fsTapLayer.hidden = false;
        fsTapLayer.tabIndex = 0;
        fsTapLayer.pointerEvents = '';

        const itemsLen = items.length;
        updateAchHint(itemsLen);

        const onAchTap = () => {
          if (state.fsPhase !== 'achievements') return;
          const list = cfg.achievementItems || [];
          if (state.fsAchIdx < list.length) {
            appendOneAchCard(cfg, list[state.fsAchIdx]);
            state.fsAchIdx += 1;
            updateAchHint(list.length);
            return;
          }
          if (state.fsTapOff) { state.fsTapOff(); state.fsTapOff = null; }
          const quotes = cfg.closingQuotes || [];
          if (!quotes.length) {
            finalizeFlappyStory();
            return;
          }
          startQuoteSlides(quotes);
        };

        if (!itemsLen) {
          const quotes = cfg.closingQuotes || [];
          if (!quotes.length) finalizeFlappyStory();
          else startQuoteSlides(quotes);
          return;
        }

        bindFsTapOnce(onAchTap);
      }

      /* ---------- 三句心里话：全屏单行 ---------- */
      function startQuoteSlides(quotes) {
        const qsafe = quotes || [];
        if (!qsafe.length) {
          finalizeFlappyStory();
          return;
        }

        fsTapLayer.pointerEvents = '';
        fsTapLayer.hidden = false;

        fsAchCards.style.display = 'none';
        fsAchTitle.style.display = 'none';
        fsAchHint.style.display = 'none';
        fsQuoteBlock.hidden = false;

        f   sIntro.style.display = 'none';
        fsIntro.classList.add('is-hidden');
        fsWordPhase.hidden = true;
        fsAchPhase.hidden = false;

        state.fsPhase = 'quotes';
        state.fsQuoteIdx = 0;

        function showQuoteAt(i) {
          fsQuoteLine.classList.remove('fs-line-enter');
          void fsQuoteLine.offsetWidth;
          fsQuoteLine.textContent = qsafe[i] || '';
          fsQuoteLine.classList.add('fs-line-enter');
          const last = i >= qsafe.length - 1;
          fsQuoteHint.textContent = last ? '点击任意处 · 继续' : '点击任意处 · 下一句话';
        }

        showQuoteAt(0);

        const onQuoteTap = () => {
          if (state.fsPhase !== 'quotes') return;
          state.fsQuoteIdx += 1;
          if (state.fsQuoteIdx >= qsafe.length) {
            if (state.fsTapOff) { state.fsTapOff(); state.fsTapOff = null; }
            finalizeFlappyStory();
            return;
          }
          showQuoteAt(state.fsQuoteIdx);
        };

        bindFsTapOnce(onQuoteTap);
      }

      function finalizeFlappyStory() {
        state.fsPhase = 'done';
        fsQuoteHint.textContent = '';
        fsAchCards.style.display = '';
        fsAchTitle.style.display = '';
        fsAchHint.style.display = '';
        fsQuoteBlock.hidden = true;
        fsFinalActions.innerHTML = '';
        const btnCh = document.createElement('button');
        btnCh.type = 'button'; btnCh.className = 'btn primary';
        btnCh.innerHTML = '🏆 挑战模式';
        btnCh.addEventListener('click', () => {
          resetFlappyStory();
          startGame('challenge');
        });
        const btnAgain = document.createElement('button');
        btnAgain.type = 'button'; btnAgain.className = 'btn';
        btnAgain.textContent = '再玩一次';
        btnAgain.addEventListener('click', () => {
          resetFlappyStory();
          startGame('record');
        });
        const btnNext = document.createElement('button');
        btnNext.type = 'button'; btnNext.className = 'btn';
        btnNext.textContent = '继续旅程';
        btnNext.addEventListener('click', () => emit('chapter:complete', { id: CHAP_ID }));
        fsFinalActions.appendChild(btnCh);
        fsFinalActions.appendChild(btnAgain);
        fsFinalActions.appendChild(btnNext);
        if (state.fsTapOff) { state.fsTapOff(); state.fsTapOff = null; }
        fsTapLayer.hidden = true;
        fsTapLayer.style.zIndex = '';
      }

      function beginFlappyStory(cfg) {
        state.fsStoryCfg = cfg;
        resetFlappyStory();
        const lines = cfg.introLines || [];
        sceneEl.classList.add('flappy-story-active');

        fsOverlay.classList.add('show');
        fsOverlay.setAttribute('aria-hidden', 'false');
        fsIntro.style.display = '';
        fsIntro.classList.remove('is-hidden');
        fsAchPhase.hidden = true;
        fsWordPhase.hidden = true;
        fsAchCards.style.display = '';
        fsAchTitle.style.display = '';
        fsAchHint.style.display = '';
        fsQuoteBlock.hidden = true;

        state.fsPhase = 'fs-intro';

        function onIntroTap() {
          const L = cfg.introLines || [];
          state.fsLineIdx += 1;
          if (state.fsLineIdx >= L.length) {
            if (state.fsTapOff) { state.fsTapOff(); state.fsTapOff = null; }
            startWordPhase(cfg);
            return;
          }
          showFsIntroLine(L, state.fsLineIdx);
        }

        const L = cfg.introLines || [];
        if (!L.length) {
          state.fsLineIdx = 0;
          if (state.fsTapOff) { state.fsTapOff(); state.fsTapOff = null; }
          startWordPhase(cfg);
          return;
        }

        state.fsLineIdx = 0;
        showFsIntroLine(L, 0);
        bindFsTapOnce(onIntroTap);
      }

      function renderWinOverlayFallbackActions() {
        winActions.innerHTML = '';
        const btnCh = document.createElement('button');
        btnCh.type = 'button';
        btnCh.className = 'btn primary';
        btnCh.innerHTML = '🏆 挑战模式';
        btnCh.addEventListener('click', () => {
          winOver.classList.remove('show');
          startGame('challenge');
        });
        const btnAgain = document.createElement('button');
        btnAgain.type = 'button';
        btnAgain.className = 'btn';
        btnAgain.textContent = '再玩一次';
        btnAgain.addEventListener('click', () => {
          winOver.classList.remove('show');
          startGame('record');
        });
        const btnNext = document.createElement('button');
        btnNext.type = 'button';
        btnNext.className = 'btn';
        btnNext.textContent = '继续旅程';
        btnNext.addEventListener('click', () => emit('chapter:complete', { id: CHAP_ID }));
        winActions.appendChild(btnCh);
        winActions.appendChild(btnAgain);
        winActions.appendChild(btnNext);
      }

      function renderStartActions() {
        const hasRecord = LS.challenge.isUnlocked(CHAP_ID);
        const best = LS.challenge.getBest(CHAP_ID, 'challenge');
        startDesc.innerHTML = hasRecord
          ? `记录模式已通关。随时<strong>重来</strong>，或试试<strong>挑战模式</strong>刷分。${best != null ? `<br/><span style="color:#ffd5e8">挑战最高分：<strong>${best}</strong></span>` : ''}`
          : `点击 / 空格 / ↑ 控制心动，飞过缝隙，收下 <strong>10</strong> 颗心。<br/>心上的裂痕，会慢慢补好。`;

        startActions.innerHTML = '';
        const btnRec = document.createElement('button');
        btnRec.type = 'button';
        btnRec.className = 'btn';
        btnRec.innerHTML = hasRecord ? '<span>再玩记录模式</span><svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18" style="vertical-align:-3px;margin-left:6px;"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>' : '<span>开 始</span>';
        btnRec.addEventListener('click', () => startGame('record'));
        startActions.appendChild(btnRec);
        if (hasRecord) {
          const btnCh = document.createElement('button');
          btnCh.type = 'button';
          btnCh.className = 'btn primary';
          btnCh.innerHTML = '🏆 挑战模式';
          btnCh.addEventListener('click', () => startGame('challenge'));
          startActions.appendChild(btnCh);
        }
      }

      function renderLoseOverlay(score) {
        loseActions.innerHTML = '';
        loseTitle.textContent = '💔 再试一次';
        loseDesc.innerHTML =
          state.mode === 'challenge'
            ? `本次得分 <strong>${score}</strong>。撞墙即止，再接再厉。`
            : '心碰到墙壁会碎成片片……再飞一次好不好？';

        const btnAgain = document.createElement('button');
        btnAgain.type = 'button';
        btnAgain.className = 'btn primary';
        btnAgain.textContent = state.mode === 'challenge' ? '再挑战' : '再试一次';
        btnAgain.addEventListener('click', () => {
          loseOver.classList.remove('show');
          startGame(state.mode);
        });
        loseActions.appendChild(btnAgain);

        if (state.mode === 'challenge') {
          const btnBack = document.createElement('button');
          btnBack.type = 'button';
          btnBack.className = 'btn';
          btnBack.textContent = '返回';
          btnBack.addEventListener('click', () => {
            loseOver.classList.remove('show');
            renderStartActions();
            startOver.classList.add('show');
          });
          loseActions.appendChild(btnBack);
        }

        const btnNext = document.createElement('button');
        btnNext.type = 'button';
        btnNext.className = 'btn';
        btnNext.textContent = '继续旅程';
        btnNext.addEventListener('click', () => emit('chapter:complete', { id: CHAP_ID }));
        loseActions.appendChild(btnNext);
      }

      function startGame(mode) {
        resetFlappyStory();
        hideAllOverlays();
        loseOver.classList.remove('show');

        state.mode = mode;
        layoutWords();

        if (goalWrap) goalWrap.style.display = mode === 'challenge' ? 'none' : '';
        scoreLbl.textContent = mode === 'challenge' ? '得分' : '已修补';

        if (mode === 'record' && goalEl) {
          goalEl.textContent = '10';
          scoreEl.textContent = '0';
        }

        if (state.game) state.game.stop();

        state.game = LS.games.flappyHeart.start(stage, {
          mode,
          onScoreChange: (s) => {
            scoreEl.textContent = String(s);
          },
          onCatch: (n) => {
            handleCatch(n);
          },
          onWin: () => {
            LS.challenge.markDone(CHAP_ID);
            winOver.classList.remove('show');
            setTimeout(() => {
              const fs = LS.config.assets?.flappyStory;
              if (fs && Array.isArray(fs.introLines) && fs.introLines.length) {
                beginFlappyStory(fs);
              } else {
                renderWinOverlayFallbackActions();
                winOver.classList.add('show');
              }
            }, 420);
          },
          onLose: (sco) => {
            setTimeout(() => {
              renderLoseOverlay(sco);
              loseOver.classList.add('show');
            }, 520);
          },
        });

        if (mode === 'record' && goalEl && state.game) {
          goalEl.textContent = String(state.game.GOAL_SCORE || 10);
        }
      }

      renderStartActions();

      state.resetFlappyStoryOverlay = resetFlappyStory;
      return state;
    },

    unmount(state) {
      state.resetFlappyStoryOverlay?.();
      if (state.game) state.game.stop();
      state.cleanups.forEach((fn) => fn());
      state.cleanups.length = 0;
    },
  };
})();
/* ========================================================
   chapters/secrets.js — 章节 5：可以说的秘密
   · record 记录模式：12 张 / 6 对，5 分钟内完成
   · challenge 挑战模式：30 张 / 15 对，3 分钟内完成（分数 = 剩余秒数）
   ========================================================= */
(function () {
  const LS = window.LoveStory;
  const { emit, addListener } = LS.utils;
  const CHAP_ID = 'secrets';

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

  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  LS.chapters.secrets = {
    mount(root) {
      root.innerHTML = `
        <section class="scene scene-secrets js-scene">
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

          <div class="card-area js-cardArea"></div>

          <aside class="secret-list">
            <h3>你的<span>&nbsp;"秘密"&nbsp;</span>优点</h3>
            <div class="slot-list js-slotList"></div>
          </aside>

          <div class="secrets-bottom">
            <div class="moves-pill js-movesPill">
              <span class="lbl js-remainLbl">剩余时间</span>
              <span class="val js-moves">--</span>
            </div>
          </div>

          <canvas class="secrets-fx-canvas js-fx"></canvas>

          <div class="game-overlay show js-startOverlay">
            <div class="game-card">
              <h2>可以说的秘密</h2>
              <p class="js-startDesc"></p>
              <div class="js-startActions" style="display:flex; gap:12px; justify-content:center; flex-wrap:wrap;"></div>
            </div>
          </div>

          <div class="game-overlay js-loseOverlay">
            <div class="game-card">
              <h2>时 间 到 了</h2>
              <p class="js-loseDesc">有些秘密，需要更耐心地去记。<br/>反正我有一辈子可以讲给你听。</p>
              <div class="js-loseActions" style="display:flex; gap:12px; justify-content:center; flex-wrap:wrap;"></div>
            </div>
          </div>

          <div class="game-overlay js-winOverlay">
            <div class="game-card">
              <h2 class="js-winTitle">✨ 都告诉你啦 ✨</h2>
              <p class="js-winDesc">这几个秘密，其实每天都写在我眼里。</p>
              <div class="js-winActions" style="display:flex; gap:12px; justify-content:center; flex-wrap:wrap;"></div>
            </div>
          </div>
        </section>
      `;

      const state = { cleanups: [], game: null, mode: 'record' };

      const bigHeart   = root.querySelector('.js-bigHeart');
      const slotList   = root.querySelector('.js-slotList');
      const cardArea   = root.querySelector('.js-cardArea');
      const movesEl    = root.querySelector('.js-moves');
      const movesPill  = root.querySelector('.js-movesPill');
      const remainLbl  = root.querySelector('.js-remainLbl');
      const fxCanvas   = root.querySelector('.js-fx');
      const startOver  = root.querySelector('.js-startOverlay');
      const loseOver   = root.querySelector('.js-loseOverlay');
      const winOver    = root.querySelector('.js-winOverlay');
      const startDesc  = root.querySelector('.js-startDesc');
      const startActions = root.querySelector('.js-startActions');
      const winTitle   = root.querySelector('.js-winTitle');
      const winDesc    = root.querySelector('.js-winDesc');
      const winActions = root.querySelector('.js-winActions');
      const loseDesc   = root.querySelector('.js-loseDesc');
      const loseActions= root.querySelector('.js-loseActions');

      function pickTraits(n) {
        const arr = TRAITS.slice();
        for (let i = arr.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr.slice(0, Math.min(n, arr.length));
      }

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

      function fillSlot(word) {
        const el = slotList.querySelector(`.slot[data-word="${word}"]`);
        if (!el || el.classList.contains('filled')) return;
        el.classList.add('filled');
        el.querySelector('.slot-word-text').textContent = word;
      }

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

      function beatHeart() {
        bigHeart.classList.remove('beat');
        void bigHeart.offsetWidth;
        bigHeart.classList.add('beat');
      }

      function setRemain(sec) {
        movesEl.textContent = fmtTime(sec);
        movesPill.classList.toggle('low', sec > 0 && sec <= 30);
      }

      function renderStartOverlay() {
        const hasRecord = LS.challenge.isUnlocked(CHAP_ID);
        const best = LS.challenge.getBest(CHAP_ID, 'challenge');
        startDesc.innerHTML = hasRecord
          ? `你已经听过 6 个秘密啦。<br/>愿意挑战 <strong>30 张 · 3 分钟</strong> 把全部 15 个秘密听完吗？${best != null ? `<br/><span style="color:#ffd5e8">挑战最佳剩余时间：${fmtTime(best)}</span>` : ''}`
          : `你有太多好看的地方，可我很少当面夸你。<br/>这里有 <strong>6</strong> 个秘密 —— 每个都是你的优点。<br/>把同样的两张配在一起，在 <strong>5 分钟</strong>内全部找出来吧。`;

        startActions.innerHTML = '';
        const btnRec = document.createElement('button');
        btnRec.className = 'btn';
        btnRec.innerHTML = `<span>${hasRecord ? '再玩记录模式（12 张）' : '开 始'}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>`;
        btnRec.addEventListener('click', () => startGame('record'));
        startActions.appendChild(btnRec);
        if (hasRecord) {
          const btnCh = document.createElement('button');
          btnCh.className = 'btn primary';
          btnCh.innerHTML = '🏆 挑战 · 30 张 · 3 分钟';
          btnCh.addEventListener('click', () => startGame('challenge'));
          startActions.appendChild(btnCh);
        }
      }

      function renderWinOverlay(remainSec) {
        winActions.innerHTML = '';
        if (state.mode === 'challenge') {
          const isNew = LS.challenge.setBest(CHAP_ID, 'challenge', remainSec);
          const best = LS.challenge.getBest(CHAP_ID, 'challenge');
          winTitle.textContent = isNew ? '🏆 新纪录！' : '✨ 全部告诉你啦 ✨';
          winDesc.innerHTML = `15 个秘密，在 <strong>${fmtTime(state.game.TIME_LIMIT - remainSec)}</strong> 内全部记住。<br/>剩余时间 <strong>${fmtTime(remainSec)}</strong> 作为这次的分数。<br/>历史最佳剩余：${fmtTime(best)}`;
          const again = document.createElement('button');
          again.className = 'btn primary'; again.textContent = '再 挑 战';
          again.addEventListener('click', () => startGame('challenge'));
          winActions.appendChild(again);
          const back = document.createElement('button');
          back.className = 'btn'; back.textContent = '返 回';
          back.addEventListener('click', () => { winOver.classList.remove('show'); renderStartOverlay(); startOver.classList.add('show'); });
          winActions.appendChild(back);
          const next = document.createElement('button');
          next.className = 'btn'; next.textContent = '继续旅程';
          next.addEventListener('click', () => emit('chapter:complete', { id: CHAP_ID }));
          winActions.appendChild(next);
        } else {
          winTitle.textContent = '✨ 这 6 个秘密告诉你啦 ✨';
          winDesc.innerHTML = `用时 <strong>${fmtTime(state.game.TIME_LIMIT - remainSec)}</strong>。<br/>还有更多优点藏在心里 —— 要不要去<strong>挑战 30 张 · 3 分钟</strong>？`;
          const btnCh = document.createElement('button');
          btnCh.className = 'btn primary';
          btnCh.innerHTML = '🏆 挑战 30 张';
          btnCh.addEventListener('click', () => startGame('challenge'));
          winActions.appendChild(btnCh);
          const btnNext = document.createElement('button');
          btnNext.className = 'btn'; btnNext.textContent = '继续旅程';
          btnNext.addEventListener('click', () => emit('chapter:complete', { id: CHAP_ID }));
          winActions.appendChild(btnNext);
        }
      }

      function renderLoseOverlay() {
        loseActions.innerHTML = '';
        if (state.mode === 'challenge') {
          loseDesc.innerHTML = '三分钟确实紧迫。<br/>要不要再来一次？或先回去休整。';
          const retry = document.createElement('button');
          retry.className = 'btn primary'; retry.textContent = '再 挑 战';
          retry.addEventListener('click', () => startGame('challenge'));
          loseActions.appendChild(retry);
          const back = document.createElement('button');
          back.className = 'btn'; back.textContent = '返 回';
          back.addEventListener('click', () => { loseOver.classList.remove('show'); renderStartOverlay(); startOver.classList.add('show'); });
          loseActions.appendChild(back);
        } else {
          loseDesc.innerHTML = '有些秘密，需要更耐心地去记。<br/>反正我有一辈子可以讲给你听。';
          const retry = document.createElement('button');
          retry.className = 'btn'; retry.textContent = '重新开始';
          retry.addEventListener('click', () => startGame('record'));
          loseActions.appendChild(retry);
        }
      }

      function startGame(mode) {
        state.mode = mode;
        const pairs     = mode === 'challenge' ? 15  : 6;
        const timeLimit = mode === 'challenge' ? 180 : 300;

        startOver.classList.remove('show');
        loseOver.classList.remove('show');
        winOver.classList.remove('show');

        remainLbl.textContent = '剩余时间';

        const chosen = pickTraits(pairs);
        renderSlots(chosen);

        if (state.game) state.game.stop();

        state.game = LS.games.secretMatch.start({
          cardArea,
          fxCanvas,
          traits: chosen,
          pairs,
          timeLimit,
          onTick:        (s) => setRemain(s),
          onMatch:       (word) => { beatHeart(); },
          onMatchArrive: (word) => { fillSlot(word); },
          getSlotCenter,
          onWin:  (remainSec) => {
            LS.challenge.markDone(CHAP_ID);
            renderWinOverlay(remainSec);
            setTimeout(() => winOver.classList.add('show'), 300);
          },
          onLose: () => {
            renderLoseOverlay();
            setTimeout(() => loseOver.classList.add('show'), 300);
          },
        });
      }

      renderStartOverlay();

      return state;
    },

    unmount(state) {
      if (state.game) state.game.stop();
      state.cleanups.forEach((fn) => fn());
    },
  };
})();

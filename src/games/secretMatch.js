/* ========================================================
   games/secretMatch.js — 《可以说的秘密》记忆配对
   - 支持 6 对 / 15 对（由 opts.pairs 决定）
   - 卡牌散落 + 可拖动 + 3D 翻转
   - 匹配：烟花 → 光束沿贝塞尔曲线飞到右栏 → 化成词语
   ========================================================= */
(function () {
  const LS = window.LoveStory;
  const { rand, clamp, addListener } = LS.utils;

  LS.games.secretMatch = {
    /**
     * @param {object} opts
     *   cardArea          - 卡牌容器（绝对定位铺满）
     *   fxCanvas          - 粒子特效 canvas
   *   traits            - [{ word, color }]（长度 >= pairs）
   *   pairs             - 本局对数（默认 6）
   *   timeLimit         - 倒计时秒数（默认 300，即 5 分钟）
   *   onTick(remainSec)
   *   onMatch(word)
   *   onMatchArrive(word)
   *   getSlotCenter(word) => { x, y }（fxCanvas 坐标系下）
   *   onWin(remainSec)  onLose()
   */
    start(opts) {
      const {
        cardArea, fxCanvas, traits,
        onTick, onMatch, onMatchArrive, getSlotCenter,
        onWin, onLose,
      } = opts;

      const PAIRS         = Math.max(1, Math.min(opts.pairs || 6, traits.length));
      const TOTAL_CARDS   = PAIRS * 2;
      const TIME_LIMIT    = Math.max(10, opts.timeLimit || 300); // 秒
      const MISMATCH_DELAY = 900;
      const DRAG_THRESHOLD = 5;

      // 卡牌网格：12 张 = 4×3；30 张 = 6×5；其它按比例
      const gridPick = ({
        12: [4, 3],
        30: [6, 5],
      })[TOTAL_CARDS];
      const SCATTER_COLS = gridPick ? gridPick[0] : Math.ceil(Math.sqrt(TOTAL_CARDS * 1.6));
      const SCATTER_ROWS = gridPick ? gridPick[1] : Math.ceil(TOTAL_CARDS / SCATTER_COLS);

      // 从 traits 里随机抽 PAIRS 个，构建并打乱 deck
      const pool = [...traits];
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      const chosen = pool.slice(0, PAIRS);
      const deck = [];
      chosen.forEach((t) => { deck.push({ ...t }); deck.push({ ...t }); });
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }

      const state = {
        cleanups: [],
        running: true,
        ended: false,
        locked: false,
        firstCard: null,
        remain: TIME_LIMIT,
        startTs: performance.now(),
        matched: 0,
        rafId: 0,
        particles: [],
        swarms: [],
        zTop: 20,
        timerId: 0,
      };

      // ============ 散落布局 ============
      function getAreaSize() {
        const r = cardArea.getBoundingClientRect();
        return {
          w: r.width  || cardArea.clientWidth  || window.innerWidth,
          h: r.height || cardArea.clientHeight || window.innerHeight,
        };
      }

      function scatterLayout() {
        const { w: W, h: H } = getAreaSize();

        // 严格避开右侧秘密面板：面板 width 240 + right 18 = 258，加 card_half(40) + 缓冲
        const isNarrow = W <= 900;
        const isTiny   = W <= 600;
        const panelReserve = isTiny ? 200 : (isNarrow ? 240 : 320);
        const marginT = 96;
        const marginB = 84;
        const marginL = 40;
        const marginR = panelReserve;

        const usableW = Math.max(240, W - marginL - marginR);
        const usableH = Math.max(240, H - marginT - marginB);
        const cellW = usableW / SCATTER_COLS;
        const cellH = usableH / SCATTER_ROWS;

        const positions = [];
        for (let r = 0; r < SCATTER_ROWS; r++) {
          for (let c = 0; c < SCATTER_COLS; c++) {
            if (positions.length >= TOTAL_CARDS) break;
            const baseX = marginL + c * cellW + cellW / 2;
            const baseY = marginT + r * cellH + cellH / 2;
            const jx = rand(-cellW * 0.2, cellW * 0.2);
            const jy = rand(-cellH * 0.2, cellH * 0.2);
            positions.push({
              cx: Math.round(baseX + jx),
              cy: Math.round(baseY + jy),
              rot: Math.round(rand(-16, 16)),
            });
          }
        }
        // 位置顺序再打乱一次，避免规律感
        for (let i = positions.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [positions[i], positions[j]] = [positions[j], positions[i]];
        }
        return positions;
      }

      // ============ 创建 DOM ============
      cardArea.innerHTML = '';
      const cardEls = [];
      const positions = scatterLayout();

      deck.forEach((item, idx) => {
        const p = positions[idx] || { cx: 120, cy: 120, rot: 0 };
        const card = document.createElement('div');
        card.className = 'card';
        card.dataset.word = item.word;
        card.dataset.idx  = idx;
        card.style.setProperty('--word-color', item.color);
        card.style.setProperty('--cx',  p.cx  + 'px');
        card.style.setProperty('--cy',  p.cy  + 'px');
        card.style.setProperty('--rot', p.rot + 'deg');
        card.style.zIndex = String(5 + (idx % 8));
        card.innerHTML = `
          <div class="card-inner">
            <div class="card-front"><span class="front-heart">♥</span></div>
            <div class="card-back"><span>${item.word}</span></div>
          </div>
        `;
        cardArea.appendChild(card);
        cardEls.push(card);
        attachPointer(card);
      });

      onTick?.(state.remain);

      // ============ 倒计时 ============
      state.timerId = setInterval(() => {
        if (!state.running || state.ended) return;
        state.remain -= 1;
        onTick?.(state.remain);
        if (state.remain <= 0) {
          state.remain = 0;
          state.ended = true;
          setTimeout(() => onLose?.(), 300);
        }
      }, 1000);
      state.cleanups.push(() => clearInterval(state.timerId));

      // ============ 指针（拖动 + 点击） ============
      function bringToFront(card) {
        state.zTop += 1;
        card.style.zIndex = String(state.zTop);
      }

      function attachPointer(card) {
        let down = false, moved = false;
        let startX = 0, startY = 0, startCX = 0, startCY = 0;
        let pid = -1;

        function onDown(e) {
          if (card.classList.contains('matched') || card.classList.contains('hide')) return;
          e.preventDefault();
          down = true; moved = false; pid = e.pointerId;
          try { card.setPointerCapture(e.pointerId); } catch (_) {}
          startX = e.clientX; startY = e.clientY;
          startCX = parseFloat(card.style.getPropertyValue('--cx')) || 0;
          startCY = parseFloat(card.style.getPropertyValue('--cy')) || 0;
          card.classList.add('dragging');
          bringToFront(card);
        }
        function onMoveEvt(e) {
          if (!down || e.pointerId !== pid) return;
          const dx = e.clientX - startX;
          const dy = e.clientY - startY;
          if (!moved && Math.hypot(dx, dy) > DRAG_THRESHOLD) moved = true;
          if (moved) {
            const rect = cardArea.getBoundingClientRect();
            const nx = clamp(startCX + dx, 24, rect.width  - 24);
            const ny = clamp(startCY + dy, 24, rect.height - 24);
            card.style.setProperty('--cx', nx + 'px');
            card.style.setProperty('--cy', ny + 'px');
          }
        }
        function onUp(e) {
          if (!down || e.pointerId !== pid) return;
          down = false;
          card.classList.remove('dragging');
          try { card.releasePointerCapture(e.pointerId); } catch (_) {}
          if (!moved) handleCardClick(card);
        }
        function onCancel(e) {
          if (!down || e.pointerId !== pid) return;
          down = false;
          card.classList.remove('dragging');
        }

        card.addEventListener('pointerdown',   onDown);
        card.addEventListener('pointermove',   onMoveEvt);
        card.addEventListener('pointerup',     onUp);
        card.addEventListener('pointercancel', onCancel);
        state.cleanups.push(() => {
          card.removeEventListener('pointerdown',   onDown);
          card.removeEventListener('pointermove',   onMoveEvt);
          card.removeEventListener('pointerup',     onUp);
          card.removeEventListener('pointercancel', onCancel);
        });
      }

      // ============ 翻牌 / 匹配判定 ============
      function handleCardClick(card) {
        if (state.ended || state.locked) return;
        if (card.classList.contains('flipped') || card.classList.contains('matched')) return;
        card.classList.add('flipped');

        if (!state.firstCard) {
          state.firstCard = card;
          return;
        }
        if (state.firstCard === card) return;

        const first  = state.firstCard;
        const second = card;
        state.firstCard = null;

        if (first.dataset.word === second.dataset.word) onPairMatched(first, second);
        else                                            onPairMismatched(first, second);
      }

      function onPairMatched(first, second) {
        state.locked = true;
        first.classList.add('matched');
        second.classList.add('matched');
        const word  = first.dataset.word;
        const color = (first.style.getPropertyValue('--word-color') || '').trim() || '#ff6b8e';

        setTimeout(() => {
          state.matched += 1;
          onMatch?.(word);
          burstAndFly(first, second, word, color);
          first.classList.add('burst');
          second.classList.add('burst');
          setTimeout(() => {
            first.classList.add('hide');
            second.classList.add('hide');
            state.locked = false;
            checkEnd();
          }, 560);
        }, 280);
      }

      function onPairMismatched(first, second) {
        state.locked = true;
        first.classList.add('shake');
        second.classList.add('shake');
        setTimeout(() => {
          first.classList.remove('flipped', 'shake');
          second.classList.remove('flipped', 'shake');
          state.locked = false;
          checkEnd();
        }, MISMATCH_DELAY);
      }

      function checkEnd() {
        if (state.matched === PAIRS) {
          state.ended = true;
          setTimeout(() => onWin?.(state.remain), 1600);
        }
      }

      // ==========================================================
      // Canvas 粒子系统
      // ==========================================================
      const ctx = fxCanvas.getContext('2d');

      /** 健壮的 resize：getBoundingClientRect 为 0 时用 parent / viewport 兜底 */
      function resizeCanvas() {
        const r = fxCanvas.getBoundingClientRect();
        const parent = fxCanvas.parentElement;
        const w = r.width  || (parent && parent.clientWidth)  || window.innerWidth;
        const h = r.height || (parent && parent.clientHeight) || window.innerHeight;
        const nw = Math.max(1, Math.round(w));
        const nh = Math.max(1, Math.round(h));
        if (fxCanvas.width !== nw)  fxCanvas.width  = nw;
        if (fxCanvas.height !== nh) fxCanvas.height = nh;
      }

      // 立即 resize 一次；下一帧再 resize（此时布局保证已完成）；此后绑定 observer
      resizeCanvas();
      requestAnimationFrame(resizeCanvas);
      addListener(state, window, 'resize', resizeCanvas);

      // 用 ResizeObserver 实时跟踪父容器尺寸变化（避免 scene 晚布局导致 canvas.width=0）
      let ro = null;
      if (typeof ResizeObserver !== 'undefined') {
        ro = new ResizeObserver(resizeCanvas);
        if (fxCanvas.parentElement) ro.observe(fxCanvas.parentElement);
        state.cleanups.push(() => ro.disconnect());
      }

      function hexToRgb(hex) {
        const h = String(hex || '').trim().replace('#', '');
        if (h.length !== 6) return { r: 255, g: 140, b: 185 };
        return {
          r: parseInt(h.slice(0, 2), 16),
          g: parseInt(h.slice(2, 4), 16),
          b: parseInt(h.slice(4, 6), 16),
        };
      }

      function burstAndFly(card1, card2, word, colorHex) {
        if (fxCanvas.width <= 1 || fxCanvas.height <= 1) resizeCanvas();

        const c = hexToRgb(colorHex);
        const base = (a) => `rgba(${c.r},${c.g},${c.b},${a})`;
        const canvasR = fxCanvas.getBoundingClientRect();

        const posOf = (card) => {
          const r = card.getBoundingClientRect();
          return {
            x: r.left + r.width  / 2 - canvasR.left,
            y: r.top  + r.height / 2 - canvasR.top,
          };
        };

        // 第一阶段：两张卡炸开烟花
        [card1, card2].forEach((card) => {
          const { x, y } = posOf(card);
          for (let i = 0; i < 32; i++) {
            const ang = rand(0, Math.PI * 2);
            const spd = rand(3, 8);
            state.particles.push({
              x, y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - rand(0.3, 1.8),
              life: rand(0.6, 1),
              age: 0,
              size: rand(2.2, 4),
              fade: base,
              gravity: 0.05,
              shrink: true,
            });
          }
          for (let i = 0; i < 14; i++) {
            const ang = rand(0, Math.PI * 2);
            const spd = rand(1, 3.4);
            state.particles.push({
              x, y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              life: rand(0.3, 0.55),
              age: 0,
              size: rand(1.2, 2.4),
              fade: (a) => `rgba(255,255,255,${a})`,
              gravity: 0,
              shrink: true,
            });
          }
        });

        // 第二阶段：光束 —— 480ms 后从两卡中间出发
        const p1 = posOf(card1);
        const p2 = posOf(card2);
        const sx = (p1.x + p2.x) / 2;
        const sy = (p1.y + p2.y) / 2;

        setTimeout(() => {
          // 光束出发时再算一次终点，避免面板布局变化
          const end = (getSlotCenter && getSlotCenter(word)) ||
                      { x: canvasR.width - 120, y: 200 };
          const midX = (sx + end.x) / 2;
          const midY = Math.min(sy, end.y) - Math.max(100, Math.abs(end.x - sx) * 0.25);

          state.swarms.push({
            sx, sy,
            cx: midX, cy: midY,
            ex: end.x, ey: end.y,
            t: 0,
            dur: 0.9,
            c, fade: base,
            word,
            arrived: false,
          });
        }, 480);
      }

      function burstImpact(x, y, c) {
        for (let i = 0; i < 22; i++) {
          const ang = rand(0, Math.PI * 2);
          const spd = rand(1.5, 4);
          state.particles.push({
            x, y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: rand(0.4, 0.7),
            age: 0,
            size: rand(1.3, 2.8),
            fade: (a) => `rgba(${c.r},${c.g},${c.b},${a})`,
            gravity: 0,
            shrink: true,
          });
        }
        for (let i = 0; i < 10; i++) {
          const ang = rand(0, Math.PI * 2);
          const spd = rand(1, 3);
          state.particles.push({
            x, y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: rand(0.3, 0.5),
            age: 0,
            size: rand(1, 2),
            fade: (a) => `rgba(255,255,255,${a})`,
            gravity: 0,
            shrink: true,
          });
        }
      }

      // ============ 渲染循环 ============
      let lastT = performance.now();
      function tick(now) {
        if (!state.running) return;
        const dt = Math.min(0.05, (now - lastT) / 1000);
        lastT = now;

        ctx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        // 粒子
        for (let i = state.particles.length - 1; i >= 0; i--) {
          const p = state.particles[i];
          p.age += dt;
          const ratio = 1 - p.age / p.life;
          if (ratio <= 0) { state.particles.splice(i, 1); continue; }
          p.vx *= 0.965;
          p.vy = p.vy * 0.965 + p.gravity;
          p.x += p.vx;
          p.y += p.vy;
          const r = (p.shrink ? p.size * ratio : p.size) + 0.4;
          ctx.fillStyle = p.fade(ratio);
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
        }

        // 光束
        for (let i = state.swarms.length - 1; i >= 0; i--) {
          const s = state.swarms[i];
          s.t += dt / s.dur;
          if (s.t >= 1) {
            if (!s.arrived) {
              s.arrived = true;
              onMatchArrive?.(s.word);
              burstImpact(s.ex, s.ey, s.c);
            }
            state.swarms.splice(i, 1);
            continue;
          }
          const t = s.t;
          const omt = 1 - t;
          const x = omt * omt * s.sx + 2 * omt * t * s.cx + t * t * s.ex;
          const y = omt * omt * s.sy + 2 * omt * t * s.cy + t * t * s.ey;

          // 拖尾
          for (let k = 0; k < 3; k++) {
            state.particles.push({
              x: x + rand(-2, 2),
              y: y + rand(-2, 2),
              vx: rand(-0.7, 0.7),
              vy: rand(-0.7, 0.7),
              life: rand(0.35, 0.7),
              age: 0,
              size: rand(1.6, 2.8),
              fade: s.fade,
              gravity: 0,
              shrink: true,
            });
          }

          const R = 16;
          const grad = ctx.createRadialGradient(x, y, 0, x, y, R);
          grad.addColorStop(0,   s.fade(1));
          grad.addColorStop(0.5, s.fade(0.55));
          grad.addColorStop(1,   s.fade(0));
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(x, y, R, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = 'rgba(255,255,255,0.9)';
          ctx.beginPath();
          ctx.arc(x, y, 3, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
        state.rafId = requestAnimationFrame(tick);
      }
      state.rafId = requestAnimationFrame(tick);

      return {
        stop() {
          state.running = false;
          state.ended = true;
          cancelAnimationFrame(state.rafId);
          state.cleanups.forEach((fn) => fn());
          state.cleanups.length = 0;
        },
        get TIME_LIMIT() { return TIME_LIMIT; },
        get PAIRS()      { return PAIRS; },
      };
    },
  };
})();

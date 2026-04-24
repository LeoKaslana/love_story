/* ========================================================
   games/catchHearts.js — 小游戏：接爱心（无生命值版）
   - 目标：按顺序接 20 颗（在 config.gameHearts.goal 中修改）
   - 没有生命值；漏掉的心会消失但不扣血
   - 每接到一颗，触发 onCatch(n)（n = 当前是第几颗，1 起计）
     宿主章节负责：弹出图文 + 心电图 + 粉色闪屏
   ========================================================= */
(function () {
  const LS = window.LoveStory;
  const { rand, clamp, addListener } = LS.utils;

  LS.games.catchHearts = {
    /**
     * @param {HTMLElement} stage  游戏舞台
     * @param {object} refs        { onCatch(n), onWin(), onScoreChange(score) }
     */
    start(stage, refs) {
      const GOAL_SCORE = (LS.config.assets.gameHearts && LS.config.assets.gameHearts.goal) || 20;

      const canvas = document.createElement('canvas');
      canvas.className = 'game-canvas';
      stage.appendChild(canvas);
      const ctx = canvas.getContext('2d');

      const state = {
        rafId: 0,
        cleanups: [],
        running: true,
        paused: false,
        score: 0,
        basketX: 0,
        basketDisplayX: 0,
        hearts: [],
        particles: [],
        lastSpawn: 0,
        spawnInterval: 900,
        width: 0, height: 0,
        mouseX: null,
        keyState: { left: false, right: false },
      };

      function resize() {
        canvas.width  = state.width  = stage.clientWidth;
        canvas.height = state.height = stage.clientHeight;
        if (state.basketX === 0) {
          state.basketX = state.width / 2;
          state.basketDisplayX = state.basketX;
        }
      }
      resize();

      addListener(state, stage, 'mousemove', (e) => {
        const rect = stage.getBoundingClientRect();
        state.mouseX = e.clientX - rect.left;
      });
      addListener(state, stage, 'touchmove', (e) => {
        if (!e.touches.length) return;
        const rect = stage.getBoundingClientRect();
        state.mouseX = e.touches[0].clientX - rect.left;
        e.preventDefault();
      }, { passive: false });

      addListener(state, window, 'keydown', (e) => {
        if (e.key === 'ArrowLeft'  || e.key === 'a' || e.key === 'A') state.keyState.left  = true;
        if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') state.keyState.right = true;
      });
      addListener(state, window, 'keyup', (e) => {
        if (e.key === 'ArrowLeft'  || e.key === 'a' || e.key === 'A') state.keyState.left  = false;
        if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') state.keyState.right = false;
      });
      addListener(state, window, 'resize', resize);

      function spawnHeart() {
        state.hearts.push({
          x: rand(40, state.width - 40),
          y: -30,
          vy: rand(2.2, 4.0) + state.score * 0.05,
          vx: rand(-0.6, 0.6),
          size: rand(17, 22),
          rot: 0,
          vr: rand(-0.04, 0.04),
          hue: rand(340, 360), // 粉红色区间的小变化
        });
      }

      function drawHeart(x, y, size, color, glow) {
        ctx.save();
        ctx.translate(x, y);
        if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = 18; }
        ctx.beginPath();
        const s = size / 20;
        ctx.moveTo(0, 6 * s);
        ctx.bezierCurveTo( 12 * s,  -2 * s,   10 * s, -14 * s,   0, -8 * s);
        ctx.bezierCurveTo(-10 * s, -14 * s,  -12 * s,  -2 * s,   0,  6 * s);
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
        ctx.restore();
      }

      function drawBasket() {
        const x = state.basketDisplayX;
        const y = state.height - 60;
        ctx.save();
        ctx.translate(x, y);

        // 篮子主体
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.strokeStyle = 'rgba(255,200,220,0.9)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-48, -20);
        ctx.lineTo( 48, -20);
        ctx.lineTo( 36,  22);
        ctx.lineTo(-36,  22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255,200,220,0.4)';
        ctx.lineWidth = 1;
        for (let i = -3; i <= 3; i++) {
          const x1 = i * 12 - 4;
          ctx.beginPath();
          ctx.moveTo(x1, -18);
          ctx.lineTo(x1 + 6, 20);
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(255,220,230,1)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-50, -20); ctx.lineTo( 50, -20); ctx.stroke();

        ctx.strokeStyle = 'rgba(255,200,220,0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -20, 36, Math.PI, 0, false);
        ctx.stroke();
        ctx.restore();
      }

      function burstAt(x, y, color) {
        for (let i = 0; i < 14; i++) {
          state.particles.push({
            x, y,
            vx: rand(-3, 3),
            vy: rand(-4, -1),
            life: 1,
            color,
            size: rand(2, 4),
          });
        }
      }

      function step(dt) {
        // 篮子控制
        if (state.mouseX != null) state.basketX = state.mouseX;
        if (state.keyState.left)  state.basketX -= 6 * dt * 60 / 1000;
        if (state.keyState.right) state.basketX += 6 * dt * 60 / 1000;
        state.basketX = clamp(state.basketX, 60, state.width - 60);
        state.basketDisplayX += (state.basketX - state.basketDisplayX) * 0.2;

        // 生成爱心
        state.lastSpawn += dt;
        const interval = Math.max(480, state.spawnInterval - state.score * 18);
        if (state.lastSpawn > interval) {
          state.lastSpawn = 0;
          spawnHeart();
        }

        // 更新爱心
        for (let i = state.hearts.length - 1; i >= 0; i--) {
          const h = state.hearts[i];
          h.x += h.vx; h.y += h.vy; h.rot += h.vr;

          const bx = state.basketDisplayX, by = state.height - 52;
          if (Math.abs(h.x - bx) < 44 && Math.abs(h.y - by) < 20) {
            state.score += 1;
            burstAt(h.x, h.y, '#ff8bab');
            refs.onScoreChange?.(state.score);
            state.hearts.splice(i, 1);

            // ★ 通知宿主：第 N 颗被接住
            refs.onCatch?.(state.score);

            if (state.score >= GOAL_SCORE) {
              state.running = false;
              refs.onWin?.();
              return;
            }
            continue;
          }

          // 漏掉 → 无伤害，静默移除
          if (h.y > state.height + 30) state.hearts.splice(i, 1);
        }

        // 粒子
        for (let i = state.particles.length - 1; i >= 0; i--) {
          const p = state.particles[i];
          p.x += p.vx; p.y += p.vy; p.vy += 0.15; p.life -= 0.02;
          if (p.life <= 0) state.particles.splice(i, 1);
        }
      }

      function draw() {
        ctx.clearRect(0, 0, state.width, state.height);

        state.hearts.forEach((h) => {
          ctx.save();
          ctx.translate(h.x, h.y);
          ctx.rotate(h.rot);
          drawHeart(0, 0, h.size, `hsl(${h.hue}, 80%, 65%)`, 'rgba(255,150,180,0.8)');
          ctx.restore();
        });

        drawBasket();

        state.particles.forEach((p) => {
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.globalAlpha = 1;
      }

      let lastTs = performance.now();
      function loop(ts) {
        const dt = ts - lastTs; lastTs = ts;
        if (state.running && !state.paused) {
          step(dt);
          draw();
        }
        state.rafId = requestAnimationFrame(loop);
      }
      state.rafId = requestAnimationFrame(loop);

      state.stop = () => {
        state.running = false;
        cancelAnimationFrame(state.rafId);
        state.cleanups.forEach((fn) => fn());
        if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
      };
      state.pause     = (p) => { state.paused = !!p; if (!p) lastTs = performance.now(); };
      state.getScore  = () => state.score;
      state.getBasketPos = () => ({ x: state.basketDisplayX, y: state.height - 60 });
      state.GOAL_SCORE = GOAL_SCORE;

      return state;
    },
  };
})();

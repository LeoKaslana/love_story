/* ========================================================
   games/flappyHeart.js — 《让一颗心不再孤单》
   类 Flappy Bird：点击让心扑动，穿过柱子，收集 10 颗心心。
   - 玩家的心初始是"破碎"状态，随得分逐渐补全
   - 每捡一颗心调用 onCatch(n)，宿主负责：词语蜕变 / 闪屏 / 心电图
   ========================================================= */
(function () {
  const LS = window.LoveStory;
  const { rand, clamp, addListener } = LS.utils;

  LS.games.flappyHeart = {
    /**
     * @param {HTMLElement} stage
     * @param {object} refs { onCatch(n), onScoreChange(s), onWin(), onLose(s) }
     */
    start(stage, refs) {
      const mode = refs.mode || 'record';
      const GOAL          = 10;
      const GRAVITY       = 0.55;
      const FLAP_VY       = -9.2;
      const PIPE_SPEED    = 2.6;
      const PIPE_WIDTH    = 76;
      const PIPE_GAP      = 190;
      const PIPE_INTERVAL = 1650; // ms
      const HEART_R       = 22;

      const canvas = document.createElement('canvas');
      canvas.className = 'flappy-canvas';
      stage.appendChild(canvas);
      const ctx = canvas.getContext('2d');

      const state = {
        rafId: 0,
        cleanups: [],
        running: true,
        paused: false,
        started: false,
        ended: false,
        score: 0,
        width: 0, height: 0,
        heartX: 0,
        heartY: 0,
        heartVY: 0,
        heartRot: 0,
        pipes: [],
        particles: [],
        spawnTimer: 0,
        bobT: 0,          // 开始前心悬浮的相位
        GOAL_SCORE: GOAL,
      };

      function resize() {
        canvas.width  = state.width  = stage.clientWidth;
        canvas.height = state.height = stage.clientHeight;
        state.heartX  = Math.round(state.width * 0.3);
        if (!state.started) state.heartY = state.height / 2;
      }
      resize();

      function flap() {
        if (!state.running || state.ended) return;
        if (!state.started) state.started = true;
        state.heartVY = FLAP_VY;
        // 扑动时翅膀粒子
        for (let i = 0; i < 6; i++) {
          state.particles.push({
            x: state.heartX - 10, y: state.heartY + 8,
            vx: rand(-1.2, 0.2), vy: rand(1, 2.2),
            life: 1, size: rand(2, 3.5), color: 'rgba(255,180,210,0.9)',
          });
        }
      }

      addListener(state, stage, 'pointerdown', (e) => {
        // 只在点击舞台本身（非按钮/遮罩）时扑动
        if (e.target.closest('button') || e.target.closest('.game-overlay')) return;
        flap();
      });
      addListener(state, window, 'keydown', (e) => {
        if (e.code === 'Space' || e.code === 'ArrowUp') {
          e.preventDefault();
          flap();
        }
      });
      addListener(state, window, 'resize', resize);

      function spawnPipe() {
        const minY = 80;
        const maxY = state.height - 80 - PIPE_GAP;
        const topH = rand(minY, maxY);   // 上柱子的高度
        state.pipes.push({
          x: state.width + 40,
          topH,
          holeY: topH + PIPE_GAP / 2,    // 缝隙中心 y
          passed: false,
          hasHeart: true,
        });
      }

      function addBurst(x, y, color) {
        for (let i = 0; i < 16; i++) {
          state.particles.push({
            x, y,
            vx: rand(-3, 3),
            vy: rand(-4, 1),
            life: 1, size: rand(2, 4.5),
            color,
          });
        }
      }

      function gameOver() {
        if (state.ended) return;
        state.ended = true;
        state.running = false;
        addBurst(state.heartX, state.heartY, 'rgba(255, 120, 160, 0.9)');
        refs.onLose?.(state.score);
      }

      function tryCatch(pipe) {
        // 经过缝隙中心一定范围就算捡到心心
        const hx = state.heartX, hy = state.heartY;
        const cx = pipe.x + PIPE_WIDTH / 2;
        const cy = pipe.holeY;
        if (pipe.hasHeart && Math.hypot(hx - cx, hy - cy) < HEART_R + 16) {
          pipe.hasHeart = false;
          state.score += 1;
          addBurst(cx, cy, 'rgba(255, 120, 160, 0.9)');
          refs.onScoreChange?.(state.score);
          refs.onCatch?.(state.score);
          if (mode === 'record' && state.score >= GOAL) {
            state.running = false;
            setTimeout(() => refs.onWin?.(), 400);
          }
        }
      }

      function rectCircleCollide(rx, ry, rw, rh, cx, cy, cr) {
        const nx = clamp(cx, rx, rx + rw);
        const ny = clamp(cy, ry, ry + rh);
        return Math.hypot(cx - nx, cy - ny) < cr;
      }

      function step(dt) {
        // 开始前：心在中部轻轻悬浮
        if (!state.started) {
          state.bobT += dt * 0.003;
          state.heartY = state.height / 2 + Math.sin(state.bobT) * 10;
          state.heartRot = Math.sin(state.bobT) * 0.08;
          return;
        }

        // 物理
        state.heartVY += GRAVITY;
        state.heartVY = clamp(state.heartVY, -14, 14);
        state.heartY += state.heartVY;
        state.heartRot = clamp(state.heartVY * 0.06, -0.5, 1.1);

        // 生成柱子
        state.spawnTimer += dt;
        if (state.spawnTimer > PIPE_INTERVAL) {
          state.spawnTimer = 0;
          spawnPipe();
        }

        // 更新柱子 + 碰撞
        for (let i = state.pipes.length - 1; i >= 0; i--) {
          const p = state.pipes[i];
          p.x -= PIPE_SPEED;

          const topRect = { x: p.x, y: 0,              w: PIPE_WIDTH, h: p.topH };
          const botRect = { x: p.x, y: p.topH + PIPE_GAP, w: PIPE_WIDTH, h: state.height - (p.topH + PIPE_GAP) };

          // 撞上下柱 → GG
          if (
            rectCircleCollide(topRect.x, topRect.y, topRect.w, topRect.h, state.heartX, state.heartY, HEART_R * 0.85) ||
            rectCircleCollide(botRect.x, botRect.y, botRect.w, botRect.h, state.heartX, state.heartY, HEART_R * 0.85)
          ) {
            gameOver();
            return;
          }

          tryCatch(p);

          if (p.x + PIPE_WIDTH < -20) state.pipes.splice(i, 1);
        }

        // 上下边界
        if (state.heartY - HEART_R < 0) {
          state.heartY = HEART_R;
          state.heartVY = Math.max(0, state.heartVY);
        }
        if (state.heartY + HEART_R > state.height) {
          gameOver();
          return;
        }

        // 粒子
        for (let i = state.particles.length - 1; i >= 0; i--) {
          const p = state.particles[i];
          p.x += p.vx; p.y += p.vy; p.vy += 0.12; p.life -= 0.02;
          if (p.life <= 0) state.particles.splice(i, 1);
        }
      }

      // ====== 绘制 ======

      function heartPath(size) {
        const s = size / 20;
        ctx.beginPath();
        ctx.moveTo(0,  6 * s);
        ctx.bezierCurveTo( 12 * s, -2 * s,   10 * s, -14 * s,   0, -8 * s);
        ctx.bezierCurveTo(-10 * s, -14 * s, -12 * s,  -2 * s,   0,  6 * s);
        ctx.closePath();
      }

      // 预定义 10 条裂痕（相对心中心的线段）
      const CRACKS = [
        [[-2, -6],  [ 1,  0], [-3,  4]],
        [[ 4, -5],  [ 2, -1], [ 5,  3]],
        [[-6, -2],  [-3,  1], [-5,  5]],
        [[ 0, -3],  [ 2,  2], [ 0,  5]],
        [[ 6,  1],  [ 3,  3], [ 5,  6]],
        [[-5,  3],  [-1,  4], [-4,  7]],
        [[ 2, -7],  [ 4, -4], [ 7, -3]],
        [[-7,  0],  [-9,  2], [-7,  4]],
        [[ 8,  4],  [ 9,  1], [10,  5]],
        [[-1,  7],  [ 1,  8], [ 0, 10]],
      ];

      function drawPlayerHeart() {
        const x = state.heartX, y = state.heartY;
        const progress = state.score / GOAL;  // 0 → 1
        const size = HEART_R * 2;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(state.heartRot);

        // 发光光晕（随进度增强）
        if (progress > 0) {
          ctx.save();
          ctx.globalAlpha = 0.35 + progress * 0.3;
          ctx.shadowColor = `rgba(255, 120, 160, ${0.6 + progress * 0.4})`;
          ctx.shadowBlur = 12 + progress * 24;
          heartPath(size + 4);
          ctx.fillStyle = `rgba(255, 150, 185, ${0.05 + progress * 0.1})`;
          ctx.fill();
          ctx.restore();
        }

        // 心主体（灰 → 粉红）
        const sat  = 15 + progress * 70;
        const light = 72 - progress * 12;
        heartPath(size);
        ctx.fillStyle = `hsl(340, ${sat}%, ${light}%)`;
        ctx.fill();
        ctx.strokeStyle = `hsl(340, ${sat + 10}%, ${light - 20}%)`;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // 高光
        ctx.save();
        heartPath(size);
        ctx.clip();
        ctx.fillStyle = `rgba(255, 255, 255, ${0.18 + progress * 0.15})`;
        ctx.beginPath();
        ctx.ellipse(-4, -4, 6, 3.5, -0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 裂痕（共 10 条，已捡到 N → 画 10 - N 条）
        const cracksLeft = Math.max(0, GOAL - state.score);
        if (cracksLeft > 0) {
          ctx.strokeStyle = 'rgba(50, 20, 35, 0.55)';
          ctx.lineWidth = 1.4;
          ctx.lineCap = 'round';
          for (let i = 0; i < cracksLeft; i++) {
            const c = CRACKS[i];
            ctx.beginPath();
            ctx.moveTo(c[0][0], c[0][1]);
            for (let j = 1; j < c.length; j++) ctx.lineTo(c[j][0], c[j][1]);
            ctx.stroke();
          }
        }

        ctx.restore();
      }

      function drawPipe(p) {
        // 柱身渐变
        const gradTop = ctx.createLinearGradient(p.x, 0, p.x + PIPE_WIDTH, 0);
        gradTop.addColorStop(0,    'rgba(180, 110, 180, 0.85)');
        gradTop.addColorStop(0.5,  'rgba(140,  80, 160, 0.95)');
        gradTop.addColorStop(1,    'rgba(100,  60, 140, 0.85)');

        ctx.fillStyle = gradTop;
        ctx.fillRect(p.x, 0, PIPE_WIDTH, p.topH);
        ctx.fillRect(p.x, p.topH + PIPE_GAP, PIPE_WIDTH, state.height - p.topH - PIPE_GAP);

        // 柱帽
        const capH = 16;
        ctx.fillStyle = 'rgba(220, 160, 210, 0.95)';
        ctx.fillRect(p.x - 4, p.topH - capH,      PIPE_WIDTH + 8, capH);
        ctx.fillRect(p.x - 4, p.topH + PIPE_GAP,  PIPE_WIDTH + 8, capH);

        // 柱子描边
        ctx.strokeStyle = 'rgba(255, 220, 240, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(p.x, 0, PIPE_WIDTH, p.topH);
        ctx.strokeRect(p.x, p.topH + PIPE_GAP, PIPE_WIDTH, state.height - p.topH - PIPE_GAP);

        // 中间漂浮的心心（如果还没捡到）
        if (p.hasHeart) {
          const cx = p.x + PIPE_WIDTH / 2;
          const cy = p.holeY + Math.sin(performance.now() * 0.005 + p.x * 0.01) * 4;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.shadowColor = 'rgba(255, 120, 160, 0.9)';
          ctx.shadowBlur = 18;
          heartPath(26);
          ctx.fillStyle = '#ff6b8e';
          ctx.fill();
          // 亮点
          ctx.shadowBlur = 0;
          ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
          ctx.beginPath();
          ctx.ellipse(-3, -3, 3, 1.8, -0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      function drawParticles() {
        state.particles.forEach((p) => {
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.globalAlpha = 1;
      }

      function draw() {
        ctx.clearRect(0, 0, state.width, state.height);
        state.pipes.forEach(drawPipe);
        drawParticles();
        drawPlayerHeart();
      }

      let lastTs = performance.now();
      function loop(ts) {
        const dt = ts - lastTs; lastTs = ts;
        if (state.running && !state.paused) step(dt);
        draw();
        state.rafId = requestAnimationFrame(loop);
      }
      state.rafId = requestAnimationFrame(loop);

      // ====== 对外 API ======
      state.stop = () => {
        state.running = false;
        cancelAnimationFrame(state.rafId);
        state.cleanups.forEach((fn) => fn());
        if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
      };
      state.pause = (p) => { state.paused = !!p; if (!p) lastTs = performance.now(); };
      state.getScore = () => state.score;
      state.isStarted = () => state.started;
      state.isEnded   = () => state.ended;

      return state;
    },
  };
})();

/* ========================================================
   chapters/meet.js — 章节 1：相遇（拖拽纸飞机）
   已包含：云/山/鸟/花瓣/萤火/透视缩放/机头朝向/爆发粒子/到达不消失
   ========================================================= */
(function () {
  const LS = window.LoveStory;
  const { clamp, addListener, readPoint, emit } = LS.utils;

  const AIRPLANE_SIZE = 180;

  function template() {
    return `
      <section class="scene scene-flight">
        <div class="sky">
          <div class="sun"></div>
          <div class="cloud cloud-1"></div><div class="cloud cloud-2"></div><div class="cloud cloud-3"></div>
          <div class="cloud cloud-4"></div><div class="cloud cloud-5"></div><div class="cloud cloud-6"></div><div class="cloud cloud-7"></div>
          <div class="cloud wisp wisp-1"></div><div class="cloud wisp wisp-2"></div><div class="cloud wisp wisp-3"></div>

          <div class="birds" aria-hidden="true">
            <div class="bird bird-1"><svg viewBox="0 0 20 10"><path d="M1,7 Q4,1 7,7 Q10,1 13,7 M13,7 Q16,1 19,7" fill="none" stroke="#1f2a4d" stroke-width="0.9" stroke-linecap="round"/></svg></div>
            <div class="bird bird-2"><svg viewBox="0 0 20 10"><path d="M1,7 Q4,1 7,7 Q10,1 13,7 M13,7 Q16,1 19,7" fill="none" stroke="#2a3563" stroke-width="0.8" stroke-linecap="round"/></svg></div>
            <div class="bird bird-3"><svg viewBox="0 0 20 10"><path d="M1,7 Q4,1 7,7 Q10,1 13,7 M13,7 Q16,1 19,7" fill="none" stroke="#1f2a4d" stroke-width="0.9" stroke-linecap="round"/></svg></div>
          </div>

          <svg class="mountains" viewBox="0 0 1600 420" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="mtn-back"  x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#c3cbe5" stop-opacity="0.55"/><stop offset="100%" stop-color="#8d99c4" stop-opacity="0.85"/></linearGradient>
              <linearGradient id="mtn-mid"   x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#7d8db8" stop-opacity="0.85"/><stop offset="100%" stop-color="#4b5a8e" stop-opacity="1"/></linearGradient>
              <linearGradient id="mtn-front" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#5a6794" stop-opacity="0.95"/><stop offset="100%" stop-color="#2d3a5e" stop-opacity="1"/></linearGradient>
              <linearGradient id="mtn-mist"  x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#ffffff" stop-opacity="0"/><stop offset="60%" stop-color="#ffe5d0" stop-opacity="0.2"/><stop offset="100%" stop-color="#ffd9c7" stop-opacity="0.35"/></linearGradient>
            </defs>
            <path fill="url(#mtn-back)"  d="M0,210 L150,160 L290,195 L440,140 L600,180 L760,130 L920,180 L1080,150 L1240,185 L1400,155 L1600,180 L1600,420 L0,420 Z"/>
            <path fill="url(#mtn-mid)"   d="M0,290 L160,220 L320,280 L500,170 L680,240 L860,180 L1040,260 L1220,200 L1420,250 L1600,220 L1600,420 L0,420 Z"/>
            <g opacity="0.85" fill="#eef3fb">
              <path d="M486,190 L500,170 L518,200 L504,206 Z"/>
              <path d="M846,200 L860,180 L878,204 L862,210 Z"/>
              <path d="M1206,222 L1220,200 L1238,224 L1222,230 Z"/>
            </g>
            <path fill="url(#mtn-front)" d="M0,360 L200,285 L400,340 L600,245 L800,315 L1000,265 L1200,340 L1400,285 L1600,325 L1600,420 L0,420 Z"/>
            <g opacity="0.8" fill="#f5f9ff">
              <path d="M586,266 L600,245 L616,272 L602,280 Z"/>
              <path d="M986,284 L1000,265 L1016,288 L1002,294 Z"/>
              <path d="M1386,304 L1400,285 L1416,308 L1402,314 Z"/>
            </g>
            <rect x="0" y="310" width="1600" height="110" fill="url(#mtn-mist)"/>
          </svg>
        </div>

        <div class="petals" aria-hidden="true">
          ${Array.from({ length: 16 }, (_, i) => `<span class="petal p${i + 1}"></span>`).join('')}
        </div>

        <div class="stardust"></div>

        <div class="fireflies" aria-hidden="true">
          ${Array.from({ length: 8 }, (_, i) => `<span class="firefly f${i + 1}"></span>`).join('')}
        </div>

        <div class="hint js-hint">
          <div class="hint-title">拖动纸飞机</div>
          <div class="hint-sub">飞向画面中央 · 开始回忆我们的旅程</div>
          <svg class="hint-arrow" viewBox="0 0 200 140" aria-hidden="true">
            <path d="M15,120 Q70,10 175,40" fill="none" stroke="rgba(255,255,255,0.75)" stroke-width="2" stroke-dasharray="4 8" stroke-linecap="round"/>
            <polygon points="175,40 163,30 167,48" fill="rgba(255,255,255,0.85)"/>
          </svg>
        </div>

        <div class="target-zone js-target" aria-hidden="true">
          <div class="target-ring ring-1"></div>
          <div class="target-ring ring-2"></div>
          <div class="target-ring ring-3"></div>
          <div class="target-core"></div>
        </div>

        <div class="airplane js-airplane" role="button" aria-label="拖拽纸飞机">
          <div class="shadow"></div>
          <svg class="airplane-svg" viewBox="-110 -110 220 220" aria-hidden="true">
            <defs>
              <linearGradient id="paperTop"  x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="100%" stop-color="#e5ecf5"/></linearGradient>
              <linearGradient id="paperSide" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#cfd7e3"/><stop offset="100%" stop-color="#9fadc2"/></linearGradient>
              <linearGradient id="paperFold" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f2f5fa"/><stop offset="100%" stop-color="#b8c2d3"/></linearGradient>
              <linearGradient id="shirt"     x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffcf5c"/><stop offset="100%" stop-color="#ff8a3d"/></linearGradient>
            </defs>
            <g class="plane-body">
              <polygon points="90,10 -90,45 -55,-5" fill="url(#paperTop)" stroke="#a8b4c8" stroke-width="0.6" stroke-linejoin="round"/>
              <polygon points="90,10 -55,-5 -90,-45" fill="url(#paperFold)" stroke="#a8b4c8" stroke-width="0.6" stroke-linejoin="round"/>
              <polygon points="90,10 -55,-5 -35,-2" fill="url(#paperSide)" opacity="0.55"/>
              <line x1="90" y1="10" x2="-55" y2="-5" stroke="#9aa8bf" stroke-width="0.7" stroke-linecap="round"/>
              <line x1="-55" y1="-5" x2="-90" y2="45" stroke="#c8d0df" stroke-width="0.5" opacity="0.8"/>
              <line x1="-55" y1="-5" x2="-90" y2="-45" stroke="#c8d0df" stroke-width="0.5" opacity="0.8"/>
            </g>

            <g class="kid" transform="translate(0,-6)">
              <path class="scarf" d="M -6,6 Q -22,6 -36,14 Q -28,18 -18,18 Q -10,20 -6,12 Z" fill="#ff4d6d"/>
              <ellipse class="body-shape" cx="0" cy="2" rx="10" ry="11" fill="url(#shirt)" stroke="#b85a1a" stroke-width="0.4"/>
              <rect x="-6" y="11" width="4.5" height="7" rx="2" fill="#3a6fb8"/>
              <rect x="1.5" y="11" width="4.5" height="7" rx="2" fill="#3a6fb8"/>
              <circle class="head" cx="0" cy="-12" r="9" fill="#ffd7a8" stroke="#d29f6b" stroke-width="0.4"/>
              <path d="M-9,-14 Q-6,-23 0,-22 Q7,-23 9,-14 L9,-10 Q5,-13 0,-13 Q-5,-13 -9,-10 Z" fill="#3b2a1e"/>
              <circle cx="-3" cy="-11" r="1.1" fill="#2a2320"/>
              <circle cx="3" cy="-11" r="1.1" fill="#2a2320"/>
              <circle cx="-5.2" cy="-8" r="1.4" fill="#ff9eb4" opacity="0.7"/>
              <circle cx="5.2" cy="-8" r="1.4" fill="#ff9eb4" opacity="0.7"/>
              <path d="M-2.5,-7 Q0,-4.5 2.5,-7" stroke="#2a2320" stroke-width="1.1" fill="none" stroke-linecap="round"/>
              <g class="arm arm-left">
                <rect x="-2" y="-1" width="5" height="14" rx="2.4" fill="url(#shirt)"/>
                <circle cx="0.5" cy="13" r="2.8" fill="#ffd7a8" stroke="#d29f6b" stroke-width="0.3"/>
              </g>
              <g class="arm arm-right">
                <rect x="-3" y="-1" width="5" height="14" rx="2.4" fill="url(#shirt)"/>
                <circle cx="-0.5" cy="13" r="2.8" fill="#ffd7a8" stroke="#d29f6b" stroke-width="0.3"/>
              </g>
            </g>

            <g class="speed-lines">
              <line x1="-70" y1="-30" x2="-100" y2="-32" stroke="rgba(255,255,255,0.7)"  stroke-width="1.4" stroke-linecap="round"/>
              <line x1="-80" y1="0"   x2="-110" y2="0"   stroke="rgba(255,255,255,0.85)" stroke-width="1.6" stroke-linecap="round"/>
              <line x1="-70" y1="30"  x2="-100" y2="34"  stroke="rgba(255,255,255,0.7)"  stroke-width="1.4" stroke-linecap="round"/>
            </g>
          </svg>
        </div>

        <div class="trail js-trail" aria-hidden="true"></div>

        <div class="scroll-cue js-cue" aria-hidden="true">
          <span>开始回忆</span>
          <div class="scroll-cue-arrow"></div>
        </div>
      </section>
    `;
  }

  LS.chapters.meet = {
    mount(root) {
      root.innerHTML = template();

      const airplane   = root.querySelector('.js-airplane');
      const trailLayer = root.querySelector('.js-trail');
      const hint       = root.querySelector('.js-hint');
      const target     = root.querySelector('.js-target');
      const scrollCue  = root.querySelector('.js-cue');

      const state = {
        rafId: 0,
        cleanups: [],
        target_pos:   { x: 0, y: 0 },
        curr_pos:     { x: 0, y: 0 },
        prev_pos:     { x: 0, y: 0 },
        velocity:     { x: 0, y: 0 },
        isDragging:   false,
        dragOffset:   { x: 0, y: 0 },
        hasArrived:   false,
        hintDismissed: false,
        lastTrailTime: 0,
        heading: -25,
        arrivedTime: 0,
      };
      const HEADING_LERP = 0.25;

      const resetPosition = () => {
        const vw = window.innerWidth, vh = window.innerHeight;
        state.target_pos.x = Math.max(120, vw * 0.14);
        state.target_pos.y = Math.min(vh - 140, vh * 0.80);
        state.curr_pos.x = state.prev_pos.x = state.target_pos.x;
        state.curr_pos.y = state.prev_pos.y = state.target_pos.y;
        state.heading = -25;
        airplane.classList.add('idle');
        render();
      };

      const render = () => {
        const vh = window.innerHeight;
        const t = 1 - clamp(state.curr_pos.y / vh, 0, 1);
        const scale = 0.55 + Math.pow(t, 1.25) * 1.7;
        const half = AIRPLANE_SIZE / 2;
        airplane.style.transform =
          `translate3d(${state.curr_pos.x - half}px, ${state.curr_pos.y - half}px, 0) ` +
          `scale(${scale}) rotate(${state.heading}deg)`;
      };

      const spawnTrail = (x, y) => {
        const now = performance.now();
        if (now - state.lastTrailTime < 28) return;
        state.lastTrailTime = now;
        const dot = document.createElement('div');
        dot.className = 'trail-dot';
        const sp = Math.hypot(state.velocity.x, state.velocity.y) || 1;
        const ox = -state.velocity.x / sp * 18;
        const oy = -state.velocity.y / sp * 18;
        dot.style.left = (x + ox) + 'px';
        dot.style.top  = (y + oy) + 'px';
        const vh = window.innerHeight;
        const s = 0.55 + (1 - clamp(y / vh, 0, 1)) * 1.7;
        dot.style.width = dot.style.height = (6 + s * 4) + 'px';
        trailLayer.appendChild(dot);
        setTimeout(() => dot.remove(), 1200);
      };

      const spawnBurst = (cx, cy) => {
        for (let i = 0; i < 28; i++) {
          const ang = (i / 28) * Math.PI * 2 + Math.random() * 0.1;
          const dist = 70 + Math.random() * 140;
          const d = document.createElement('div');
          d.className = 'trail-dot burst';
          d.style.left = cx + 'px'; d.style.top = cy + 'px';
          d.style.setProperty('--dx', Math.cos(ang) * dist + 'px');
          d.style.setProperty('--dy', Math.sin(ang) * dist + 'px');
          d.style.animationDelay = (Math.random() * 0.08) + 's';
          trailLayer.appendChild(d);
          setTimeout(() => d.remove(), 1700);
        }
        for (let i = 0; i < 14; i++) {
          const ang = Math.random() * Math.PI * 2;
          const dist = 90 + Math.random() * 130;
          const d = document.createElement('div');
          d.className = 'trail-dot burst warm';
          d.style.left = cx + 'px'; d.style.top = cy + 'px';
          d.style.setProperty('--dx', Math.cos(ang) * dist + 'px');
          d.style.setProperty('--dy', Math.sin(ang) * dist + 'px');
          d.style.animationDelay = (Math.random() * 0.15) + 's';
          trailLayer.appendChild(d);
          setTimeout(() => d.remove(), 1900);
        }
      };

      const isInTarget = () => {
        const cx = window.innerWidth / 2, cy = window.innerHeight / 2;
        return Math.hypot(state.curr_pos.x - cx, state.curr_pos.y - cy) < 110;
      };

      const triggerArrival = () => {
        if (state.hasArrived) return;
        state.hasArrived = true;
        state.isDragging = false;
        state.arrivedTime = performance.now();

        const cx = window.innerWidth / 2, cy = window.innerHeight / 2;
        state.target_pos.x = cx; state.target_pos.y = cy;

        airplane.classList.remove('idle');
        airplane.classList.add('arrived');
        target.classList.add('active');

        spawnBurst(cx, cy);
        setTimeout(() => airplane.classList.remove('flying'), 1400);

        // 显示下滑 / 章节切换提示；完成章节上报给 progression
        setTimeout(() => {
          scrollCue.classList.add('show');
          // 告诉进度管理器：章节 1 已完成
          emit('chapter:complete', { id: 'meet' });
        }, 900);
      };

      const onPointerDown = (e) => {
        if (state.hasArrived) return;
        state.isDragging = true;
        airplane.classList.add('grabbing', 'flying');
        airplane.classList.remove('idle');
        const pt = readPoint(e);
        state.dragOffset.x = pt.x - state.curr_pos.x;
        state.dragOffset.y = pt.y - state.curr_pos.y;
        if (!state.hintDismissed) { hint.classList.add('gone'); state.hintDismissed = true; }
        e.preventDefault();
      };
      const onPointerMove = (e) => {
        if (!state.isDragging || state.hasArrived) return;
        const pt = readPoint(e);
        state.target_pos.x = clamp(pt.x - state.dragOffset.x, 40, window.innerWidth  - 40);
        state.target_pos.y = clamp(pt.y - state.dragOffset.y, 40, window.innerHeight - 40);
        e.preventDefault();
      };
      const onPointerUp = () => {
        if (!state.isDragging) return;
        state.isDragging = false;
        airplane.classList.remove('grabbing');
        if (isInTarget()) { triggerArrival(); return; }
        setTimeout(() => {
          if (!state.isDragging && !state.hasArrived) airplane.classList.remove('flying');
        }, 350);
      };

      const loop = () => {
        if (state.hasArrived) {
          const t = (performance.now() - state.arrivedTime) * 0.0018;
          state.target_pos.x = window.innerWidth  / 2 + Math.sin(t * 0.7) * 6;
          state.target_pos.y = window.innerHeight / 2 + Math.sin(t)       * 10;
        }
        const ease = state.isDragging ? 0.28 : (state.hasArrived ? 0.06 : 0.12);
        state.curr_pos.x += (state.target_pos.x - state.curr_pos.x) * ease;
        state.curr_pos.y += (state.target_pos.y - state.curr_pos.y) * ease;

        state.velocity.x = state.curr_pos.x - state.prev_pos.x;
        state.velocity.y = state.curr_pos.y - state.prev_pos.y;
        state.prev_pos.x = state.curr_pos.x;
        state.prev_pos.y = state.curr_pos.y;

        const speed = Math.hypot(state.velocity.x, state.velocity.y);
        if (!state.hasArrived && speed > 0.4) {
          const t = Math.atan2(state.velocity.y, state.velocity.x) * 180 / Math.PI;
          let diff = t - state.heading;
          while (diff >  180) diff -= 360;
          while (diff < -180) diff += 360;
          state.heading += diff * HEADING_LERP;
        }

        render();

        if (!state.hasArrived && speed > 1.5) spawnTrail(state.curr_pos.x, state.curr_pos.y);

        if (!state.hasArrived) {
          const cx = window.innerWidth / 2, cy = window.innerHeight / 2;
          const d = Math.hypot(state.curr_pos.x - cx, state.curr_pos.y - cy);
          target.classList.toggle('active', d < 160);
          if (state.isDragging && d < 80) {
            if (!airplane._hoverStart) airplane._hoverStart = performance.now();
            if (performance.now() - airplane._hoverStart > 500) triggerArrival();
          } else {
            airplane._hoverStart = 0;
          }
        }

        state.rafId = requestAnimationFrame(loop);
      };

      addListener(state, airplane, 'mousedown',  onPointerDown);
      addListener(state, window,   'mousemove',  onPointerMove);
      addListener(state, window,   'mouseup',    onPointerUp);
      addListener(state, airplane, 'touchstart', onPointerDown, { passive: false });
      addListener(state, window,   'touchmove',  onPointerMove, { passive: false });
      addListener(state, window,   'touchend',   onPointerUp);
      addListener(state, window,   'touchcancel', onPointerUp);
      addListener(state, window,   'resize',     () => { if (!state.hasArrived) resetPosition(); });

      resetPosition();
      state.rafId = requestAnimationFrame(loop);
      return state;
    },

    unmount(state) {
      cancelAnimationFrame(state.rafId);
      state.cleanups.forEach((fn) => fn());
    },
  };
})();

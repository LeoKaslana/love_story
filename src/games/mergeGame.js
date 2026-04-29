/* ========================================================
   games/mergeGame.js — 《未来，我们一起！》v2
   修正：
   - 物品直接挂在 scene 下（而非 board 里），规避 board 的
     overflow:hidden + z-index 遮挡，解决"拖不进任务栏"。
   - 新增：针头 / 药丸 / 睡觉 / 健康 合成链
   - 新增：物品 hover tooltip
   - 新增：未来祭坛（远方+家+梦想+健康+2❤ → 未来）
   - 新增：三轮任务线（按分值分组，每轮 +8❤ 物品保留）
   ========================================================= */
(function () {
  const LS = window.LoveStory;
  const { rand, randInt, clamp, addListener } = LS.utils;

  // ==========================================================
  // 物品字典（每个 kind 含分值 / tier / 颜色 / emoji / 中文简介）
  // ==========================================================
  const KINDS = {
    // Tier 1 —— 基础
    book:     { tier: 1, emoji: '📘',  name: '书本',   c: '#6ea8ff', score: 0, desc: '学习，上进，我们一起加油！' },
    bag:      { tier: 1, emoji: '👜',  name: '手提包', c: '#c69463', score: 0, desc: '上班虽辛苦，但赚钱是为了更好的我们。' },
    run:      { tier: 1, emoji: '🏃',  name: '运动',   c: '#73d164', score: 0, desc: '身体是革命的本钱！' },
    gamepad:  { tier: 1, emoji: '🎮',  name: '手柄',   c: '#ff9a5a', score: 0, desc: '忙里偷闲，一起来玩一局？' },
    needle:   { tier: 1, emoji: '💉',  name: '针头',   c: '#b5c9ff', score: 0, desc: '偶尔生病没关系，我陪你打针。' },

    // Tier 2 —— 灰色进阶（两个同类 Tier1 合成）
    book2:    { tier: 2, emoji: '📚',  name: '书堆',   c: '#9a9a9a', score: 1, injectTo: 'cap',    desc: '知识一点一点堆起来。' },
    bag2:     { tier: 2, emoji: '💼',  name: '办公包', c: '#9a9a9a', score: 1, injectTo: 'money',  desc: '踏实上班人。' },
    run2:     { tier: 2, emoji: '🏋️', name: '健身',   c: '#9a9a9a', score: 1, injectTo: 'muscle', desc: '肉肉正悄悄变少。' },
    gamepad2: { tier: 2, emoji: '🕹️', name: '游戏机', c: '#9a9a9a', score: 1, injectTo: 'smile',  desc: '我们的专属乐园。' },
    pill:     { tier: 2, emoji: '💊',  name: '药丸',   c: '#9a9a9a', score: 1, injectTo: 'sleep',  desc: '吃一粒，好好睡一觉。' },

    // Tier 3 —— 彩色（Tier2 + 爱心）
    cap:      { tier: 3, emoji: '🎓',  name: '学士帽', c: '#5ab8ff', score: 3, desc: '毕业那天，我最爱看你笑。' },
    money:    { tier: 3, emoji: '💰',  name: '钱',     c: '#ffd84a', score: 3, desc: '柴米油盐也能开花。' },
    muscle:   { tier: 3, emoji: '💪',  name: '肌肉',   c: '#ff8686', score: 3, desc: '稳稳地，可以牵你走很远。' },
    smile:    { tier: 3, emoji: '😊',  name: '笑脸',   c: '#ffe44d', score: 3, desc: '有你在，笑容就是日常。' },
    sleep:    { tier: 3, emoji: '😴',  name: '睡觉',   c: '#a7c5ff', score: 3, desc: '你的肩膀是最好的枕头。' },

    // Tier 4 —— 组合彩色
    house:    { tier: 4, emoji: '🏠',  name: '家',     c: '#ffa7c8', score: 8, desc: '四面墙围住的是我们。' },
    travel:   { tier: 4, emoji: '✈️', name: '远方',   c: '#81d9ff', score: 8, desc: '下一站，我们一起去。' },
    dream:    { tier: 4, emoji: '🌠',  name: '梦想',   c: '#d5a5ff', score: 8, desc: '你也是我的梦想。' },
    health:   { tier: 4, emoji: '💗',  name: '健康',   c: '#ff9fbf', score: 8, desc: '只希望你平平安安。' },

    // Tier 5 —— 终极（祭坛合成）
    future:   { tier: 5, emoji: '💞',  name: '未来',   c: '#ff6bd6', score: 20, desc: '未来，我们一起！' },
  };

  // 两两合成配方（未来不在此表；通过祭坛按钮）
  const RECIPES = [
    // Tier1 → Tier2
    ['book',    'book',    'book2'],
    ['bag',     'bag',     'bag2'],
    ['run',     'run',     'run2'],
    ['gamepad', 'gamepad', 'gamepad2'],
    ['needle',  'needle',  'pill'],
    // Tier3 → Tier4
    ['money',   'cap',     'house'],
    ['muscle',  'smile',   'travel'],
    ['money',   'smile',   'dream'],
    ['sleep',   'muscle',  'health'],
  ];

  function findRecipe(a, b) {
    for (const [x, y, o] of RECIPES) {
      if ((a === x && b === y) || (a === y && b === x)) return o;
    }
    return null;
  }

  // ==========================================================
  // 三轮任务线（按分值分组）
  // ==========================================================
  //   entries: [{ pts:1|3|8|20, need:N }]   —— 需要提交的物品
  //   heartsGranted：轮次开始时，一次性 +N 爱心
  // ==========================================================
  const ROUNDS = [
    {
      title: '第一天 · 日常的开始',
      desc:  '一点学习、一点工作、一点爱心 —— 先合出 5 件小东西。',
      heartsGranted: 0,
      entries: [
        { pts: 1, need: 3 },
        { pts: 3, need: 2 },
      ],
    },
    {
      title: '又一个春夏秋冬',
      desc:  '多一点梦想，再搭一个家。这一轮，我们要 7 件。',
      heartsGranted: 8,
      entries: [
        { pts: 1, need: 2 },
        { pts: 3, need: 3 },
        { pts: 8, need: 2 },
      ],
    },
    {
      title: '我们的故事，走到这里',
      desc:  '家、远方、梦想、健康 —— 最后一件：💞 未 来。',
      heartsGranted: 8,
      entries: [
        { pts: 8,  need: 3 },
        { pts: 20, need: 1 },
      ],
    },
  ];

  // ==========================================================
  // 颜色工具
  // ==========================================================
  function adjustColor(hex, amount) {
    const h = String(hex || '#aaaaaa').trim().replace('#', '');
    if (h.length !== 6) return 'rgb(170,170,170)';
    let r = parseInt(h.slice(0, 2), 16);
    let g = parseInt(h.slice(2, 4), 16);
    let b = parseInt(h.slice(4, 6), 16);
    r = Math.max(0, Math.min(255, r + amount));
    g = Math.max(0, Math.min(255, g + amount));
    b = Math.max(0, Math.min(255, b + amount));
    return `rgb(${r},${g},${b})`;
  }
  function hexToRgb(hex) {
    const h = String(hex).trim().replace('#', '');
    if (h.length !== 6) return { r: 255, g: 140, b: 185 };
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
    };
  }

  // 一个分值对应哪些 kind
  function kindsOfPoints(pts) {
    return Object.keys(KINDS).filter((k) => KINDS[k].score === pts);
  }

  LS.games.merge = {
    KINDS, RECIPES, ROUNDS,

    start(opts) {
      const {
        scene, fxCanvas, board, taskListEl, taskHeadEl, taskSubEl,
        timeBtn, scoreChipEl, heartChipEl, altarEl,
        tooltipEl,
        onScore, onHearts, onMerges, onTokens, onRound,
        onRoundComplete,
        onAllDone,
        onChallengeTick,     // (sec) => void
        onChallengeEnd,      // (score) => void
      } = opts;

      const mode = opts.mode || 'record';
      const CHALLENGE_TIME = opts.challengeTimeLimit || 180; // 秒
      const MERGE_DURATION = 1500;
      const DRAG_THRESHOLD = 4;

      const state = {
        mode,
        running: true,
        ended: false,
        roundIdx: 0,
        roundInProgress: true,
        items: [],
        score: 0,
        hearts: mode === 'challenge' ? 12 : 6,
        mergesSoFar: 0,
        tokens: mode === 'challenge' ? 4 : 2,
        particles: [],
        swarms: [],
        cleanups: [],
        rafId: 0,
        progress: null,
        taskProgress: {},
        taskSlots: {},
        remain: CHALLENGE_TIME,
        timerId: 0,
      };

      const ctx = fxCanvas.getContext('2d');

      // ========================================================
      // canvas 尺寸
      // ========================================================
      function resizeCanvas() {
        const r = fxCanvas.getBoundingClientRect();
        const parent = fxCanvas.parentElement;
        const w = r.width  || (parent && parent.clientWidth)  || window.innerWidth;
        const h = r.height || (parent && parent.clientHeight) || window.innerHeight;
        const nw = Math.max(1, Math.round(w));
        const nh = Math.max(1, Math.round(h));
        if (fxCanvas.width  !== nw) fxCanvas.width  = nw;
        if (fxCanvas.height !== nh) fxCanvas.height = nh;
      }
      resizeCanvas();
      requestAnimationFrame(resizeCanvas);
      addListener(state, window, 'resize', resizeCanvas);
      if (typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(resizeCanvas);
        if (fxCanvas.parentElement) ro.observe(fxCanvas.parentElement);
        state.cleanups.push(() => ro.disconnect());
      }

      // ========================================================
      // HUD
      // ========================================================
      function syncHud() {
        onScore?.(state.score);
        onHearts?.(state.hearts);
        onMerges?.(state.mergesSoFar);
        onTokens?.(state.tokens);
        onRound?.(state.roundIdx + 1, ROUNDS.length);
      }

      function bumpHeartChip() {
        if (!heartChipEl) return;
        heartChipEl.classList.remove('bump');
        void heartChipEl.offsetWidth;
        heartChipEl.classList.add('bump');
      }

      // ========================================================
      // 坐标工具 —— 全部以 scene 为坐标系，canvas inset:0 同步
      // ========================================================
      function sceneSize() {
        const r = scene.getBoundingClientRect();
        return {
          w: r.width  || scene.clientWidth  || window.innerWidth,
          h: r.height || scene.clientHeight || window.innerHeight,
          left: r.left, top: r.top,
        };
      }
      function boardArea(padding = 56) {
        const sR = scene.getBoundingClientRect();
        const bR = board.getBoundingClientRect();
        return {
          x1: (bR.left  - sR.left) + padding,
          y1: (bR.top   - sR.top)  + padding,
          x2: (bR.right - sR.left) - padding,
          y2: (bR.bottom- sR.top)  - padding,
        };
      }
      function randPoint() {
        const a = boardArea();
        return {
          x: rand(a.x1, Math.max(a.x1 + 1, a.x2)),
          y: rand(a.y1, Math.max(a.y1 + 1, a.y2)),
        };
      }

      // ========================================================
      // 任务栏
      // ========================================================
      function renderRound() {
        taskListEl.innerHTML = '';
        state.taskProgress = {};
        state.taskSlots = {};

        if (mode === 'challenge') {
          taskHeadEl.innerHTML = `<span class="r-num">挑战</span> · 3 分钟 · 自由提交`;
          taskSubEl.textContent = '任何分值都能提交，合成得越多分越多！';
          // 4 个槽：1/3/8/20 分
          const PTS = [1, 3, 8, 20];
          PTS.forEach((pts) => {
            state.taskProgress[pts] = { need: Infinity, done: 0, unlimited: true };
            const slot = document.createElement('div');
            slot.className = 'task-slot';
            slot.dataset.pts = String(pts);
            const kinds = kindsOfPoints(pts);
            const sampleColor = KINDS[kinds[0]]?.c || '#ff9cc9';
            slot.style.setProperty('--c', sampleColor);
            slot.innerHTML = `
              <div class="slot-mix">${kinds.map((k) => KINDS[k].emoji).join('  ')}</div>
              <div class="slot-count"><span class="cur">0</span><span class="mx">&nbsp;件</span></div>
              <div class="slot-info">
                <div class="slot-name"><span class="pt">${pts}分</span>物品</div>
              </div>
              <div class="slot-bar"><i style="width:100%;"></i></div>
            `;
            taskListEl.appendChild(slot);
            state.taskSlots[pts] = slot;
          });
          return;
        }

        const R = ROUNDS[state.roundIdx];
        if (!R) return;
        taskHeadEl.innerHTML = `<span class="r-num">第 ${state.roundIdx + 1} 轮</span> · ${R.title}`;
        taskSubEl.textContent = R.desc;
        R.entries.forEach((e) => {
          state.taskProgress[e.pts] = { need: e.need, done: 0 };
          const slot = document.createElement('div');
          slot.className = 'task-slot';
          slot.dataset.pts = String(e.pts);
          const kinds = kindsOfPoints(e.pts);
          const sampleColor = KINDS[kinds[0]]?.c || '#ff9cc9';
          slot.style.setProperty('--c', sampleColor);
          slot.innerHTML = `
            <div class="slot-mix">${kinds.map((k) => KINDS[k].emoji).join('  ')}</div>
            <div class="slot-count"><span class="cur">0</span>/<span class="mx">${e.need}</span></div>
            <div class="slot-info">
              <div class="slot-name">任意 <span class="pt">${e.pts}分</span>物品</div>
            </div>
            <div class="slot-bar"><i></i></div>
          `;
          taskListEl.appendChild(slot);
          state.taskSlots[e.pts] = slot;
        });
      }
      function updateSlotUI(pts) {
        const p = state.taskProgress[pts];
        const slot = state.taskSlots[pts];
        if (!p || !slot) return;
        slot.querySelector('.cur').textContent = p.done;
        if (!p.unlimited) {
          slot.querySelector('.slot-bar i').style.width = Math.min(100, (p.done / p.need) * 100) + '%';
          if (p.done >= p.need) slot.classList.add('done');
        }
      }
      function allRoundTasksDone() {
        if (mode === 'challenge') return false;
        return Object.values(state.taskProgress).every((p) => p.done >= p.need);
      }

      // ========================================================
      // Tooltip
      // ========================================================
      let tooltipTarget = null;
      function showTooltip(item, clientX, clientY) {
        const info = KINDS[item.kind];
        if (!info) return;
        tooltipTarget = item;
        tooltipEl.innerHTML = `<span class="ttl">${info.emoji} ${info.name}</span><span class="desc">${info.desc || ''}</span>`;
        const sR = scene.getBoundingClientRect();
        const x = clientX - sR.left + 14;
        const y = clientY - sR.top  - 20;
        tooltipEl.style.left = Math.max(8, Math.min(sR.width - 240, x)) + 'px';
        tooltipEl.style.top  = Math.max(8, y - 40) + 'px';
        tooltipEl.classList.add('show');
      }
      function hideTooltip(item) {
        if (item && item !== tooltipTarget) return;
        tooltipTarget = null;
        tooltipEl.classList.remove('show');
      }

      // ========================================================
      // 物品创建 / 移除
      // ========================================================
      function createItem(kind, sceneX, sceneY) {
        const info = KINDS[kind];
        if (!info) return null;

        const el = document.createElement('div');
        el.className = 'merge-item spawn';
        el.dataset.kind = kind;
        el.dataset.tier = String(info.tier);
        el.style.setProperty('--mx', sceneX + 'px');
        el.style.setProperty('--my', sceneY + 'px');
        el.style.setProperty('--c',       info.c);
        el.style.setProperty('--c-light', adjustColor(info.c,  70));
        el.style.setProperty('--c-dark',  adjustColor(info.c, -70));

        const heartBtnHTML = info.tier === 2
          ? `<button class="heart-btn" data-heart type="button" title="注入爱心">💖</button>`
          : '';

        el.innerHTML = `
          <div class="disc">${info.emoji}</div>
          <div class="tier-badge">${info.tier}</div>
          ${heartBtnHTML}
        `;
        scene.appendChild(el);   // —— 挂到 scene，而非 board

        const item = { kind, el, x: sceneX, y: sceneY };
        state.items.push(item);
        attachPointer(item);

        if (info.tier === 2) {
          const btn = el.querySelector('[data-heart]');
          btn.addEventListener('pointerdown', (e) => e.stopPropagation());
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            tryInject(item);
          });
        }

        setTimeout(() => el.classList.remove('spawn'), 680);
        return item;
      }

      function removeItem(item, withAnim) {
        const idx = state.items.indexOf(item);
        if (idx !== -1) state.items.splice(idx, 1);
        if (item === tooltipTarget) hideTooltip(item);
        if (!withAnim) { item.el.remove(); return; }
        item.el.classList.add('vanish');
        setTimeout(() => item.el.remove(), 440);
      }

      function pulseText(item, text) {
        const t = document.createElement('div');
        t.className = 'merge-pulse-text';
        t.textContent = text;
        item.el.appendChild(t);
        setTimeout(() => t.remove(), 1300);
      }

      // ========================================================
      // 合成计数
      // ========================================================
      function bumpMergeCount() {
        state.mergesSoFar += 1;
        if (state.mergesSoFar >= 3) {
          state.mergesSoFar = 0;
          state.tokens += 1;
        }
        syncHud();
      }

      // ========================================================
      // Tier2 + 爱心 → Tier3
      // ========================================================
      function tryInject(item) {
        if (state.ended) return;
        if (state.hearts <= 0) { pulseText(item, '需要 ❤'); return; }
        const info = KINDS[item.kind];
        if (!info || !info.injectTo) return;
        state.hearts -= 1;
        const outKind = info.injectTo;
        const { x, y } = item;
        burstAt(x, y, KINDS[outKind].c);
        removeItem(item, false);
        createItem(outKind, x, y);
        bumpMergeCount();
        updateAltar();
      }

      // ========================================================
      // 时间碎片
      // ========================================================
      function useTimeToken() {
        if (state.ended || state.tokens <= 0) return;
        state.tokens -= 1;
        const n = randInt(3, 6);
        const pool = ['book', 'bag', 'run', 'gamepad', 'needle'];
        for (let i = 0; i < n; i++) {
          const p = randPoint();
          const k = pool[Math.floor(Math.random() * pool.length)];
          createItem(k, p.x, p.y);
        }
        state.hearts += 1;
        bumpHeartChip();
        const btnR = timeBtn.getBoundingClientRect();
        const cR   = fxCanvas.getBoundingClientRect();
        burstAtCanvasCoord(btnR.left + btnR.width / 2 - cR.left, btnR.top + btnR.height / 2 - cR.top, '#ffd35a');
        syncHud();
      }
      addListener(state, timeBtn, 'click', useTimeToken);

      // ========================================================
      // 拖拽
      // ========================================================
      function attachPointer(item) {
        const el = item.el;
        let down = false, moved = false;
        let startX = 0, startY = 0, startCX = 0, startCY = 0;
        let pid = -1;

        function onDown(e) {
          if (state.ended) return;
          if (e.target.closest('[data-heart]')) return;
          if (e.button !== undefined && e.button !== 0) return;
          e.preventDefault();
          down = true; moved = false; pid = e.pointerId;
          try { el.setPointerCapture(e.pointerId); } catch (_) {}
          startX = e.clientX; startY = e.clientY;
          startCX = item.x; startCY = item.y;
          el.classList.add('dragging');
          hideTooltip(item);
        }
        function onMove(e) {
          if (!down || e.pointerId !== pid) return;
          const dx = e.clientX - startX;
          const dy = e.clientY - startY;
          if (!moved && Math.hypot(dx, dy) > DRAG_THRESHOLD) moved = true;
          if (!moved) return;
          const { w, h } = sceneSize();
          const nx = clamp(startCX + dx, 40, w - 40);
          const ny = clamp(startCY + dy, 80, h - 40);
          item.x = nx; item.y = ny;
          el.style.setProperty('--mx', nx + 'px');
          el.style.setProperty('--my', ny + 'px');
          detectHover(item, e.clientX, e.clientY);
        }
        function onUp(e) {
          if (!down || e.pointerId !== pid) return;
          down = false;
          el.classList.remove('dragging');
          clearHover();
          try { el.releasePointerCapture(e.pointerId); } catch (_) {}
          if (!moved) return;

          // 落在任务槽？
          const slotPts = getTaskSlotUnderPoint(e.clientX, e.clientY);
          if (slotPts !== null) {
            trySubmit(item, slotPts);
            return;
          }
          // 与其他物品合成？
          const other = getMergePartner(item);
          if (other) startMergeProgress(item, other);
        }
        function onCancel() {
          if (!down) return;
          down = false;
          el.classList.remove('dragging');
          clearHover();
        }
        function onEnter(e) {
          if (down) return;
          showTooltip(item, e.clientX, e.clientY);
        }
        function onLeave() { hideTooltip(item); }

        el.addEventListener('pointerdown',   onDown);
        el.addEventListener('pointermove',   onMove);
        el.addEventListener('pointerup',     onUp);
        el.addEventListener('pointercancel', onCancel);
        el.addEventListener('pointerenter',  onEnter);
        el.addEventListener('pointerleave',  onLeave);
      }

      function detectHover(dragItem, clientX, clientY) {
        const slotPts = getTaskSlotUnderPoint(clientX, clientY);
        Object.entries(state.taskSlots).forEach(([pts, el]) => {
          const match = slotPts !== null && Number(pts) === slotPts &&
                        KINDS[dragItem.kind].score === Number(pts) &&
                        state.taskProgress[pts].done < state.taskProgress[pts].need;
          el.classList.toggle('drop-target', match);
        });

        let hover = null;
        for (const it of state.items) {
          if (it === dragItem) continue;
          const d = Math.hypot(it.x - dragItem.x, it.y - dragItem.y);
          if (d < 58 && findRecipe(dragItem.kind, it.kind)) { hover = it; break; }
        }
        state.items.forEach((it) => it.el.classList.toggle('over-target', it === hover));
      }
      function clearHover() {
        Object.values(state.taskSlots).forEach((el) => el.classList.remove('drop-target'));
        state.items.forEach((it) => it.el.classList.remove('over-target'));
      }

      function getTaskSlotUnderPoint(px, py) {
        for (const [pts, el] of Object.entries(state.taskSlots)) {
          const r = el.getBoundingClientRect();
          if (px >= r.left && px <= r.right && py >= r.top && py <= r.bottom) return Number(pts);
        }
        return null;
      }
      function getMergePartner(dragItem) {
        let found = null, minD = 64;
        for (const it of state.items) {
          if (it === dragItem) continue;
          if (it.el.classList.contains('vanish')) continue;
          const d = Math.hypot(it.x - dragItem.x, it.y - dragItem.y);
          if (d < minD && findRecipe(dragItem.kind, it.kind)) {
            found = it; minD = d;
          }
        }
        return found;
      }

      // ========================================================
      // 合成进度条
      // ========================================================
      function startMergeProgress(a, b) {
        const outKind = findRecipe(a.kind, b.kind);
        if (!outKind) return;
        cancelProgress();

        const barEl = document.createElement('div');
        barEl.className = 'merge-progress';
        const fillEl = document.createElement('div');
        fillEl.className = 'fill';
        barEl.appendChild(fillEl);
        const midX = (a.x + b.x) / 2;
        const midY = Math.max(20, (a.y + b.y) / 2 - 56);
        barEl.style.setProperty('--px', midX + 'px');
        barEl.style.setProperty('--py', midY + 'px');
        scene.appendChild(barEl);

        const prog = { barEl, fillEl, a, b, outKind, startT: performance.now(), canceled: false, raf: 0 };
        state.progress = prog;

        function tick() {
          if (!state.running || prog.canceled) return;
          if (!state.items.includes(a) || !state.items.includes(b)) { cancelProgress(); return; }
          const t = (performance.now() - prog.startT) / MERGE_DURATION;
          fillEl.style.width = (Math.min(1, t) * 100) + '%';
          if (t >= 1) doMerge(a, b, outKind);
          else prog.raf = requestAnimationFrame(tick);
        }
        prog.raf = requestAnimationFrame(tick);
      }
      function cancelProgress() {
        if (!state.progress) return;
        state.progress.canceled = true;
        if (state.progress.raf) cancelAnimationFrame(state.progress.raf);
        state.progress.barEl.remove();
        state.progress = null;
      }
      function doMerge(a, b, outKind) {
        if (state.progress) { state.progress.barEl.remove(); state.progress = null; }
        if (!state.items.includes(a) || !state.items.includes(b)) return;
        const midX = (a.x + b.x) / 2;
        const midY = (a.y + b.y) / 2;
        burstAt(midX, midY, KINDS[outKind].c);
        removeItem(a, true);
        removeItem(b, true);
        setTimeout(() => {
          if (!state.running) return;
          createItem(outKind, midX, midY);
          bumpMergeCount();
          updateAltar();
        }, 320);
      }

      // ========================================================
      // 提交
      // ========================================================
      function trySubmit(item, slotPts) {
        const info = KINDS[item.kind];
        if (!info || info.score !== slotPts) {
          pulseText(item, '不是' + slotPts + '分物品');
          return;
        }
        const prog = state.taskProgress[slotPts];
        if (!prog) { pulseText(item, '无效槽位'); return; }
        if (!prog.unlimited && prog.done >= prog.need) {
          pulseText(item, '这一格已满');
          return;
        }

        const slot = state.taskSlots[slotPts];
        const cR   = fxCanvas.getBoundingClientRect();
        const sR   = scene.getBoundingClientRect();
        const startX = item.x + (sR.left - cR.left);
        const startY = item.y + (sR.top  - cR.top);
        const chipR = (scoreChipEl || slot).getBoundingClientRect();
        const endX  = chipR.left + chipR.width  / 2 - cR.left;
        const endY  = chipR.top  + chipR.height / 2 - cR.top;

        slot.classList.add('drop-target');
        setTimeout(() => slot.classList.remove('drop-target'), 600);

        removeItem(item, true);
        const points = info.score;

        spawnFlyToScore(startX, startY, endX, endY, info.c, () => {
          state.score += points;
          prog.done += 1;
          updateSlotUI(slotPts);
          syncHud();
          if (scoreChipEl) {
            scoreChipEl.classList.remove('bump');
            void scoreChipEl.offsetWidth;
            scoreChipEl.classList.add('bump');
          }
          checkRound();
        });
      }

      function checkRound() {
        if (state.ended) return;
        if (!allRoundTasksDone()) return;
        // 当前轮完成
        const idx = state.roundIdx;
        const isFinal = idx === ROUNDS.length - 1;
        state.roundInProgress = false;
        setTimeout(() => onRoundComplete?.(idx, isFinal), 800);
      }

      // 外层确认下一轮后，调用此控制器
      function advanceRound() {
        if (state.roundIdx >= ROUNDS.length - 1) {
          state.ended = true;
          onAllDone?.();
          return;
        }
        state.roundIdx += 1;
        const R = ROUNDS[state.roundIdx];
        state.hearts += R.heartsGranted;
        bumpHeartChip();
        state.roundInProgress = true;
        renderRound();
        syncHud();
        updateAltar();
      }

      // ========================================================
      // 未来祭坛
      // ========================================================
      const FUTURE_REQ = ['travel', 'house', 'dream', 'health'];
      const FUTURE_HEART_COST = 2;

      function updateAltar() {
        if (!altarEl) return;
        const need = altarEl.querySelector('.need');
        if (need) {
          need.innerHTML = FUTURE_REQ.map((k) => {
            const has = state.items.some((it) => it.kind === k);
            return `<span class="${has ? '' : 'dim'}">${KINDS[k].emoji}</span>`;
          }).join('') + ` <span class="${state.hearts >= FUTURE_HEART_COST ? '' : 'dim'}">💖×${FUTURE_HEART_COST}</span>`;
        }
        const ok = canForgeFuture();
        altarEl.classList.toggle('ready', ok);
      }
      function canForgeFuture() {
        if (state.hearts < FUTURE_HEART_COST) return false;
        return FUTURE_REQ.every((k) => state.items.some((it) => it.kind === k));
      }
      function tryForgeFuture() {
        if (!canForgeFuture()) return;
        const altarR = altarEl.getBoundingClientRect();
        const sR = scene.getBoundingClientRect();
        const altarX = altarR.left + altarR.width  / 2 - sR.left;
        const altarY = altarR.top  + altarR.height / 2 - sR.top;

        // 收集要消耗的 4 个物品（各一个）并飞向祭坛
        const consumed = [];
        FUTURE_REQ.forEach((k) => {
          const it = state.items.find((x) => x.kind === k);
          if (it) consumed.push(it);
        });
        state.hearts -= FUTURE_HEART_COST;
        bumpHeartChip();

        consumed.forEach((it, idx) => {
          const color = KINDS[it.kind].c;
          const startX = it.x, startY = it.y;
          removeItem(it, true);
          // 同一粒子系统，起点终点都是 scene 坐标（canvas inset:0）
          const cR = fxCanvas.getBoundingClientRect();
          const sR2 = scene.getBoundingClientRect();
          setTimeout(() => {
            spawnFlyBetween(
              startX + (sR2.left - cR.left),
              startY + (sR2.top  - cR.top),
              altarX + (sR2.left - cR.left),
              altarY + (sR2.top  - cR.top),
              color
            );
          }, idx * 120);
        });

        setTimeout(() => {
          if (!state.running) return;
          burstAt(altarX, altarY, KINDS.future.c);
          createItem('future', altarX, altarY);
          syncHud();
          updateAltar();
        }, 900);
      }

      if (altarEl) {
        altarEl.addEventListener('click', tryForgeFuture);
      }

      // ========================================================
      // 粒子 / 光束
      // ========================================================
      function burstAt(sceneX, sceneY, colorHex) {
        // scene 坐标 = canvas 坐标（canvas inset:0）
        const cR = fxCanvas.getBoundingClientRect();
        const sR = scene.getBoundingClientRect();
        burstAtCanvasCoord(sceneX + (sR.left - cR.left), sceneY + (sR.top - cR.top), colorHex);
      }
      function burstAtCanvasCoord(x, y, colorHex) {
        if (fxCanvas.width <= 1 || fxCanvas.height <= 1) resizeCanvas();
        const c = hexToRgb(colorHex);
        const base = (a) => `rgba(${c.r},${c.g},${c.b},${a})`;
        for (let i = 0; i < 34; i++) {
          const ang = rand(0, Math.PI * 2);
          const spd = rand(2.5, 7.5);
          state.particles.push({
            x, y,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - rand(0.2, 1.6),
            life: rand(0.55, 0.95), age: 0,
            size: rand(2, 3.6), fade: base, gravity: 0.03, shrink: true,
          });
        }
        for (let i = 0; i < 14; i++) {
          const ang = rand(0, Math.PI * 2);
          const spd = rand(1, 3);
          state.particles.push({
            x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
            life: rand(0.3, 0.55), age: 0, size: rand(1.2, 2.2),
            fade: (a) => `rgba(255,255,255,${a})`, gravity: 0, shrink: true,
          });
        }
      }

      // canvas 坐标系下：两点之间发射光束（不走 onArrive，直接到达时 impact）
      function spawnFlyBetween(sx, sy, ex, ey, colorHex) {
        if (fxCanvas.width <= 1 || fxCanvas.height <= 1) resizeCanvas();
        const c = hexToRgb(colorHex);
        const base = (a) => `rgba(${c.r},${c.g},${c.b},${a})`;
        const midX = (sx + ex) / 2;
        const midY = Math.min(sy, ey) - Math.max(70, Math.abs(ex - sx) * 0.22);
        state.swarms.push({
          sx, sy, cx: midX, cy: midY, ex, ey,
          t: 0, dur: 0.75, c, fade: base, arrived: false,
        });
      }

      function spawnFlyToScore(sx, sy, ex, ey, colorHex, onArrive) {
        if (fxCanvas.width <= 1 || fxCanvas.height <= 1) resizeCanvas();
        const c = hexToRgb(colorHex);
        const base = (a) => `rgba(${c.r},${c.g},${c.b},${a})`;
        // 起点爆发
        for (let i = 0; i < 36; i++) {
          const ang = rand(0, Math.PI * 2);
          const spd = rand(2, 6.5);
          state.particles.push({
            x: sx, y: sy,
            vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - rand(0, 1.4),
            life: rand(0.45, 0.85), age: 0, size: rand(2, 3.8),
            fade: base, gravity: 0.02, shrink: true,
          });
        }
        for (let i = 0; i < 12; i++) {
          const ang = rand(0, Math.PI * 2);
          const spd = rand(1, 3);
          state.particles.push({
            x: sx, y: sy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
            life: rand(0.3, 0.5), age: 0, size: rand(1.2, 2.2),
            fade: (a) => `rgba(255,255,255,${a})`, gravity: 0, shrink: true,
          });
        }
        setTimeout(() => {
          if (!state.running) return;
          const cR = fxCanvas.getBoundingClientRect();
          const chipR = scoreChipEl ? scoreChipEl.getBoundingClientRect() : null;
          const ex2 = chipR ? chipR.left + chipR.width  / 2 - cR.left : ex;
          const ey2 = chipR ? chipR.top  + chipR.height / 2 - cR.top  : ey;
          const midX = (sx + ex2) / 2;
          const midY = Math.min(sy, ey2) - Math.max(90, Math.abs(ex2 - sx) * 0.25);
          state.swarms.push({
            sx, sy, cx: midX, cy: midY, ex: ex2, ey: ey2,
            t: 0, dur: 0.85, c, fade: base, arrived: false, onArrive,
          });
        }, 360);
      }

      // ========================================================
      // 渲染循环
      // ========================================================
      let lastT = performance.now();
      function tick(now) {
        if (!state.running) return;
        const dt = Math.min(0.05, (now - lastT) / 1000);
        lastT = now;

        ctx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        for (let i = state.particles.length - 1; i >= 0; i--) {
          const p = state.particles[i];
          p.age += dt;
          const ratio = 1 - p.age / p.life;
          if (ratio <= 0) { state.particles.splice(i, 1); continue; }
          p.vx *= 0.965;
          p.vy = p.vy * 0.965 + p.gravity;
          p.x += p.vx; p.y += p.vy;
          const r = (p.shrink ? p.size * ratio : p.size) + 0.4;
          ctx.fillStyle = p.fade(ratio);
          ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
        }

        for (let i = state.swarms.length - 1; i >= 0; i--) {
          const s = state.swarms[i];
          s.t += dt / s.dur;
          if (s.t >= 1) {
            if (!s.arrived) {
              s.arrived = true;
              s.onArrive && s.onArrive();
              for (let k = 0; k < 22; k++) {
                const ang = rand(0, Math.PI * 2);
                const spd = rand(1.4, 4);
                state.particles.push({
                  x: s.ex, y: s.ey,
                  vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
                  life: rand(0.35, 0.65), age: 0, size: rand(1.3, 2.6),
                  fade: (a) => `rgba(${s.c.r},${s.c.g},${s.c.b},${a})`,
                  gravity: 0, shrink: true,
                });
              }
            }
            state.swarms.splice(i, 1);
            continue;
          }
          const t = s.t, omt = 1 - t;
          const x = omt * omt * s.sx + 2 * omt * t * s.cx + t * t * s.ex;
          const y = omt * omt * s.sy + 2 * omt * t * s.cy + t * t * s.ey;
          for (let k = 0; k < 3; k++) {
            state.particles.push({
              x: x + rand(-2, 2), y: y + rand(-2, 2),
              vx: rand(-0.7, 0.7), vy: rand(-0.7, 0.7),
              life: rand(0.35, 0.7), age: 0, size: rand(1.6, 2.8),
              fade: s.fade, gravity: 0, shrink: true,
            });
          }
          const R = 16;
          const grad = ctx.createRadialGradient(x, y, 0, x, y, R);
          grad.addColorStop(0,   s.fade(1));
          grad.addColorStop(0.5, s.fade(0.55));
          grad.addColorStop(1,   s.fade(0));
          ctx.fillStyle = grad;
          ctx.beginPath(); ctx.arc(x, y, R, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.92)';
          ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
        }

        ctx.restore();
        state.rafId = requestAnimationFrame(tick);
      }
      state.rafId = requestAnimationFrame(tick);

      // ========================================================
      // 初始化
      // ========================================================
      function seedInitial() {
        const baseKinds = mode === 'challenge'
          ? ['book','book','bag','bag','run','run','gamepad','gamepad','needle','needle','book','bag','run','gamepad']
          : ['book','book','bag','bag','run','run','gamepad','gamepad','needle','needle'];
        baseKinds.forEach((k) => {
          const p = randPoint();
          createItem(k, p.x, p.y);
        });
        syncHud();
        updateAltar();
      }
      renderRound();
      requestAnimationFrame(() => requestAnimationFrame(seedInitial));

      // 挑战模式倒计时
      if (mode === 'challenge') {
        onChallengeTick?.(state.remain);
        state.timerId = setInterval(() => {
          if (!state.running || state.ended) return;
          state.remain -= 1;
          onChallengeTick?.(state.remain);
          if (state.remain <= 0) {
            state.remain = 0;
            state.ended = true;
            state.running = false;
            setTimeout(() => onChallengeEnd?.(state.score), 400);
          }
        }, 1000);
        state.cleanups.push(() => clearInterval(state.timerId));
      }

      // ========================================================
      // 对外控制器
      // ========================================================
      return {
        stop() {
          state.running = false;
          state.ended = true;
          cancelAnimationFrame(state.rafId);
          cancelProgress();
          state.cleanups.forEach((fn) => fn());
          state.cleanups.length = 0;
          state.items.slice().forEach((it) => it.el.remove());
          state.items.length = 0;
          taskListEl.innerHTML = '';
          if (tooltipEl) tooltipEl.classList.remove('show');
        },
        advanceRound,
        getRoundIdx: () => state.roundIdx,
        getTotalRounds: () => ROUNDS.length,
        getRoundDesc: (idx) => ROUNDS[idx],
      };
    },
  };
})();

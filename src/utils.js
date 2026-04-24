/* ========================================================
   utils.js — 通用工具
   ========================================================= */
(function () {
  const LS = window.LoveStory;

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const lerp  = (a, b, t) => a + (b - a) * t;

  // 带环绕的角度插值（度数）
  const angleLerp = (current, target, t) => {
    let diff = target - current;
    while (diff >  180) diff -= 360;
    while (diff < -180) diff += 360;
    return current + diff * t;
  };

  const rand    = (min, max) => min + Math.random() * (max - min);
  const randInt = (min, max) => Math.floor(rand(min, max));

  const $  = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  // 从事件读取坐标（鼠标 / 触摸）
  const readPoint = (e) => {
    if (e.touches && e.touches.length) {
      return { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }
    if (e.changedTouches && e.changedTouches.length) {
      return { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
    }
    return { x: e.clientX, y: e.clientY };
  };

  // 给 state 收集 cleanup
  const addListener = (state, target, event, fn, opts) => {
    target.addEventListener(event, fn, opts);
    state.cleanups.push(() => target.removeEventListener(event, fn, opts));
  };

  // 小型事件发射器
  const emit = (name, detail = {}) => {
    window.dispatchEvent(new CustomEvent(name, { detail }));
  };

  LS.utils = { clamp, lerp, angleLerp, rand, randInt, $, $$, readPoint, addListener, emit };
})();

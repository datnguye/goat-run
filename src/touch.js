// On-screen controls: which action each finger holds, and where everything goes. No DOM.
(function (root) {
  'use strict';

  const SLIDE = ['left', 'right', 'jump', 'shoot']; // held, and pressed by sliding onto them
  const PRESS = [...SLIDE, 'dash']; // act as soon as touched; pause and mute act on click
  const GROUND = 147 / 180; // share of the picture above the ground line
  const M = 8; // gap between buttons and from the edges

  function createPointers(input) {
    const on = new Map(); // pointer id → the action under it, or null
    const source = (id) => `pointer ${id}`;

    function up(id) {
      input.release(source(id));
      on.delete(id);
    }
    function set(id, name) {
      input.release(source(id));
      if (name) input.press(source(id), name);
      on.set(id, name);
    }

    return {
      down(id, name) {
        if (PRESS.includes(name)) set(id, name);
      },
      // Only a finger that started on a button is followed.
      move(id, name) {
        if (on.has(id) && name !== on.get(id)) set(id, SLIDE.includes(name) ? name : null);
      },
      up,
      clear() {
        for (const id of [...on.keys()]) up(id);
      },
      held: () => new Set(on.values()),
    };
  }

  // Rectangles [x, y, w, h] of the picture and each button in a width × height safe area.
  function layout(width, height) {
    if (height > width) { // portrait: the picture on top, the buttons below it
      const picture = width * 9 / 16;
      const b = width >= 360 ? 76 : 64, act = width >= 360 ? 84 : 72;
      const top = height - 24 - act;
      const hintTop = picture + 80; // under Pause and Sound
      return {
        // Only where it stays above Dash, the highest button.
        ...(hintTop + 32 <= top - M - act && { hint: [0, hintTop, width, 32] }),
        pic: [0, 0, width, picture],
        pause: [width / 2 - 100, picture + 16, 96, 48],
        mute: [width / 2 + 4, picture + 16, 96, 48],
        left: [M, top, b, act],
        right: [M * 2 + b, top, b, act],
        jump: [width - M - act, top, act, act],
        shoot: [width - M * 2 - act * 2, top, act, act],
        dash: [width - M - act, top - M - act, act, act],
      };
    }
    const w = Math.min(width, height * 16 / 9), h = w * 9 / 16;
    const x = (width - w) / 2, y = (height - h) / 2;
    // As tall as the space under the ground line allows, between 48 and 76.
    const bh = Math.max(48, Math.min(76, Math.floor(height - (y + h * GROUND) - 6)));
    const bw = Math.max(bh, Math.min(84, Math.round(width * 0.13)));
    const by = height - bh - 4;
    return {
      pic: [x, y, w, h],
      pause: [width / 2 - 92, y, 88, 48],
      mute: [width / 2 + 4, y, 88, 48],
      left: [M, by, bw, bh],
      right: [M * 2 + bw, by, bw, bh],
      shoot: [width - M - bw, by, bw, bh],
      jump: [width - M * 2 - bw * 2, by, bw, bh],
      dash: [width - M * 3 - bw * 3, by, bw, bh],
    };
  }

  // Where the end screens' share block goes, [x, y, width]: under the Pause button in portrait, else on the
  // picture's empty band below the prompt, left of the goat on the won screen.
  function shareBox(width, height, won) {
    const { pic: [x, y, w, h], pause } = layout(width, height);
    if (height > width) return [M, pause[1] + pause[3] + M, width - M * 2];
    return [x + w * (won ? 0.03 : 0.15), y + h * 0.575, w * (won ? 0.66 : 0.7)];
  }

  // The button at a point, or null.
  function hit(rects, px, py) {
    const found = Object.entries(rects).find(([name, [x, y, w, h]]) =>
      name !== 'pic' && name !== 'hint' && px >= x && px < x + w && py >= y && py < y + h);
    return found ? found[0] : null;
  }

  // May this device be asked for full screen? Not iPad, iPhone or iPod: iPadOS also calls itself a Mac.
  function mayFullscreen({ userAgent, maxTouchPoints }, page) {
    if (/iPad|iPhone|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)) return false;
    const root = page.documentElement;
    return !!(root.requestFullscreen || root.webkitRequestFullscreen) &&
      (page.fullscreenEnabled ?? page.webkitFullscreenEnabled) !== false;
  }

  const api = { createPointers, layout, shareBox, hit, mayFullscreen };
  if (typeof module !== 'undefined') module.exports = api;
  else root.GoatTouch = api;
})(this);

// Turns physical key codes, and touches, into actions.
(function (root) {
  'use strict';

  const KEYS = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'jump', KeyW: 'jump', Space: 'shoot', KeyJ: 'shoot',
    ShiftLeft: 'dash', ShiftRight: 'dash', KeyK: 'dash',
    KeyP: 'pause', Escape: 'pause', Enter: 'start', KeyM: 'mute',
  };
  const ONCE = ['dash', 'pause', 'start', 'mute']; // fire once per press, not while held

  function createInput() {
    const held = new Map(); // key code or pointer → action
    let tapped = new Set(); // pressed since the last read, so a quick tap is not lost

    // An action stays held while any key or finger holds it.
    function press(source, action) {
      held.set(source, action);
      tapped.add(action);
    }
    const release = (source) => held.delete(source);

    return {
      press,
      release,
      // Returns true when the key belongs to the game.
      // M goes by the character too, so it is found on any layout.
      keyDown(code, repeat, key) {
        const action = key === 'm' || key === 'M' ? 'mute' : KEYS[code];
        if (!action) return false;
        if (!repeat) press(code, action);
        return true;
      },
      keyUp: release,
      clear() {
        held.clear();
        tapped.clear();
      },
      read() {
        const actions = {};
        for (const action of Object.values(KEYS)) actions[action] = tapped.has(action);
        for (const action of held.values()) {
          if (!ONCE.includes(action)) actions[action] = true;
        }
        tapped = new Set();
        return actions;
      },
    };
  }

  const api = { createInput, ACTIONS: [...new Set(Object.values(KEYS))] };
  if (typeof module !== 'undefined') module.exports = api;
  else root.GoatInput = api;
})(this);

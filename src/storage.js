// Everything the game saves. The only file that touches localStorage; every key gets the prefix.
(function (root) {
  'use strict';

  const PREFIX = 'goat-run.';
  const BEST = 'best-score';
  const MUTED = 'muted';

  // getStorage is looked up on every use, inside the try: merely reading it can throw.
  function createStore(getStorage = () => root.localStorage) {
    // A missing, blocked or full storage is not an error: the game just does not save.
    function read(name) {
      try { return getStorage().getItem(PREFIX + name); } catch { return null; }
    }
    function write(name, value) {
      try { getStorage().setItem(PREFIX + name, String(value)); } catch { /* not saved */ }
    }
    function readBest() {
      const stored = read(BEST);
      const n = Number(stored);
      return /^\d+$/.test(stored) && Number.isSafeInteger(n) ? n : 0;
    }
    // Returns the best there now is. The stored one is read again, so another tab is not lowered.
    function saveBest(score) {
      const stored = readBest();
      if (score <= stored) return stored;
      write(BEST, score);
      return score;
    }
    const readMuted = () => read(MUTED) === '1';
    const saveMuted = (muted) => write(MUTED, muted ? 1 : 0);
    return { read, write, readBest, saveBest, readMuted, saveMuted };
  }

  const api = { createStore };
  if (typeof module !== 'undefined') module.exports = api;
  else root.GoatStorage = api;
})(this);

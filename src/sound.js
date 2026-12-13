// The only file that uses Web Audio: an oscillator and a gain envelope for every note.
// Sound is a nicety, so nothing that goes wrong here ever reaches the game.
(function (root) {
  'use strict';

  const { EFFECTS, createSequencer } = typeof module !== 'undefined' ? require('./music.js') : root.GoatMusic;

  const newContext = () => new (root.AudioContext || root.webkitAudioContext)();

  function createSound(getContext = newContext) {
    const sequence = createSequencer();
    let context = null;
    let master = null;
    let bus = null; // the music now playing goes through this, so it can be cut off
    let theme = null;
    let muted = false;

    const started = () => !!context && context.state === 'running';
    const safely = (fn) => {
      try { fn(); } catch { /* the game plays on in silence */ }
    };

    function gainNode(to, value) {
      const node = context.createGain();
      node.gain.value = value;
      node.connect(to);
      return node;
    }

    // Call from a key press: browsers only let audio start after one.
    function unlock() {
      safely(() => {
        if (!context) {
          const made = getContext();
          context = made;
          try {
            master = gainNode(made.destination, muted ? 0 : 1);
          } catch (error) {
            context = null;
            throw error;
          }
        }
        if (context.state !== 'running') context.resume()?.catch(() => {});
      });
    }

    function setMuted(value) {
      muted = !!value;
      safely(() => {
        if (master) master.gain.value = muted ? 0 : 1;
      });
    }

    function sound(to, { wave, freq, to: slide, dur, gain }, time) {
      const oscillator = context.createOscillator();
      const envelope = gainNode(to, 0);
      oscillator.type = wave;
      oscillator.frequency.setValueAtTime(freq, time);
      if (slide) oscillator.frequency.exponentialRampToValueAtTime(slide, time + dur);
      // A short rise and fall, so notes do not click.
      envelope.gain.setValueAtTime(0, time);
      envelope.gain.linearRampToValueAtTime(gain, time + 0.008);
      envelope.gain.setValueAtTime(gain, time + dur * 0.6);
      envelope.gain.linearRampToValueAtTime(0, time + dur);
      oscillator.connect(envelope);
      oscillator.onended = () => {
        oscillator.disconnect();
        envelope.disconnect();
      };
      oscillator.start(time);
      oscillator.stop(time + dur);
    }

    function play(name) {
      if (!started()) return;
      safely(() => {
        for (const t of EFFECTS[name] || []) sound(master, t, context.currentTime + t.at);
      });
    }

    // Called once a frame with the theme wanted; null pauses the music.
    function follow(wanted) {
      if (!started()) return;
      safely(() => {
        if (wanted !== theme) {
          theme = wanted;
          bus?.gain.setTargetAtTime(0, context.currentTime, 0.005);
          bus = null;
        }
        for (const note of sequence(wanted, context.currentTime)) {
          bus ||= gainNode(master, 1);
          sound(bus, note, note.time);
        }
      });
    }

    return { unlock, setMuted, play, follow, started };
  }

  const api = { createSound };
  if (typeof module !== 'undefined') module.exports = api;
  else root.GoatSound = api;
})(this);

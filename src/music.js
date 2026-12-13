// The music and effects as note data, and the sequencer that says what to play when.
// All written for this game. No browser calls and no clock of its own.
(function (root) {
  'use strict';

  // A voice is a line of steps: a note starts one, '-' holds it, '.' rests. Bars are split by spacing.
  const voice = (wave, gain, line) => ({ wave, gain, line });
  const THEMES = {
    title: {
      step: 0.22, loop: true,
      voices: [
        voice('square', 0.07, `
          D5 - - A4 C5 - B4 -    G4 - - - . G4 A4 B4   C5 - - E5 D5 - C5 -    A4 - - - - - . .
          F5 - - E5 C5 - A4 -    B4 - D5 - G5 - - -    E5 - D5 B4 C5 - G4 -   A4 - - - . . . .`),
        voice('triangle', 0.18, `
          D3 - A3 - D3 - A3 -    G2 - D3 - G2 - D3 -   C3 - G3 - C3 - G3 -    A2 - E3 - A2 - E3 -
          F2 - C3 - F2 - C3 -    G2 - D3 - G2 - D3 -   C3 - G3 - E3 - G3 -    A2 - E3 - A2 - . .`),
      ],
    },
    level: {
      step: 0.17, loop: true,
      voices: [
        voice('square', 0.06, `
          G4 . D5 B4 . G4 A4 B4    C5 . E5 C5 . A4 B4 C5     D5 - B4 G4 F4 . G4 .    A4 B4 A4 F#4 D4 - . .
          G4 . D5 B4 . D5 E5 F5    G5 - E5 C5 . E5 D5 C5     B4 . G4 B4 A4 . F#4 A4  G4 - - . D4 E4 F#4 .`),
        voice('triangle', 0.18, `
          G2 . G3 . D3 . G3 .      C3 . C4 . G3 . C4 .       G2 . G3 . D3 . G3 .     D3 . D4 . A3 . D4 .
          G2 . G3 . D3 . G3 .      C3 . C4 . G3 . C4 .       D3 . D4 . A3 . D4 .     G2 . G3 . D3 . D3 .`),
      ],
    },
    boss: {
      step: 0.13, loop: true,
      voices: [
        voice('sawtooth', 0.05, `
          E4 E4 . F4 E4 . B4 .     E4 E4 . F4 G4 F4 E4 .     E4 E4 . F4 E4 . C5 .    B4 - A#4 - B4 - . .
          A4 A4 . A#4 A4 . E5 .    A4 A4 . A#4 C5 A#4 A4 .   E5 . D#5 . E5 . F5 .    E5 D5 C5 B4 A4 G4 F4 D#4
          E4 . E5 . E4 . F5 .      E5 - - - D#5 - - -`),
        voice('triangle', 0.2, `
          E2 E2 E3 E2 E2 E2 F2 E2  E2 E2 E3 E2 G2 F2 E2 E2   E2 E2 E3 E2 E2 E2 C3 E2 B2 B2 A#2 A#2 B2 B2 B2 B2
          A2 A2 A3 A2 A2 A2 E3 A2  A2 A2 A3 A2 C3 A#2 A2 A2  E2 E3 E2 E3 F2 F3 F2 F3 E3 D3 C3 B2 A2 G2 F2 D#2
          E2 E3 E2 E3 F2 F3 F2 F3  B2 B2 B2 B2 B1 B1 B1 B1`),
      ],
    },
    win: {
      step: 0.14, loop: false,
      voices: [
        voice('square', 0.08, 'G4 C5 E5 G5 - E5 G5 - A5 - B5 - C6 - - -'),
        voice('triangle', 0.2, 'C3 - - - G3 - - - F3 - G3 - C4 - - -'),
      ],
    },
    lose: {
      step: 0.17, loop: false,
      voices: [
        voice('square', 0.08, 'A4 - E4 - F4 - D4 - B3 - C4 A3 - - - -'),
        voice('triangle', 0.2, 'A2 - - - D3 - - - E3 - - A2 - - - -'),
      ],
    },
  };

  // Each effect is a few tones: start time, length, and a pitch that may slide to `to`.
  const tone = (wave, freq, to, at, dur, gain = 0.14) => ({ wave, freq, to, at, dur, gain });
  const EFFECTS = {
    jump: [tone('square', 230, 560, 0, 0.14)],
    // A swish: two thin tones sweeping down, the second a touch later.
    shoot: [tone('triangle', 2600, 700, 0, 0.1, 0.09), tone('sawtooth', 1800, 400, 0.02, 0.09, 0.03)],
    hit: [tone('sawtooth', 210, 60, 0, 0.12, 0.2)],
    pickup: [tone('square', 988, 988, 0, 0.08), tone('square', 1319, 1319, 0.08, 0.22)],
    lifeLost: [tone('triangle', 520, 320, 0, 0.18, 0.3), tone('triangle', 330, 90, 0.18, 0.3, 0.3)],
  };

  const SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function pitch(name) {
    const [, letter, sharp, octave] = /^([A-G])(#?)(\d)$/.exec(name);
    const midi = 12 * (Number(octave) + 1) + SEMITONES[letter] + (sharp ? 1 : 0);
    return 440 * 2 ** ((midi - 69) / 12);
  }

  const steps = (line) => line.trim().split(/\s+/);

  // A theme's notes in time order, with `at` and `dur` in seconds from its start.
  function compile({ step, voices }) {
    const out = [];
    for (const { wave, gain, line } of voices) {
      let held = null;
      steps(line).forEach((s, i) => {
        if (s === '-') {
          if (held) held.dur += step;
          return;
        }
        held = s === '.' ? null : { at: i * step, dur: step, freq: pitch(s), wave, gain };
        if (held) out.push(held);
      });
    }
    return out.sort((a, b) => a.at - b.at);
  }

  const SONGS = Object.fromEntries(Object.entries(THEMES).map(([name, theme]) =>
    [name, { loop: theme.loop, length: steps(theme.voices[0].line).length * theme.step, notes: compile(theme) }]));
  const length = (name) => SONGS[name].length;
  const notes = (name) => SONGS[name].notes;

  const WINDOW = 0.2; // how far ahead notes are handed out, in seconds

  function themeFor({ status, boss }) {
    if (status === 'paused') return null;
    if (status === 'won') return 'win';
    if (status === 'lost') return 'lose';
    if (status === 'title') return 'title';
    return boss.active ? 'boss' : 'level';
  }

  // next(theme, now) returns the notes falling due; a null theme is a pause.
  function createSequencer() {
    let wanted = null; // the theme last asked for
    let playing = null; // differs from it once a jingle has given way to the title theme
    let origin = 0; // the audio time the playing theme started
    let done = 0; // seconds into the theme handed out so far
    let pausedAt = null;

    // Notes starting in [from, to) seconds into the playing theme.
    function between(from, to) {
      const { loop, length: len, notes: list } = SONGS[playing];
      const out = [];
      for (let k = loop ? Math.floor(from / len) : 0; k * len < to && (loop || k === 0); k++) {
        for (const n of list) {
          const at = k * len + n.at;
          if (at >= from && at < to) out.push({ time: origin + at, dur: n.dur, freq: n.freq, wave: n.wave, gain: n.gain });
        }
      }
      return out;
    }

    return function next(theme, now) {
      if (theme === null) {
        if (wanted !== null && pausedAt === null) pausedAt = now - origin;
        return [];
      }
      if (theme !== wanted) {
        wanted = playing = theme;
        origin = now;
        done = 0;
      } else if (pausedAt !== null) {
        origin = now - pausedAt;
        done = pausedAt; // what was handed out but never heard comes again
      }
      pausedAt = null;

      const position = now - origin;
      const from = Math.max(done, position); // after a stall, missed notes are dropped
      done = position + WINDOW;
      const out = between(from, done);
      const len = SONGS[playing].length;
      if (SONGS[playing].loop || done <= len) return out;
      playing = 'title';
      origin += len;
      done -= len;
      return out.concat(between(Math.max(0, from - len), done));
    };
  }

  const api = { THEMES, EFFECTS, WINDOW, createSequencer, themeFor, length, notes };
  if (typeof module !== 'undefined') module.exports = api;
  else root.GoatMusic = api;
})(this);

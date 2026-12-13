// The one level: a mountain climb of 15 screens. y is where feet stand; the ground is at 440.
(function (root) {
  'use strict';

  const beetle = (x, range = 90, y = 440) => ({ kind: 'beetle', x, y, range });
  const thistle = (x, y = 440) => ({ kind: 'thistle', x, y });
  // y is the hawk's underside while it patrols.
  const hawk = (x, range = 80) => ({ kind: 'hawk', x, y: 350, range });
  // Coin centres: n in a row, or n in an arc that rises `rise` above its ends.
  const row = (x, y, n, gap = 48) => Array.from({ length: n }, (_, i) => [x + i * gap, y]);
  const arc = (x, y, rise, n, gap = 46) => Array.from({ length: n },
    (_, i) => [x + i * gap, y - Math.round(rise * Math.sin((Math.PI * i) / (n - 1)))]);

  const level = {
    width: 14400,
    spawn: { x: 80, y: 440 },
    // Solid stretches; the gaps between them are pits.
    ground: [
      [0, 1500], [1600, 2700], [2820, 3700], [3810, 5500], [5620, 6300], [6430, 7400],
      [7500, 8200], [8330, 10100], [10220, 11000], [11130, 11900], [12010, 12500], [12620, 14400],
    ],
    blocks: [
      { x: 2100, y: 380, w: 120, h: 60 },
      { x: 4800, y: 380, w: 80, h: 60 },
      { x: 8800, y: 380, w: 160, h: 60 },
      { x: 10600, y: 380, w: 100, h: 60 },
    ],
    // Thin ledges: jump up through them and land on top.
    ledges: [
      { x: 1150, y: 340, w: 220 },
      { x: 3000, y: 340, w: 200 }, { x: 3260, y: 240, w: 180 },
      { x: 5900, y: 340, w: 240 },
      { x: 6700, y: 340, w: 180 }, { x: 6940, y: 240, w: 200 },
      { x: 9600, y: 340, w: 220 },
      { x: 11350, y: 340, w: 200 },
      { x: 12800, y: 340, w: 220 },
    ],
    enemies: [
      beetle(800), thistle(1230, 340), beetle(1900), beetle(2450),
      thistle(3320, 240), beetle(3450), beetle(4100, 0), thistle(5440),
      beetle(5900, 120), thistle(6000, 340), beetle(6800, 100), thistle(7020, 240), beetle(8050, 80),
      thistle(8650), beetle(9700, 120), thistle(9680, 340), beetle(10400, 80), beetle(10850, 90),
      thistle(11420, 340), beetle(11600, 110), thistle(12300), beetle(12760, 60), beetle(12960, 80),
    ],
    // The first is taught alone, past the second flag's safe distance.
    fliers: [hawk(4980, 50), hawk(6350), hawk(8450, 60), hawk(9950), hawk(11150), hawk(12400)],
    // Rows at y 200 take both jumps.
    coins: [
      ...row(300, 415, 5), ...row(1190, 240, 4), ...arc(1470, 390, 90, 4),
      ...row(1960, 200, 4), ...arc(2690, 390, 90, 5, 36), ...row(3040, 310, 4),
      ...row(3300, 140, 3), ...arc(3690, 390, 90, 4), ...row(3950, 200, 5),
      ...arc(4600, 415, 100, 5), ...arc(5520, 385, 90, 4), ...row(5960, 240, 4),
      ...row(6500, 200, 4), ...row(6960, 130, 4), ...arc(7640, 415, 100, 5),
      ...arc(8200, 380, 90, 4), ...row(8840, 340, 3), ...row(9350, 200, 5),
      ...arc(10090, 390, 90, 4), ...row(10400, 415, 4), ...arc(11000, 385, 90, 4),
      ...row(11380, 240, 4), ...row(11700, 200, 4), ...arc(12500, 390, 90, 4),
      ...row(12830, 310, 4), ...row(13080, 415, 4),
    ],
    powerups: [
      { kind: 'spread', x: 2250, y: 412 }, { kind: 'shield', x: 7110, y: 215 },
      { kind: 'spread', x: 9250, y: 412 }, { kind: 'shield', x: 12250, y: 412 },
    ],
    // Where the goat sets off a raider, and the side it comes from (-1 left, 1 right).
    // The first from each side has nothing else ahead on screen and clear ground on its way in.
    raids: [
      [2620, -1], [4200, 1], [5000, -1], [5750, 1], [6550, -1], [7100, 1],
      [8400, -1], [9500, 1], [10300, -1], [11200, 1], [12100, -1], [12900, 1],
    ].map(([at, side]) => ({ at, side })),
    checkpoints: [4500, 7520, 9000, 13360],
    arena: { x: 13440, w: 960 },
  };

  if (typeof module !== 'undefined') module.exports = level;
  else root.GoatLevel = level;
})(this);

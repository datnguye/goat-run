// The frame loop: keys and touches in, fixed logic steps, one drawing per frame.
(function () {
  'use strict';

  const { GoatLogic, GoatLevel, GoatInput, GoatTouch, GoatRender, GoatStorage, GoatMusic, GoatSound } = window;
  const canvas = document.getElementById('game');
  const context = canvas.getContext('2d');
  const stage = document.getElementById('stage');
  const panel = document.getElementById('touch');
  const hint = document.getElementById('hint');
  const [live, share, result, copy, message] = ['live', 'share', 'result', 'copy', 'message']
    .map((id) => document.getElementById(id));
  const input = GoatInput.createInput();
  const state = GoatLogic.createGame(GoatLevel);
  const store = GoatStorage.createStore();
  state.best = store.readBest();
  const sound = GoatSound.createSound();
  state.muted = store.readMuted();
  sound.setMuted(state.muted);
  // The effect each game event plays. Winning and losing are jingles, picked by the music.
  const EFFECT = {
    jump: 'jump', airJump: 'jump', shot: 'shoot', hit: 'hit', lifeLost: 'lifeLost',
    checkpoint: 'pickup', coin: 'pickup', powerup: 'pickup',
  };
  const pointers = GoatTouch.createPointers(input);
  const buttons = {};
  for (const button of panel.querySelectorAll('button')) buttons[button.dataset.action] = button;
  let rects = {};
  let landscape = null;
  let last = null;
  let acc = 0;
  let keyed = false; // the next click comes from a key on a focused button
  let wasFull = false; // full screen at the last fit

  function say(event) {
    const words = GoatRender.announce(event, state);
    if (words) live.textContent = words;
  }

  function announce() {
    state.events.forEach(say);
  }

  const followMusic = () => sound.follow(GoatMusic.themeFor(state));

  function toggleMute() {
    state.muted = !state.muted;
    sound.setMuted(state.muted);
    store.saveMuted(state.muted);
    say(state.muted ? 'muted' : 'unmuted');
  }

  // The rotate hint gives its place to the share block.
  const showHint = () => {
    hint.hidden = !rects.hint || !share.hidden;
  };

  // The share block is real HTML, so its text can be selected; it shows on the won and lost screens only.
  function showShare() {
    const over = state.status === 'won' || state.status === 'lost';
    if (over !== share.hidden) return;
    share.hidden = !over;
    showHint();
    message.textContent = '';
    result.classList.remove('picked');
    if (!over) return canvas.focus({ preventScroll: true });
    share.classList.remove('won');
    if (state.status === 'won') share.classList.add('won');
    result.textContent = GoatLogic.resultText(state);
    placeShare();
  }

  function copyResult() {
    const text = result.textContent;
    const still = () => !share.hidden && result.textContent === text;
    const done = () => {
      if (still()) message.textContent = 'Copied.';
    };
    const failed = () => {
      if (!still()) return;
      window.getSelection().selectAllChildren(result);
      result.classList.add('picked');
      message.textContent = 'Copy failed. Select the text and copy it.';
    };
    message.textContent = ''; // so the same words are read out again
    // A missing clipboard throws here; a refused write rejects.
    try { window.navigator.clipboard.writeText(text).then(done, failed); } catch { failed(); }
  }

  copy.addEventListener('click', copyResult);

  // Leaving the window pauses and forgets held keys and fingers.
  function leave() {
    pointers.clear();
    input.clear();
    state.events = [];
    GoatLogic.pause(state);
    announce();
    followMusic(); // a hidden tab draws no more frames
    paint();
  }

  function paint() {
    const held = pointers.held();
    for (const [name, button] of Object.entries(buttons)) button.classList.toggle('down', held.has(name));
  }

  const write = (element, text) => {
    if (element.textContent !== text) element.textContent = text;
  };

  // The two buttons that are named for the state.
  function label() {
    write(buttons.pause, { playing: 'Pause', paused: 'Resume' }[state.status] || 'Start');
    write(buttons.mute, state.muted ? 'Sound off' : 'Sound on');
  }

  const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);

  // Full screen is a bonus: the game goes on whatever the browser answers.
  function goFull() {
    if (isFull() || !GoatTouch.mayFullscreen(window.navigator, document)) return;
    const root = document.documentElement;
    try {
      (root.requestFullscreen || root.webkitRequestFullscreen).call(root)?.catch(() => {});
    } catch {
      // refused
    }
  }

  // Places the picture and buttons; turning the phone also pauses.
  function fit() {
    if (!state.touch) return;
    const { width, height } = stage.getBoundingClientRect();
    // Going into full screen can change the page's shape without the phone turning.
    const entered = isFull() && !wasFull;
    wasFull = isFull();
    if (landscape !== null && landscape !== width > height && !entered) leave();
    landscape = width > height;
    rects = GoatTouch.layout(width, height);
    showHint();
    const elements = { pic: canvas, hint, ...buttons };
    for (const [name, [x, y, w, h]] of Object.entries(rects)) {
      Object.assign(elements[name].style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
    }
    placeShare();
  }

  // In touch mode the stage is the whole safe area, so the style sheet cannot find the picture.
  function placeShare() {
    if (!state.touch) return;
    const { width, height } = stage.getBoundingClientRect();
    const [x, y, w] = GoatTouch.shareBox(width, height, state.status === 'won');
    Object.assign(share.style, { left: `${x}px`, top: `${y}px`, width: `${w}px` });
  }

  function useTouch() {
    if (state.touch) return;
    state.touch = true;
    document.documentElement.classList.add('touch');
    panel.hidden = false;
    canvas.setAttribute('aria-label', 'Goat Run game. Use the on-screen buttons. Tap the picture to start or resume.');
    fit();
    label();
    if (state.status === 'title') say('loaded');
  }

  // The button a pointer is over.
  function under(e) {
    const box = stage.getBoundingClientRect();
    return GoatTouch.hit(rects, e.clientX - box.left, e.clientY - box.top);
  }

  // One press of pause, start or mute.
  function tap(action) {
    sound.unlock();
    input.press('click', action);
    input.release('click');
  }

  // Start, resume or pause, whichever fits now. A tap that starts or resumes also asks for full screen.
  function proceed() {
    if (state.status !== 'playing' && !keyed) goFull();
    tap(state.status === 'playing' || state.status === 'paused' ? 'pause' : 'start');
  }

  window.addEventListener('pointerdown', (e) => {
    keyed = false;
    // The touch that reveals the controls presses none: they were not there to be touched.
    if (e.pointerType === 'touch' && !state.touch) return useTouch();
    if (!state.touch || e.button > 0) return;
    pointers.down(e.pointerId, under(e));
    paint();
  });
  window.addEventListener('pointermove', (e) => {
    if (!state.touch) return;
    pointers.move(e.pointerId, under(e));
    paint();
  });
  const lift = (e) => {
    pointers.up(e.pointerId);
    paint();
  };
  window.addEventListener('pointerup', (e) => {
    if (e.pointerType === 'touch') sound.unlock(); // iOS does not count the touch starting
    lift(e);
    // Browsers send no click for a second finger: press Pause or Sound for it.
    if (e.isPrimary === false && e.target === buttons[under(e)]) e.target.click();
  });
  window.addEventListener('pointercancel', lift);
  // A long press opens no menu, except on the share block, where it copies the text.
  window.addEventListener('contextmenu', (e) => state.touch && !share.contains(e.target) && e.preventDefault());
  window.addEventListener('resize', fit);
  // A click leaves no focus behind, so Space still shoots after one.
  panel.addEventListener('mousedown', (e) => e.preventDefault());
  buttons.pause.addEventListener('click', proceed);
  buttons.mute.addEventListener('click', () => tap('mute'));
  // The picture starts and resumes, but never pauses.
  canvas.addEventListener('click', () => state.touch && state.status !== 'playing' && proceed());

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; // leave browser shortcuts alone
    // Enter and Space on a focused Pause or Sound button press that button.
    const onButton = e.target === buttons.pause || e.target === buttons.mute;
    if (onButton && (e.code === 'Enter' || e.code === 'Space')) {
      keyed = true;
      return;
    }
    if (e.key !== 'Escape') sound.unlock(); // browsers do not count Esc
    // On the share block, Enter and Space press the button or do nothing; they never start a game.
    if (share.contains(e.target) && ['Enter', 'NumpadEnter', 'Space'].includes(e.code)) return;
    if (input.keyDown(e.code, e.repeat, e.key)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => {
    // macOS sends no keyup for keys let go while Command is down, so forget them all.
    if (e.key === 'Meta') input.clear();
    else input.keyUp(e.code);
  });
  window.addEventListener('blur', leave);
  document.addEventListener('visibilitychange', () => document.hidden && leave());
  // Leaving full screen (back gesture, swipe, Esc) pauses.
  const fullscreenChanged = () => {
    wasFull = isFull();
    if (!wasFull) leave();
  };
  document.addEventListener('fullscreenchange', fullscreenChanged);
  document.addEventListener('webkitfullscreenchange', fullscreenChanged);

  function frame(now) {
    const next = GoatLogic.advance(acc, last === null ? 0 : (now - last) / 1000);
    last = now;
    acc = next.acc;
    for (let i = 0; i < next.steps; i++) {
      const actions = input.read();
      if (actions.mute) toggleMute();
      GoatLogic.step(state, actions);
      for (const event of state.events) if (EFFECT[event]) sound.play(EFFECT[event]);
      // Saved before announcing: another tab may hold a higher best.
      if (state.events.includes('won') || state.events.includes('lost')) {
        state.best = store.saveBest(state.best);
      }
      announce();
    }
    state.heard ||= sound.started();
    followMusic();
    showShare();
    if (state.touch) label();
    GoatRender.draw(context, state);
    window.requestAnimationFrame(frame);
  }

  if (window.matchMedia?.('(pointer: coarse)').matches) useTouch();
  else say('loaded');
  window.requestAnimationFrame(frame);
})();

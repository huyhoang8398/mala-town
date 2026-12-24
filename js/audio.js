/* Small synthesised sound effects; no audio files. */
const Sound = (() => {
  let ac, on = localStorage.getItem('mala.sound') !== 'off';
  function tone(from, to, dur, type, vol, delay = 0) {
    if (!on) return;
    ac = ac || new AudioContext();
    if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
  }
  return {
    grab: () => tone(900, 1300, .06, 'triangle', .06),
    plop: () => tone(260 + Math.random() * 120, 90, .16, 'sine', .18),
    step: () => tone(170, 110, .05, 'triangle', .035),
    back: () => tone(300, 620, .12, 'sine', .1),
    thud: () => tone(120, 45, .3, 'sine', .3),
    tick: () => tone(1500, 1400, .03, 'square', .025),
    pour: () => { for (let i = 0; i < 12; i++) tone(320 + Math.random() * 300, 200, .12, 'sine', .04, i * .1); },
    win: () => [523, 587, 659, 784, 880, 1047].forEach((f, i) => tone(f, f, .35, 'triangle', .1, i * .09)), // pentatonic
    get on() { return on; },
    toggle() { on = !on; localStorage.setItem('mala.sound', on ? 'on' : 'off'); return on; },
  };
})();

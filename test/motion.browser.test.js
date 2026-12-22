// What is really on screen, frame by frame.
import { afterEach, beforeEach, expect, test } from 'vitest';
import { addStyles, load } from './load.js';

let NProgress;
let style;
const bar = () => document.querySelector('#nprogress .bar');
const frame = () => new Promise(requestAnimationFrame);
/** Right edge of the bar, from 0 to 1. */
const position = () => bar().getBoundingClientRect().right / document.documentElement.clientWidth;

async function record(duration, onFrame = () => {}) {
  const positions = [];
  positions.times = [];
  const start = performance.now();
  while (performance.now() - start < duration) {
    const time = await frame();
    onFrame(time - start);
    positions.push(position());
    positions.times.push(time);
  }
  return positions;
}

beforeEach(() => {
  NProgress = load();
  NProgress.configure({ trickle: false, speed: 400 });
  style = addStyles();
});

afterEach(() => {
  NProgress.remove();
  style.remove();
});

const steps = (positions) => positions.slice(1).map((value, index) => value - positions[index]);

/** Freezes the bar halfway through its current move, whatever the frame rate. */
function halfway() {
  const [move] = bar().getAnimations().filter((animation) => animation.transitionProperty === 'transform');
  move.pause();
  move.currentTime = 200;
  return position();
}

test('slides in from the left edge', () => {
  NProgress.configure({ minimum: 0.5 });
  NProgress.start();
  expect(halfway()).toBeCloseTo(0.25, 2);
});

test('changes target while sliding in, without a jump or a step back', async () => {
  let isMoved = false;
  NProgress.start();
  const positions = await record(900, (time) => {
    if (!isMoved && time > 150) {
      isMoved = true;
      NProgress.set(0.9);
    }
  });
  expect(Math.min(...steps(positions))).toBeGreaterThan(-0.005);
  // The whole width takes `speed`: a step longer than that for its duration is a jump.
  const { times } = positions;
  const excess = steps(positions).map((step, index) => step - (times[index + 1] - times[index]) / 400);
  expect(Math.max(...excess)).toBeLessThan(0.05);
  expect(positions.at(-1)).toBeCloseTo(0.9, 2);
});

test('slides in after an explicit render()', () => {
  NProgress.render(true);
  NProgress.set(0.8);
  expect(halfway()).toBeCloseTo(0.4, 2);
});

test('goes to the end then fades out', async () => {
  NProgress.start();
  NProgress.done();
  const seen = [];
  while (bar()) {
    seen.push({ position: position(), opacity: +getComputedStyle(bar()).opacity });
    await frame();
  }
  const fading = seen.filter(({ opacity }) => opacity < 1);
  expect(fading.length).toBeGreaterThan(0);
  fading.forEach((state) => expect(state.position).toBeCloseTo(1, 1));
});

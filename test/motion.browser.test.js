// What is really on screen. Animations are frozen at a given time: the frame rate of the machine does not matter.
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { addStyles, load } from './load.js';

const SPEED = 400;

let NProgress;
let style;
const bar = () => document.querySelector('#nprogress .bar');
/** Right edge of the bar, from 0 to 1. */
const position = () => bar().getBoundingClientRect().right / document.documentElement.clientWidth;

/** Freezes the current transition of the bar at `progress`, from 0 to 1. */
function freeze(progress, property = 'transform') {
  const [transition] = bar().getAnimations().filter((animation) => animation.transitionProperty === property);
  transition.pause();
  transition.currentTime = progress * SPEED;
}

beforeEach(() => {
  vi.useFakeTimers();
  NProgress = load();
  NProgress.configure({ trickle: false, speed: SPEED });
  style = addStyles();
});

afterEach(() => {
  NProgress.remove();
  style.remove();
  vi.useRealTimers();
});

test('slides in from the left edge', () => {
  NProgress.configure({ minimum: 0.5 });
  NProgress.start();
  freeze(0);
  expect(position()).toBeCloseTo(0, 2);
  freeze(0.5);
  expect(position()).toBeCloseTo(0.25, 2);
});

test('slides in after an explicit render()', () => {
  NProgress.render(true);
  NProgress.set(0.8);
  freeze(0.5);
  expect(position()).toBeCloseTo(0.4, 2);
});

test('changes target while sliding in, from where it is', () => {
  NProgress.configure({ minimum: 0.4 });
  NProgress.start();
  freeze(0.5);
  expect(position()).toBeCloseTo(0.2, 2);
  NProgress.set(0.9);
  freeze(0);
  expect(position()).toBeCloseTo(0.2, 2);
  freeze(0.5);
  expect(position()).toBeCloseTo(0.55, 2);
  freeze(1);
  expect(position()).toBeCloseTo(0.9, 2);
});

test('goes to the end, fades out, then disappears', () => {
  NProgress.start();
  NProgress.done();
  freeze(1);
  expect(position()).toBeCloseTo(1, 2);
  expect(getComputedStyle(bar()).opacity).toBe('1');

  vi.advanceTimersByTime(SPEED);
  freeze(0.5, 'opacity');
  expect(+getComputedStyle(bar()).opacity).toBeCloseTo(0.5, 2);
  expect(position()).toBeCloseTo(1, 2);

  vi.advanceTimersByTime(SPEED);
  expect(bar()).toBeNull();
});

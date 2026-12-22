/** How many holders each bar has: components that load, a navigation. */
const counts = new WeakMap();

/**
 * Shows the bar until the returned function is called. With several holders, the
 * bar ends with the last one.
 */
export function hold(bar) {
  let isHeld = true;
  counts.set(bar, (counts.get(bar) || 0) + 1);
  bar.start();

  return () => {
    if (!isHeld) return;
    isHeld = false;
    counts.set(bar, counts.get(bar) - 1);
    // Another holder may take over in the same render.
    queueMicrotask(() => {
      if (counts.get(bar) === 0) bar.done();
    });
  };
}

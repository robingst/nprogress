// Cost of NProgress on a heavy page that is changing, against version 0.2.0 or any other copy:
//   git show upstream/master:nprogress.js > /tmp/old.js && pnpm bench /tmp/old.js
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const ROWS = 3000;
const STEPS = 50;
const MOVES_PER_FRAME = [1, 5];
const RUNS = 5;

const css = await readFile(new URL('../nprogress.css', import.meta.url), 'utf8');
const files = [...process.argv.slice(2), new URL('../nprogress.js', import.meta.url).pathname];
const median = (values) => values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)];

/** The page adds rows and moves the bar, one or several times per frame, like an app rendering its data. */
async function scenario({ rows, steps, moves }) {
  const list = document.querySelector('ul');
  const add = (count) => {
    for (let i = 0; i < count; i++) {
      const item = document.createElement('li');
      item.innerHTML = '<b>Title of the row</b> <span>Some text that wraps on a few lines</span> <i>12</i>';
      list.append(item);
    }
  };
  add(rows);
  await new Promise(requestAnimationFrame);

  let time = 0;
  const measure = (action) => {
    const start = performance.now();
    action();
    time += performance.now() - start;
  };
  NProgress.configure({ trickle: false });
  measure(() => NProgress.start());
  for (let i = 0; i < steps; i++) {
    for (let move = 0; move < moves; move++) {
      add(2);
      measure(() => NProgress.inc(0.002));
    }
    await new Promise(requestAnimationFrame);
  }
  measure(() => NProgress.done());
  return time;
}

const browser = await chromium.launch();
const results = MOVES_PER_FRAME.flatMap((moves) => files.map((file) => ({ file, moves, calls: [], layouts: [], work: [] })));
for (let run = 0; run < RUNS; run++) {
  for (const result of results) {
    const page = await browser.newPage();
    await page.setContent(`<style>${css} ul{display:grid;grid-template-columns:repeat(4,1fr)} li{display:flex;flex-wrap:wrap}</style><ul></ul>`);
    await page.addScriptTag({ path: result.file });
    const client = await page.context().newCDPSession(page);
    await client.send('Performance.enable');
    const read = async () => Object.fromEntries((await client.send('Performance.getMetrics')).metrics.map(({ name, value }) => [name, value]));
    const before = await read();
    result.calls.push(await page.evaluate(scenario, { rows: ROWS, steps: STEPS, moves: result.moves }));
    const after = await read();
    result.layouts.push(after.LayoutCount - before.LayoutCount);
    result.work.push((after.LayoutDuration + after.RecalcStyleDuration - before.LayoutDuration - before.RecalcStyleDuration) * 1000);
    await page.close();
  }
}
await browser.close();

// The first column is time taken from the app. The last one includes the layouts the page needs anyway.
console.table(results.map(({ file, moves, calls, layouts, work }) => ({
  file: file.split('/').slice(-2).join('/'),
  'moves per frame': moves,
  'ms in NProgress': +median(calls).toFixed(1),
  'page layouts': median(layouts),
  'ms of style and layout, in total': +median(work).toFixed(0)
})));

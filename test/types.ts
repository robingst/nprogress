// Compiled by `pnpm typecheck`, never run.
import NProgress = require('../nprogress');
import { useNProgress } from '../react.mjs';
import { onRouterTransitionStart } from '../next.mjs';
import type { NProgressOptions } from '../nprogress';

const options: Partial<NProgressOptions> = { parent: document.body, positionUsing: 'margin', speed: 300 };
NProgress.configure(options).start().set(0.4).inc().done(true);
NProgress.promise(fetch('/')).promise(Promise.resolve(1));
const status: number | null = NProgress.status;
const upload = NProgress.create({ delay: 150, direction: 'auto', announce: true }).start().fail();
useNProgress(true, upload);
onRouterTransitionStart('/', 'push');
NProgress.remove();
// @ts-expect-error a string is not a number
NProgress.set('0.4');
export { status };

/**
 * Shows the bar during the navigations of the Next.js App Router (15.3 and up).
 * Export it from `instrumentation-client.ts`:
 *
 *     export { onRouterTransitionStart } from 'nprogress/next';
 */
export declare function onRouterTransitionStart(url: string, navigationType: 'push' | 'replace' | 'traverse'): void;

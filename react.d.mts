import NProgress = require('./nprogress.js');

/**
 * Shows the bar while `isLoading` is true. Several components can share a bar:
 * it ends once none of them is loading.
 */
export declare function useNProgress(isLoading: boolean, bar?: NProgress.NProgress): void;

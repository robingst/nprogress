'use client';

import { useEffect } from 'react';
import NProgress from './nprogress.js';
import { hold } from './hold.mjs';

/**
 * Shows the bar while `isLoading` is true. Several components can share a bar:
 * it ends once none of them is loading.
 */
export function useNProgress(isLoading, bar = NProgress) {
  useEffect(() => (isLoading ? hold(bar) : undefined), [isLoading, bar]);
}

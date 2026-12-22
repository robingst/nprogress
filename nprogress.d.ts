export = NProgress;
export as namespace NProgress;

declare const NProgress: NProgress.NProgress;

declare namespace NProgress {
  interface NProgressOptions {
    /** Lowest value of the bar, from 0 to 1. Default: `0.08`. */
    minimum: number;
    /** Markup of the bar and the spinner. */
    template: string;
    /** CSS easing. Default: `linear`. */
    easing: string;
    /** Duration of each move, in ms. Default: `200`. */
    speed: number;
    /** Move forward automatically. Default: `true`. */
    trickle: boolean;
    /** Time between two automatic moves, in ms. Default: `200`. */
    trickleSpeed: number;
    /** Default: `true`. */
    showSpinner: boolean;
    /** Selector or element. The body is used if it is not in the page. Default: `body`. */
    parent: string | HTMLElement;
    /** Default: `translate3d`. */
    positionUsing: '' | 'translate3d' | 'translate' | 'margin' | (string & {});
    barSelector: string;
    spinnerSelector: string;
  }

  interface NProgress {
    version: string;
    settings: NProgressOptions;
    /** From 0 to 1, `null` when the bar is not started. */
    status: number | null;

    configure(options: Partial<NProgressOptions>): NProgress;
    /** Moves the bar, from 0 to 1. At 1, it ends and disappears. */
    set(number: number): NProgress;
    isStarted(): boolean;
    start(): NProgress;
    /** Ends the bar. Does nothing if it is not started, unless `force` is `true`. */
    done(force?: boolean): NProgress;
    inc(amount?: number): NProgress;
    trickle(): NProgress;
    /** Shows the bar until this promise, and the others given before, are settled. */
    promise(promise: PromiseLike<unknown>): NProgress;
    /** Removes the bar at once and stops it. */
    remove(): void;
    isRendered(): boolean;

    /* Internal */
    render(fromStart?: boolean): HTMLElement;
    getPositioningCSS(): 'translate3d' | 'translate' | 'margin';
  }
}

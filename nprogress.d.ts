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
    /** Selector or element. If it is not in the page, the main bar uses the body, and a bar made with `create()` is not shown. Default: `body`. */
    parent: string | HTMLElement;
    /** Default: `translate3d`. */
    positionUsing: '' | 'translate3d' | 'translate' | 'margin' | (string & {});
    barSelector: string;
    spinnerSelector: string;
    /** Time before the bar appears, in ms. A loading that ends sooner shows nothing. Default: `0`. */
    delay: number;
    /** `auto` follows the closest `dir` attribute. Default: `ltr`. */
    direction: 'ltr' | 'rtl' | 'auto';
    /** Name of the bar for screen readers. Default: `Loading`. */
    label: string;
    /** What screen readers say when `fail()` stops a visible bar, with `announce`. Default: `Loading failed`. */
    failLabel: string;
    /** Make screen readers say `label` when a loading lasts more than a second. Default: `false`. */
    announce: boolean;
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
    /** Ends the bar on a failure: it stops, turns red, then fades out. Does nothing if it is not started. */
    fail(): NProgress;
    inc(amount?: number): NProgress;
    trickle(): NProgress;
    /** Shows the bar until this promise, and the others given before, are settled. */
    promise(promise: PromiseLike<unknown>): NProgress;
    /** Makes another bar, with a copy of these settings. */
    create(options?: Partial<NProgressOptions>): NProgress;
    /** Removes the bar at once and stops it. */
    remove(): void;
    isRendered(): boolean;

    /* Internal */
    render(fromStart?: boolean): HTMLElement;
    getPositioningCSS(): 'translate3d' | 'translate' | 'margin';
  }
}

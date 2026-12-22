/* NProgress, (c) 2013-2017 Rico Sta. Cruz
 * https://github.com/robingst/nprogress
 * @license MIT */

;(function(root, factory) {

  if (typeof define === 'function' && define.amd) {
    define(factory);
  } else if (typeof exports === 'object') {
    module.exports = factory();
  } else {
    root.NProgress = factory();
  }

})(this, function() {
  var NProgress = {};

  NProgress.version = '1.0.0';

  var Settings = NProgress.settings = {
    minimum: 0.08,
    easing: 'linear',
    positionUsing: '',
    speed: 200,
    trickle: true,
    trickleSpeed: 200,
    showSpinner: true,
    barSelector: '[role="bar"]',
    spinnerSelector: '[role="spinner"]',
    parent: 'body',
    template: '<div class="bar"><div class="peg"></div></div><div class="spinner"><div class="spinner-icon"></div></div>'
  };

  var trickleTimer = null,
      doneTimer    = null, // Set from `set(1)` until the bar is removed
      customParent = null, // The parent that got the `nprogress-custom-parent` class
      promises     = { initial: 0, current: 0 };

  /**
   * Updates configuration.
   *
   *     NProgress.configure({
   *       minimum: 0.1
   *     });
   */
  NProgress.configure = function(options) {
    Object.keys(options || {}).forEach(function(key) {
      if (options[key] !== undefined) Settings[key] = options[key];
    });

    return this;
  };

  /**
   * Last number.
   */

  NProgress.status = null;

  /**
   * Sets the progress bar status, where `n` is a number from `0.0` to `1.0`.
   *
   *     NProgress.set(0.4);
   *     NProgress.set(1.0);
   */

  NProgress.set = function(n) {
    if (!hasDOM()) return this;

    // `loaded / total` is NaN when the total is unknown: stay in place.
    n = +n;
    if (isNaN(n)) n = NProgress.status || 0;
    n = clamp(n, Settings.minimum, 1);

    if (doneTimer) {
      if (n === 1) return this;
      // The previous bar is still on its way out: start over with a new one.
      NProgress.remove();
    }

    if (n === NProgress.status && NProgress.isRendered()) return this;

    var progress = NProgress.render(!NProgress.isStarted()),
        bar      = findPart(progress, Settings.barSelector, '.bar') || progress.firstElementChild;

    NProgress.status = (n === 1 ? null : n);

    if (bar) moveBar(bar, n);
    if (n === 1) finish(progress, bar);

    return this;
  };

  NProgress.isStarted = function() {
    return typeof NProgress.status === 'number';
  };

  /**
   * Shows the progress bar.
   * This is the same as setting the status to 0%, except that it doesn't go backwards.
   *
   *     NProgress.start();
   *
   */
  NProgress.start = function() {
    if (!hasDOM()) return this;

    if (!NProgress.isStarted()) {
      clearTimeout(trickleTimer);
      trickleTimer = null;
      NProgress.set(0);
    }

    // A single loop, however many times start() is called.
    if (Settings.trickle && !trickleTimer) scheduleTrickle();

    return this;
  };

  function scheduleTrickle() {
    trickleTimer = setTimeout(function() {
      trickleTimer = null;
      if (!hasDOM() || !NProgress.isStarted() || !Settings.trickle) return;
      NProgress.trickle();
      scheduleTrickle();
    }, Settings.trickleSpeed);
  }

  /**
   * Hides the progress bar.
   * This is the same as setting the status to 100%, except that it does
   * nothing when the bar is not shown.
   *
   *     NProgress.done();
   *
   * If `true` is passed, it will show the progress bar even if its hidden.
   *
   *     NProgress.done(true);
   */

  NProgress.done = function(force) {
    if (!force && !NProgress.isStarted()) return this;

    return NProgress.set(1);
  };

  /**
   * Increments by a random amount.
   */

  NProgress.inc = function(amount) {
    if (!NProgress.isStarted()) return NProgress.start();

    var n = NProgress.status;

    if (typeof amount !== 'number') {
      if (n < 0.2) { amount = 0.1; }
      else if (n < 0.5) { amount = 0.04; }
      else if (n < 0.8) { amount = 0.02; }
      else if (n < 0.99) { amount = 0.005; }
      else { amount = 0; }
    }

    return NProgress.set(clamp(n + amount, 0, 0.994));
  };

  NProgress.trickle = function() {
    return NProgress.inc();
  };

  /**
   * Waits for all supplied promises, native or jQuery, and
   * increases the progress as the promises settle.
   *
   * @param promise Promise
   */
  NProgress.promise = function(promise) {
    if (!hasDOM() || !promise || (promise.state && promise.state() === 'resolved')) {
      return this;
    }
    if (typeof promise.then !== 'function') {
      throw new TypeError('NProgress.promise() needs a promise');
    }

    NProgress.start();

    var batch = promises;
    batch.initial++;
    batch.current++;

    function settle() {
      // The bar was removed since: this promise no longer counts.
      if (batch !== promises) return;

      batch.current--;
      var ratio = (batch.initial - batch.current) / batch.initial;

      if (batch.current === 0) {
        batch.initial = 0;
        NProgress.done();
      } else if (NProgress.isStarted() && ratio > NProgress.status) {
        NProgress.set(ratio);
      }
    }

    promise.then(settle, settle);

    return this;
  };

  /**
   * (Internal) renders the progress bar markup based on the `template`
   * setting.
   */

  NProgress.render = function(fromStart) {
    var progress = document.getElementById('nprogress');
    if (progress) return progress;

    document.documentElement.classList.add('nprogress-busy');

    progress = document.createElement('div');
    progress.id = 'nprogress';
    progress.innerHTML = Settings.template;

    var bar     = findPart(progress, Settings.barSelector, '.bar') || progress.firstElementChild,
        spinner = findPart(progress, Settings.spinnerSelector, '.spinner'),
        parent  = findParent();

    if (bar) placeBar(bar, fromStart ? 0 : NProgress.status || 0);
    if (spinner && !Settings.showSpinner) spinner.parentNode.removeChild(spinner);

    releaseParent();
    if (parent && parent !== document.body) {
      customParent = parent;
      parent.classList.add('nprogress-custom-parent');
    }

    // There is no body yet when called from a script in the <head>.
    (parent || document.body || document.documentElement).appendChild(progress);
    return progress;
  };

  /**
   * Removes the element at once, and stops the progress. Opposite of render().
   */

  NProgress.remove = function() {
    clearTimeout(trickleTimer);
    clearTimeout(doneTimer);
    trickleTimer = doneTimer = null;
    promises = { initial: 0, current: 0 };
    NProgress.status = null;

    if (!hasDOM()) return;

    document.documentElement.classList.remove('nprogress-busy');
    releaseParent();

    var progress = document.getElementById('nprogress');
    if (!progress) return;

    // It may have been shown by another copy of the library.
    progress.parentNode.classList.remove('nprogress-custom-parent');
    progress.parentNode.removeChild(progress);
  };

  /**
   * Checks if the progress bar is rendered.
   */

  NProgress.isRendered = function() {
    return hasDOM() && !!document.getElementById('nprogress');
  };

  /**
   * Determine which positioning CSS rule to use. Every browser has 3D
   * transforms now; set `positionUsing` to choose another one.
   */

  NProgress.getPositioningCSS = function() {
    return 'translate3d';
  };

  /**
   * Helpers
   */

  function hasDOM() {
    return typeof document !== 'undefined';
  }

  function clamp(n, min, max) {
    if (n < min) return min;
    if (n > max) return max;
    return n;
  }

  /**
   * (Internal) finds the bar or the spinner in the template. The class is
   * there for the default template, which has no `role`: `bar` and `spinner`
   * are not valid ARIA roles.
   */

  function findPart(progress, selector, className) {
    return progress.querySelector(selector) || progress.querySelector(className);
  }

  /**
   * (Internal) the `parent` setting as an element, `null` if it is not in the page.
   */

  function findParent() {
    var parent = Settings.parent;
    if (typeof parent === 'string') return document.querySelector(parent);
    return parent && parent.isConnected !== false ? parent : null;
  }

  function releaseParent() {
    if (customParent) customParent.classList.remove('nprogress-custom-parent');
    customParent = null;
  }

  /**
   * (Internal) returns the CSS property that positions the bar, and its value
   * for `n` (`0..1`).
   */

  function barPosition(n) {
    var percentage = (-1 + n) * 100 + '%',
        using      = Settings.positionUsing || NProgress.getPositioningCSS();

    if (using === 'margin') return { name: 'marginLeft', value: percentage };
    if (using === 'translate') return { name: 'transform', value: 'translate(' + percentage + ',0)' };
    return { name: 'transform', value: 'translate3d(' + percentage + ',0,0)' };
  }

  function placeBar(bar, n) {
    var position = barPosition(n);
    bar.style[position.name] = position.value;
  }

  /**
   * (Internal) moves the bar to `n`, with a CSS transition.
   *
   * The browser must have seen the starting point of a bar that never moved,
   * or there is no transition. Reading a computed style is enough for that,
   * and only once: `offsetWidth` lays out the whole page each time.
   */

  function moveBar(bar, n) {
    var speed    = Settings.speed,
        property = barPosition(n).name === 'marginLeft' ? 'margin-left' : 'transform';

    if (!bar.nprogressMoved) void window.getComputedStyle(bar).opacity;
    bar.nprogressMoved = true;

    bar.style.transition = property + ' ' + speed + 'ms ' + Settings.easing + ', opacity ' + speed + 'ms linear';
    placeBar(bar, n);
  }

  /**
   * (Internal) waits for the bar to reach the end, fades it out and removes it.
   *
   * The parts fade one by one rather than all at once through their parent: an
   * `opacity` there would cancel their `z-index`, and a fixed header would
   * cover them.
   */

  function finish(progress, bar) {
    var speed = Settings.speed;

    doneTimer = setTimeout(function() {
      [].forEach.call(progress.children, function(part) {
        if (part !== bar) part.style.transition = 'opacity ' + speed + 'ms linear';
        part.style.opacity = 0;
      });

      doneTimer = setTimeout(function() { NProgress.remove(); }, speed);
    }, speed);
  }

  return NProgress;
});

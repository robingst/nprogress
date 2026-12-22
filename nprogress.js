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
  var DEFAULTS = {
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
    template: '<div class="bar"><div class="peg"></div></div><div class="spinner"><div class="spinner-icon"></div></div>',
    delay: 0,
    direction: 'ltr',
    label: 'Loading',
    failLabel: 'Loading failed',
    announce: false
  };

  var FAIL_HOLD      = 600,  // How long a failed bar stays before it fades out, in ms
      ANNOUNCE_AFTER = 1000; // Shorter loadings are not worth interrupting a screen reader

  var shownCount = 0,
      liveRegion = null;

  return create(DEFAULTS, true);

  /**
   * (Internal) makes an independent bar. The main one is `#nprogress`, the
   * others have the class `nprogress-extra`.
   */

  function create(defaults, isMain) {
    var NProgress = {};

    NProgress.version = '1.1.0';

    var Settings = NProgress.settings = {};
    Object.keys(defaults).forEach(function(key) { Settings[key] = defaults[key]; });

    var trickleTimer  = null,
        showTimer     = null, // Set while `delay` runs
        doneTimer     = null, // Set from the end of the progress until the bar is removed
        announceTimer = null,
        isShown       = false,
        root          = null,
        customParent  = null, // The parent that got the `nprogress-custom-parent` class
        promises      = { initial: 0, current: 0 };

    /**
     * Makes another bar, with its own settings and progress. It starts with a
     * copy of the current settings.
     *
     *     var upload = NProgress.create({ parent: '#upload' });
     */
    NProgress.create = function(options) {
      return create(Settings, false).configure(options);
    };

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

      if (isOrphan()) {
        NProgress.remove();
        return this;
      }

      // `loaded / total` is NaN when the total is unknown: stay in place.
      n = +n;
      if (isNaN(n)) n = NProgress.status || 0;
      n = clamp(n, Settings.minimum, 1);

      if (doneTimer) {
        if (n === 1) return this;
        // The previous bar is still on its way out: start over with a new one.
        NProgress.remove();
      }

      if (showTimer) {
        if (n === 1) NProgress.remove(); // Over before it was shown
        else NProgress.status = n;
        return this;
      }

      var isRendered = NProgress.isRendered(),
          fromStart  = !NProgress.isStarted();

      if (n === NProgress.status && isRendered) return this;

      if (fromStart && n < 1) scheduleAnnounce();

      if (fromStart && n < 1 && !isRendered && Settings.delay > 0) {
        NProgress.status = n;
        showTimer = setTimeout(show, Settings.delay);
        return this;
      }

      var progress = NProgress.render(fromStart);
      NProgress.status = (n === 1 ? null : n);
      moveBar(progress, n);
      if (n === 1) finish(progress, Settings.speed);

      return this;
    };

    /**
     * (Internal) shows the bar now, instead of at the end of `delay`.
     */

    function show() {
      clearTimeout(showTimer);
      showTimer = null;
      if (!hasDOM() || !NProgress.isStarted()) return;
      if (isOrphan()) NProgress.remove();
      else moveBar(NProgress.render(true), NProgress.status);
    }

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
      if (force && showTimer) show();

      return NProgress.set(1);
    };

    /**
     * Ends the progress on a failure: the bar stops, turns red, then fades out. Does
     * nothing if the bar is not started, so a `done()` that follows is harmless.
     *
     *     NProgress.fail();
     */

    NProgress.fail = function() {
      if (!hasDOM() || !NProgress.isStarted()) return this;

      if (!NProgress.isRendered()) {
        NProgress.remove();
        return this;
      }

      var progress = NProgress.render();

      clearTimeout(trickleTimer);
      clearTimeout(announceTimer);
      trickleTimer = announceTimer = null;
      NProgress.status = null;

      progress.classList.add('nprogress-error');
      if (Settings.announce) say(Settings.failLabel);
      finish(progress, Math.max(+Settings.speed, FAIL_HOLD));

      return this;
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
          // Leaves time for a `catch` of the caller to call `fail()`.
          setTimeout(function() {
            if (batch !== promises || batch.current > 0) return;
            batch.initial = 0;
            NProgress.done();
          }, 0);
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
      var progress = findRoot();
      if (progress) return progress;

      // The page may have been replaced with the previous bar in it.
      detach(root);
      releaseParent(customParent);
      customParent = null;

      progress = root = document.createElement('div');
      if (isMain) progress.id = 'nprogress';
      else progress.className = 'nprogress-extra';
      progress.setAttribute('role', 'progressbar');
      if (Settings.label) progress.setAttribute('aria-label', Settings.label);
      progress.innerHTML = Settings.template;

      var parent  = findParent(),
          spinner = findPart(progress, Settings.spinnerSelector, '.spinner');

      if (isRightToLeft(parent || document.documentElement)) progress.classList.add('nprogress-rtl');
      placeBar(progress, fromStart ? 0 : NProgress.status || 0);
      if (!Settings.showSpinner) detach(spinner);

      if (parent && parent !== document.body) {
        customParent = parent;
        parent.classList.add('nprogress-custom-parent');
      }

      if (!isShown) shownCount++;
      isShown = true;
      document.documentElement.classList.add('nprogress-busy');

      // There is no body yet when called from a script in the <head>.
      (parent || document.body || document.documentElement).appendChild(progress);
      return progress;
    };

    /**
     * Removes the element at once, and stops the progress. Opposite of render().
     */

    NProgress.remove = function() {
      [trickleTimer, showTimer, doneTimer, announceTimer].forEach(function(timer) { clearTimeout(timer); });
      trickleTimer = showTimer = doneTimer = announceTimer = null;
      promises = { initial: 0, current: 0 };
      NProgress.status = null;

      if (isShown) shownCount--;
      isShown = false;

      if (!hasDOM()) return;

      if (!shownCount) document.documentElement.classList.remove('nprogress-busy');

      var progress = findRoot(),
          parent   = progress && progress.parentNode; // Maybe shown by another copy of the library

      detach(progress);
      detach(root);
      root = null;
      releaseParent(parent);
      releaseParent(customParent);
      customParent = null;
    };

    /**
     * Checks if the progress bar is rendered.
     */

    NProgress.isRendered = function() {
      return hasDOM() && !!findRoot();
    };

    /**
     * Determine which positioning CSS rule to use. Every browser has 3D
     * transforms now; set `positionUsing` to choose another one.
     */

    NProgress.getPositioningCSS = function() {
      return 'translate3d';
    };

    function findRoot() {
      if (isMain) return document.getElementById('nprogress');
      return isInPage(root) ? root : null;
    }

    function findBar(progress) {
      return findPart(progress, Settings.barSelector, '.bar') || progress.firstElementChild;
    }

    /**
     * (Internal) the `parent` setting as an element, `null` if it is not in the page.
     */

    function findParent() {
      var parent = Settings.parent;
      if (typeof parent === 'string') return document.querySelector(parent);
      return isInPage(parent) ? parent : null;
    }

    /**
     * (Internal) without its parent, the main bar goes in the body. Another bar
     * has no place there: it is about one part of the page.
     */

    function isOrphan() {
      return !isMain && !findParent();
    }

    function isRightToLeft(parent) {
      if (Settings.direction !== 'auto') return Settings.direction === 'rtl';
      var element = parent.closest('[dir]');
      return !!element && element.dir === 'rtl';
    }

    /**
     * (Internal) returns the CSS property that positions the bar, and its value
     * for `n` (`0..1`).
     */

    function barPosition(progress, n) {
      var percentage = (n - 1) * (progress.classList.contains('nprogress-rtl') ? -100 : 100) + '%',
          using      = Settings.positionUsing || NProgress.getPositioningCSS();

      if (using === 'margin') return { name: 'marginLeft', value: percentage };
      if (using === 'translate') return { name: 'transform', value: 'translate(' + percentage + ',0)' };
      return { name: 'transform', value: 'translate3d(' + percentage + ',0,0)' };
    }

    function placeBar(progress, n) {
      var bar      = findBar(progress),
          position = barPosition(progress, n);

      if (bar) bar.style[position.name] = position.value;
    }

    /**
     * (Internal) moves the bar to `n`, with a CSS transition.
     *
     * The browser must have seen the starting point of a bar that never moved,
     * or there is no transition. Reading a computed style is enough for that,
     * and only once: `offsetWidth` lays out the whole page each time.
     */

    function moveBar(progress, n) {
      var bar      = findBar(progress),
          speed    = Settings.speed,
          property = barPosition(progress, n).name === 'marginLeft' ? 'margin-left' : 'transform';

      if (!bar) return;

      if (!bar.nprogressMoved) void window.getComputedStyle(bar).opacity;
      bar.nprogressMoved = true;

      bar.style.transition = property + ' ' + speed + 'ms ' + Settings.easing + ', opacity ' + speed + 'ms linear';
      placeBar(progress, n);
    }

    /**
     * (Internal) waits, then fades the bar out and removes it.
     *
     * The parts fade one by one rather than all at once through their parent: an
     * `opacity` there would cancel their `z-index`, and a fixed header would
     * cover them.
     */

    function finish(progress, wait) {
      var bar   = findBar(progress),
          speed = Settings.speed;

      doneTimer = setTimeout(function() {
        [].forEach.call(progress.children, function(part) {
          if (part !== bar) part.style.transition = 'opacity ' + speed + 'ms linear';
          part.style.opacity = 0;
        });

        doneTimer = setTimeout(function() { NProgress.remove(); }, speed);
      }, wait);
    }

    /**
     * (Internal) tells screen readers that the page is loading, if it lasts.
     */

    function scheduleAnnounce() {
      if (!Settings.announce) return;
      clearTimeout(announceTimer);
      say('');
      announceTimer = setTimeout(function() {
        if (hasDOM() && NProgress.isStarted()) say(Settings.label);
      }, ANNOUNCE_AFTER);
    }

    return NProgress;
  }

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

  function isInPage(element) {
    return !!element && document.documentElement.contains(element);
  }

  function detach(element) {
    if (element && element.parentNode) element.parentNode.removeChild(element);
  }

  /**
   * (Internal) takes the class off a parent, unless it holds another bar.
   */

  function releaseParent(parent) {
    if (!parent) return;
    var hasBar = [].some.call(parent.children, function(child) {
      return child.id === 'nprogress' || child.classList.contains('nprogress-extra');
    });
    if (!hasBar) parent.classList.remove('nprogress-custom-parent');
  }

  /**
   * (Internal) writes in a live region. It must be in the page before its
   * text, or some screen readers miss it: the first call adds it, empty.
   */

  function say(text) {
    if (!isInPage(liveRegion)) {
      liveRegion = document.createElement('div');
      liveRegion.setAttribute('aria-live', 'polite');
      liveRegion.style.cssText = 'position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap';
      (document.body || document.documentElement).appendChild(liveRegion);
    }
    liveRegion.textContent = text;
  }
});

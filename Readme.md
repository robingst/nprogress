NProgress
=========

> Minimalist progress bar

Slim progress bars for Ajax'y applications. Inspired by Google, YouTube, and
Medium.

This is a maintained fork of [rstacruz/nprogress](https://github.com/rstacruz/nprogress),
whose last release dates from 2015. The API is the same: replace the package and
keep your code. [What changed](./History.md).

- 16 bugs fixed, each with a test that fails on the original.
- The bar no longer forces the browser to lay out the page each time it moves.
- [Next.js](#nextjs) in one line, a [React](#react) hook, [several bars](#several-bars) at once, a
  [failed state](#failure), a [delay](#delay) for short loadings.
- TypeScript types included, no dependencies, 2.3 kB minified and gzipped.

Installation
------------

    $ npm install github:robingst/nprogress#v1.1.0

The package is on GitHub only, not on the npm registry. It is still imported as
`nprogress`:

~~~ js
import NProgress from 'nprogress';
import 'nprogress/nprogress.css';
~~~

You no longer need `@types/nprogress`.

Without a bundler, add [nprogress.js](./nprogress.js) and
[nprogress.css](./nprogress.css) to your project:

```html
<script src='nprogress.js'></script>
<link rel='stylesheet' href='nprogress.css'/>
```

Basic usage
-----------

Simply call `start()` and `done()` to control the progress bar.

~~~ js
NProgress.start();
NProgress.done();
~~~

### Next.js

For the App Router, from Next.js 15.3. Import `nprogress/nprogress.css` in the root
layout, then create `instrumentation-client.js` at the root of the app, or in `src`:

~~~ js
import NProgress from 'nprogress';
export { onRouterTransitionStart } from 'nprogress/next';

NProgress.configure({ delay: 150 });
~~~

The bar follows links, `router.push()`, and the back and forward buttons. With a
`loading.js`, it ends when that one appears. A navigation that never shows a page,
such as a `router.push()` to a file to download, ends after 30 seconds: use a plain
link for these.

### React

~~~ js
import { useNProgress } from 'nprogress/react';

function Orders() {
  const { data, isLoading } = useQuery(ordersQuery);
  useNProgress(isLoading);
}
~~~

Several components can be loading at once: the bar ends with the last one. For
another bar than the main one, use `useNProgress(isLoading, bar)`.

### Turbolinks (version 5+)
Ensure you're using Turbolinks 5+, and use 
this: (explained [here](https://github.com/rstacruz/nprogress/issues/8#issuecomment-239107109))

~~~ js
$(document).on('turbolinks:click', function() {
  NProgress.start();
});
$(document).on('turbolinks:render', function() {
  NProgress.done();
  NProgress.remove();
});
~~~

### Turbolinks (version 3 and below)
Ensure you're using Turbolinks 1.3.0+, and use 
this: (explained [here](https://github.com/rstacruz/nprogress/issues/8#issuecomment-23010560))

~~~ js
$(document).on('page:fetch',   function() { NProgress.start(); });
$(document).on('page:change',  function() { NProgress.done(); });
$(document).on('page:restore', function() { NProgress.remove(); });
~~~

### Pjax
Try this: (explained [here](https://github.com/rstacruz/nprogress/issues/22#issuecomment-36540472))

~~~ js
$(document).on('pjax:start', function() { NProgress.start(); });
$(document).on('pjax:end',   function() { NProgress.done();  });
~~~

Ideas
-----

 * Add progress to your Ajax calls! Bind it to the jQuery `ajaxStart` and
 `ajaxStop` events.

 * Make a fancy loading bar even without Turbolinks/Pjax! Bind it to
 `$(document).ready` and `$(window).load`.

Advanced usage
--------------

__Percentages:__ To set a progress percentage, call `.set(n)`, where *n* is a
number between `0..1`.

~~~ js
NProgress.set(0.0);     // Sorta same as .start()
NProgress.set(0.4);
NProgress.set(1.0);     // Sorta same as .done()
~~~

__Incrementing:__ To increment the progress bar, just use `.inc()`. This
increments it with a random amount. This will never get to 100%: use it for
every image load (or similar).

~~~ js
NProgress.inc();
~~~

If you want to increment by a specific value, you can pass that as a parameter:

~~~ js
NProgress.inc(0.2);    // This will get the current status value and adds 0.2 until status is 0.994
~~~

__Force-done:__ By passing `true` to `done()`, it will show the progress bar
even if it's not being shown. (The default behavior is that *.done()* will not
    do anything if *.start()* isn't called)

~~~ js
NProgress.done(true);
~~~

<a name="failure"></a>__Failure:__ When the loading fails, `.fail()` stops the bar where it is, in red, then
fades it out. A `.done()` that follows does nothing, so it can stay in `finally`. The
page still has to say what went wrong.

~~~ js
NProgress.start();
try {
  await save();
} catch (error) {
  NProgress.fail();
} finally {
  NProgress.done();
}
~~~

<a name="several-bars"></a>__Several bars:__ `.create()` makes an independent bar, with a copy of the current
settings.

~~~ js
const upload = NProgress.create({ parent: '#upload', showSpinner: false });
upload.start();
upload.set(0.4);
~~~

It has the class `nprogress-extra` instead of the id `nprogress`. If its parent leaves
the page, it is removed.

__Promises:__ Pass promises, native or jQuery, to show the bar until all of them
are settled.

~~~ js
NProgress.promise(fetch('/api/users'));
NProgress.promise(fetch('/api/posts'));
~~~

A rejected promise ends the bar normally. To show a failure, call `.fail()` in your
`catch`.

__Remove:__ To hide the bar at once, without the animation of `.done()`:

~~~ js
NProgress.remove();
~~~

__Get the status value:__ To get the status value, use `.status`

Configuration
-------------

#### `minimum`
Changes the minimum percentage used upon starting. (default: `0.08`)

~~~ js
NProgress.configure({ minimum: 0.1 });
~~~

#### `template`
You can change the markup using `template`. To keep the progress
bar working, keep an element with the class `bar` in there, or set `barSelector`.
See the [default template] for reference.

~~~ js
NProgress.configure({
  template: "<div class='bar'>...</div>"
});
~~~

#### `easing` and `speed`
Adjust animation settings using *easing* (a CSS easing string)
and *speed* (in ms). (default: `linear` and `200`)

~~~ js
NProgress.configure({ easing: 'ease', speed: 500 });
~~~

#### `trickle`
Turn off the automatic incrementing behavior by setting this to `false`. (default: `true`)

~~~ js
NProgress.configure({ trickle: false });
~~~

#### `trickleSpeed`
Adjust how often to trickle/increment, in ms. (default: `200`)

~~~ js
NProgress.configure({ trickleSpeed: 200 });
~~~

#### `showSpinner`
Turn off loading spinner by setting it to false. (default: `true`)

~~~ js
NProgress.configure({ showSpinner: false });
~~~

#### `parent`
specify this to change the parent container, with a selector or an element. (default: `body`)

~~~ js
NProgress.configure({ parent: '#container' });
~~~

<a name="delay"></a>
#### `delay`
Wait before showing the bar, in ms. A loading that ends sooner shows nothing. (default: `0`)

~~~ js
NProgress.configure({ delay: 150 });
~~~

#### `direction`
Set to `rtl` to go from right to left, or to `auto` to follow the closest `dir`
attribute. (default: `ltr`)

~~~ js
NProgress.configure({ direction: 'auto' });
~~~

#### `label`, `failLabel` and `announce`
Name of the bar for screen readers. With `announce`, they say `label` when a loading
lasts more than a second, and `failLabel` when `.fail()` stops a visible bar. (default: `Loading`,
`Loading failed` and `false`)

~~~ js
NProgress.configure({ announce: true, label: 'Chargement', failLabel: 'Échec du chargement' });
~~~

Customization
-------------

Set these CSS variables on `:root`, or on any parent of the bar:

~~~ css
:root {
  --nprogress-color: #29d;
  --nprogress-error-color: #e5484d;
  --nprogress-height: 2px;
  --nprogress-spinner-size: 18px;
  --nprogress-z-index: 1031;
}
~~~

When the visitor asks for less motion, the bar moves by steps instead of sliding, and
the spinner blinks slowly instead of turning.

The included CSS file is pretty minimal... in fact, feel free to scrap it and
make your own!

Resources
---------

 * [New UI Pattern: Website Loading Bars](http://www.usabilitypost.com/2013/08/19/new-ui-pattern-website-loading-bars/) (usabilitypost.com)

Speed
-----

Measured with `pnpm bench` in Chromium, on a page of 3,000 rows that adds more of
them while the bar moves 50 times:

|                                          | 0.2.0 (master) | this fork |
|------------------------------------------|---------------:|----------:|
| Time in NProgress                        | 133 ms | 6 ms |
| Page layouts, one move per frame         | 51 | 50 |
| Page layouts, five moves per frame       | 251 | 50 |
| Style and layout, five moves per frame   | 391 ms | 144 ms |

With one move per frame, the browser has the same layout to do either way: it is
only no longer done in the middle of your code. The gain in total work comes when
the bar moves several times per frame.

Support
-------

Submit bugs and requests in the [issues](https://github.com/robingst/nprogress/issues).

[default template]: ./nprogress.js
[Turbolinks]: https://github.com/rails/turbolinks

Thanks
------

**NProgress** © 2013-2017, Rico Sta. Cruz. Released under the [MIT License].<br>
Authored by Rico Sta. Cruz with help from [contributors].

> [ricostacruz.com](http://ricostacruz.com) &nbsp;&middot;&nbsp;
> GitHub [@rstacruz](https://github.com/rstacruz) &nbsp;&middot;&nbsp;
> Twitter [@rstacruz](https://twitter.com/rstacruz)

[MIT License]: http://mit-license.org/
[contributors]: http://github.com/rstacruz/nprogress/contributors

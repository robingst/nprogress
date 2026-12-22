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
- TypeScript types included, no dependencies, 1.7 kB minified and gzipped.

Installation
------------

    $ npm install github:robingst/nprogress#v1.0.0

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

__Promises:__ Pass promises, native or jQuery, to show the bar until all of them
are settled.

~~~ js
NProgress.promise(fetch('/api/users'));
NProgress.promise(fetch('/api/posts'));
~~~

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

Customization
-------------

Just edit `nprogress.css` to your liking. Tip: you probably only want to find
and replace occurrences of `#29d`.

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

## v1.1.0 - December 22, 2026

Added:

 * `delay`, to show nothing for short loadings. (#169, #207)
 * `fail()`, which stops the bar in red. (#38, #177)
 * `create()`, for several independent bars. (#131)
 * `nprogress/next`, for the Next.js App Router. (#247)
 * `nprogress/react`, with the `useNProgress()` hook.
 * CSS variables for the colors, the height, the size of the spinner and the `z-index`. (#238)
 * `direction`, to go from right to left. (#143, #206)
 * `label`, `failLabel` and `announce`, for screen readers. The bar now has the `progressbar` role and a name.

Changed:

 * The animations respect the `prefers-reduced-motion` setting of the visitor.
 * The package has an `exports` field: files that are not meant to be imported no longer can be.
 * `promise()` ends the bar just after the last promise settles, so that a `catch` can call `fail()`.

## v1.0.0 - December 22, 2026

First version of this fork, based on the master branch of
[rstacruz/nprogress](https://github.com/rstacruz/nprogress). Numbers refer to its issues and pull requests.

Fixed:

 * `start()` called shortly after `done()` shows a bar that stays, instead of one that fades out and disappears.
 * `start()` called several times no longer speeds up the bar.
 * `remove()` stops the progress, the bar no longer comes back by itself. (#66)
 * `minimum: 0` no longer blocks the bar. (#257)
 * `set(NaN)`, as in `loaded / total` with an unknown total, no longer leaves the bar on screen forever.
 * The bar goes in the body when `parent` is not in the page, instead of throwing an error or staying invisible. (#103, #191, #246)
 * The parent gets its class removed even if the `parent` setting changed in the meantime.
 * No error when `barSelector` matches nothing in the template. (#241)
 * `promise()` takes native promises. (#166)
 * `promise()` no longer moves the bar backwards, nor brings it back after `remove()`. A promise that never settles no longer blocks the next ones after `remove()`.
 * Calls on the server do nothing, instead of throwing an error. (#159)
 * `trickle: false` applies to a bar already shown.
 * A fixed header no longer covers the bar while it fades out. (#56, #138, #224)
 * The bar takes no room in a flex or grid page. (#223)
 * A custom parent keeps its own `position`, such as `fixed` for a modal.
 * No more invalid ARIA roles in the default template. (#180, #183, #232)

Faster:

 * No forced layout when the bar moves. (#222)
 * Only the position and the opacity of the bar are animated, instead of `all`.

Added: TypeScript types.

To check when upgrading:

 * CSS or scripts that look for `[role="bar"]` or `[role="spinner"]` in the default template should use `.bar` and `.spinner`. Custom templates with these roles keep working.
 * If you wrote your own CSS instead of using `nprogress.css`, copy the `#nprogress` rule to get the fix for flex and grid pages.
 * The bar and the spinner fade out one by one, not their `#nprogress` container. A background of your own on `#nprogress` disappears at once.
 * A custom parent with an explicit `position: static` needs `position: relative`.
 * `status` is `null` after `remove()`.
 * Browsers without `classList` or unprefixed transforms (Internet Explorer 9 and older) are no longer supported.
 * From the npm version 0.2.0, the bar also moves differently: `easing` is `linear` instead of `ease`, `trickleSpeed` is 200 instead of 800, and `trickleRate` is gone. These changes were on master but never released.

## [v0.2.0] - May 13, 2015

This is a maintenance release with cleanups. No functionality changes were introduced.

 * [#93] - Remove jQuery dependency in component ([@slang800])
 * [#120] - Fix the Readme showing a wrong example for `ease` ([@teeceepee])

Minor changes:

 * [#92] - Fix typo in Readme ([@FND])
 * [#90] - Fix typo in Readme ([@mdxs])
 * [#119] - Fix typo in Readme ([@infertux])
 * [#53] - Use `===` instead of `==` ([@drodil])
 * Update test dependencies

## [v0.1.6] - June 25, 2014

 * [#86] - Add support for specifying a different parent container. ([@jonjaques], [#14], [#33], [#39])
 * [#64] - Fix Require.js support ([#75], [#85])
 * [#54] - Fix component support

## [v0.1.5] - June 21, 2014

 * [#82] - Release properly to the npm registry

## [v0.1.4] - June 21, 2014

 * [#65] - Bower: don't download package.json. Fixes browserify + jquery problem. ([@amelon])
 * [#75] - Fix compatibility with Karma. ([@shaqq])
 
Internal changes:

 * [#77] - Use SVG to display Travis-CI badge. ([@Mithgol])
 * [#34] - Readme: update .inc() and .status docs ([@lacivert])
 * [#73] - Readme: update year ([@rwholmes])

## [v0.1.3] - March 26, 2014

 * [#7] - Remove jQuery dependency ([#28], [#17], [@rurjur])
 * [#73] - Update Readme to change year to 2014. ([@rwholmes])

## [v0.1.2] - August 21, 2013

Minor update for proper [Bower] and [Component] support.

 * Add Bower support.
 * Fix Component support and use `component/jquery` as a dependency.

## [v0.1.1] - August 21, 2013

Minor fixes.

 * Removed the busy cursor that occurs when loading.
 * Added support for IE7 to IE9. ([#3], [@markbao])
 * Implement `trickleRate` and `trickleSpeed` options.
 * [#5] - Implement the `showSpinner` option to allow removing the spinner. ([#9], [@rahulcs])
 * Registered as a Component in Component.io.
 * [#8] - Updated the Readme with better Turbolinks instructions.

## v0.1.0 - August 20, 2013

Initial release.

[Bower]: http://bower.io
[Component]: http://component.io
[#119]: https://github.com/rstacruz/nprogress/issues/119
[#120]: https://github.com/rstacruz/nprogress/issues/120
[#14]: https://github.com/rstacruz/nprogress/issues/14
[#17]: https://github.com/rstacruz/nprogress/issues/17
[#28]: https://github.com/rstacruz/nprogress/issues/28
[#33]: https://github.com/rstacruz/nprogress/issues/33
[#34]: https://github.com/rstacruz/nprogress/issues/34
[#39]: https://github.com/rstacruz/nprogress/issues/39
[#3]: https://github.com/rstacruz/nprogress/issues/3
[#54]: https://github.com/rstacruz/nprogress/issues/84
[#5]: https://github.com/rstacruz/nprogress/issues/5
[#64]: https://github.com/rstacruz/nprogress/issues/64
[#65]: https://github.com/rstacruz/nprogress/issues/65
[#73]: https://github.com/rstacruz/nprogress/issues/73
[#75]: https://github.com/rstacruz/nprogress/issues/75
[#77]: https://github.com/rstacruz/nprogress/issues/77
[#7]: https://github.com/rstacruz/nprogress/issues/7
[#82]: https://github.com/rstacruz/nprogress/issues/82
[#84]: https://github.com/rstacruz/nprogress/issues/84
[#85]: https://github.com/rstacruz/nprogress/issues/85
[#86]: https://github.com/rstacruz/nprogress/issues/86
[#8]: https://github.com/rstacruz/nprogress/issues/8
[#90]: https://github.com/rstacruz/nprogress/issues/90
[#92]: https://github.com/rstacruz/nprogress/issues/92
[#93]: https://github.com/rstacruz/nprogress/issues/93
[#9]: https://github.com/rstacruz/nprogress/issues/9
[@slang800]: https://github.com/slang800
[@teeceepee]: https://github.com/teeceepee
[@FND]: https://github.com/FND
[@mdxs]: https://github.com/mdxs
[@infertux]: https://github.com/infertux
[@jonjaques]: https://github.com/jonjaques
[@amelon]: https://github.com/amelon
[@shaqq]: https://github.com/shaqq
[@Mithgol]: https://github.com/Mithgol
[@lacivert]: https://github.com/lacivert
[@rwholmes]: https://github.com/rwholmes
[@rurjur]: https://github.com/rurjur
[@markbao]: https://github.com/markbao
[@rahulcs]: https://github.com/rahulcs
[v0.1.6]: https://github.com/rstacruz/nprogress/compare/v0.1.5...v0.1.6
[v0.1.5]: https://github.com/rstacruz/nprogress/compare/v0.1.4...v0.1.5
[v0.1.4]: https://github.com/rstacruz/nprogress/compare/v0.1.3...v0.1.4
[v0.1.3]: https://github.com/rstacruz/nprogress/compare/v0.1.2...v0.1.3
[v0.1.2]: https://github.com/rstacruz/nprogress/compare/v0.1.1...v0.1.2
[v0.1.1]: https://github.com/rstacruz/nprogress/compare/v0.1.0...v0.1.1
[#53]: https://github.com/rstacruz/nprogress/issues/53
[v0.2.0]: https://github.com/rstacruz/nprogress/compare/v0.1.6...v0.2.0
[@drodil]: https://github.com/drodil

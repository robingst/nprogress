Testing
-------

    $ pnpm install
    $ pnpm exec playwright install
    $ pnpm test

To run the same tests against another copy of the library:

    $ NPROGRESS_DIR=path/to/folder pnpm test

Releasing
---------

Change the version in `package.json`, `bower.json`, `component.json`, `nprogress.js`
and the install command of the Readme, complete `History.md`, then tag:

    $ git tag v1.0.1 && git push origin master v1.0.1

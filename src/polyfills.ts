/**
 * This file includes polyfills needed by Angular and is loaded before
 * the app. You can add your own extra polyfills to this file.
 */

/**
 * pouchdb-browser pulls in `immediate` (via argsarray/mutation.js), which
 * checks for a Node.js-style global `global` object to look up
 * MutationObserver. Browsers/webpack browser builds don't define one, so
 * without this it throws "ReferenceError: global is not defined" the
 * moment PouchAuthService constructs its PouchDB instance. This is the
 * standard, documented fix used by PouchDB/RxDB's own install docs for
 * Angular/webpack-based apps — alias `global` to `window`.
 */
(window as any).global = window;

import 'zone.js'; // Included with Angular CLI.

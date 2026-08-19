# rolldown / oxc minifier: legacy chunks white screen via Annex B name collision

Minimal reproduction of a runtime crash in Vite 8 + `@vitejs/plugin-legacy` builds,
caused by two oxc minifier behaviors interacting with sloppy-mode semantics.

- **No runtime dependencies.** The entry is 15 lines of plain JS.
- The built legacy chunk is **byte-identical** to the one produced by our real app
  (React 19 + antd 6 + cssinjs), so this extracts the exact trigger.

## Environment

| package | version |
| --- | --- |
| vite | 8.2.1 |
| @vitejs/plugin-legacy | 8.2.3 |
| rolldown | 1.2.3 / 1.2.4 (both affected) |
| default `build.minify` (oxc) | — |

## Reproduce

```bash
pnpm install
pnpm build
pnpm preview
# open http://localhost:4173 in a browser that executes the legacy chunks
# e.g. Chrome 91, or any Electron 13 app (Chromium 91)
```

### Expected

`RESULT:.a` rendered on the page.

### Actual

Blank page, and in the console:

```
Uncaught (in promise) TypeError: Cannot read property '.a' of undefined
```

The legacy chunk executes `Object.keys(obj).forEach(...)` but the callback's
reference to `obj` resolves to an `undefined` binding.

## Root cause (three layers)

1. **oxc mangler name collision.** In the minified legacy chunk, the outer
   `obj` and the block-scoped `function appendStyle` inside the `else` block
   are both renamed to `n`:

   ```js
   n={".a":`red`},r=``,Object.keys(n).forEach(e=>{let t=n[e];
   if(typeof t!=`object`){function n(e,t){r+=e}n(e,t)}})
   ```

   Under pure block scoping (strict mode) this shadowing is harmless — which is
   why modern chunks work fine.

2. **Legacy chunks run in sloppy mode.** ES modules are always strict-mode
   code, but the SystemJS output produced by `@vitejs/plugin-legacy` carries no
   `"use strict"` directive.

3. **Annex B.3.3 function hoisting.** In sloppy mode, a block-level function
   declaration also creates a `var`-like binding at function scope. The hoisted
   `function n` clobbers the outer `n` (the object) inside the forEach callback,
   so `n[e]` reads the wrong binding and throws.

Layer 1 is reproducible with plain rolldown (no vite/plugin-legacy involved),
see `scripts/rolldown-direct.mjs`:

```bash
node scripts/rolldown-direct.mjs
```

## Workaround

Set `build.minify: 'terser'` in `vite.config.js`. Terser does not create the
collision and does not strip directives.

## Proposed fix (vite / plugin-legacy)

Legacy chunks derive from ES modules and should keep strict-mode semantics.
Injecting `"use strict";` as the first line of every legacy chunk in
`generateBundle` (after the minifier ran, since the minifier also strips
directives) fixes the crash and restores semantic parity with modern chunks.

## Verified with

Electron 13 (Chromium 91.0.4472.164) — deterministic white screen without the
fix, correct rendering with it.

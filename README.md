# React Aria reads the locale while its module loads

`useDefaultLocale.ts` calls `getDefaultLocale()` at module scope, so importing a component that reaches the i18n code creates the first `Intl` objects of the page before anything renders. This compares the published package with the same bundle where the locale is read by the first component that needs it.

```sh
npm install
npx playwright install chromium
npm run build
npm run repro
```

```
Loading and running the bundle, Chromium 161.0.8219.4, 11 runs
shipped       median 7.5 ms (7.2-7.9)
on-first-use  median 2.8 ms (2.7-3.1)
```

Measured with react-aria-components 1.23.0 on an Apple M4, without CPU throttling, in a new browser for every run: only the first `Intl` object of a process loads ICU's data.

import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const ORIGIN = 'http://react-aria.test';
const RUNS = 11;
const results = { shipped: [], 'on-first-use': [] };
const median = (values) => values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)];

const measure = async (name) => {
  // A new browser each time: only the first Intl object of a process loads ICU's data.
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const script = await readFile(`dist/${name}.js`, 'utf8');
  await page.route(`${ORIGIN}/**`, (route) =>
    route.request().url().endsWith('.js')
      ? route.fulfill({ body: script, contentType: 'text/javascript' })
      : route.fulfill({
          body: `<script>performance.mark('start')</script><script src="/entry.js"></script><script>performance.measure('load', 'start')</script>`,
          contentType: 'text/html',
        }),
  );
  await page.goto(ORIGIN);
  const duration = await page.evaluate(() => performance.getEntriesByName('load')[0].duration);
  const version = browser.version();
  await browser.close();

  return { duration, version };
};

let chromiumVersion = '';
for (let run = 0; run < RUNS; run += 1) {
  for (const name of Object.keys(results)) {
    const { duration, version } = await measure(name);
    chromiumVersion = version;
    results[name].push(duration);
  }
}

console.log(`Loading and running the bundle, Chromium ${chromiumVersion}, ${RUNS} runs`);
for (const [name, values] of Object.entries(results)) {
  console.log(`${name.padEnd(13)} median ${median(values).toFixed(1)} ms (${Math.min(...values).toFixed(1)}-${Math.max(...values).toFixed(1)})`);
}

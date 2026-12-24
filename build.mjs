import { build } from 'esbuild';
import { readFile } from 'node:fs/promises';

// The same module, but the locale is read by the first component that needs it.
const onFirstUse = {
  name: 'on-first-use',
  setup({ onLoad }) {
    onLoad({ filter: /i18n\/useDefaultLocale\.(mjs|js)$/ }, async ({ path }) => {
      const source = await readFile(path, 'utf8');
      const [declaration, variable, call] = source.match(/^let (\$[\w$]+currentLocale) = (\$[\w$]+\(\));$/m);
      const contents = source
        .replace(declaration, () => `let ${variable};`)
        .replace(`(${variable});`, () => `(() => (${variable} ??= ${call}));`);

      return { contents, loader: 'js' };
    });
  },
};

for (const [name, plugins] of [
  ['shipped', []],
  ['on-first-use', [onFirstUse]],
]) {
  await build({
    bundle: true,
    define: { 'process.env.NODE_ENV': '"production"' },
    entryPoints: ['src/entry.js'],
    format: 'iife',
    minify: true,
    outfile: `dist/${name}.js`,
    plugins,
  });
}

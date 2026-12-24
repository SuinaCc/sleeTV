import { build } from '../node_modules/.pnpm/esbuild@0.28.2/node_modules/esbuild/lib/main.js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
const alias = {
  'assets://js/lib/cheerio.min.js': path.join(dir, 'vendor/cheerio.min.js'),
  'assets://js/lib/crypto-js.js': path.join(dir, 'vendor/crypto-js.js'),
};
const plugin = {
  name: 'drpy-alias',
  setup(b) {
    b.onResolve({ filter: /^assets:\/\// }, (args) => {
      const p = alias[args.path];
      if (!p) return { errors: [{ text: 'unknown asset alias ' + args.path }] };
      return { path: p };
    });
  },
};
await build({
  entryPoints: [path.join(dir, 'lib/entry.mjs')],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node18',
  outfile: path.join(dir, 'drpy.bundle.cjs'),
  plugins: [plugin],
  logLevel: 'info',
});

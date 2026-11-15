// Builds the Swipas web app (swipas.com/app) from the design's source files in app-src/.
// The design's files share one scope (they were plain <script> tags), so they are joined in
// filename order and compiled together. Output: public/app/app.js and public/app/app.css.
// Runs automatically before `next build` (see "prebuild" in package.json).
import { build } from 'esbuild';
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const src = join(root, 'app-src');
const out = join(root, 'public/app');
mkdirSync(out, { recursive: true });

const files = readdirSync(src).filter((f) => f.endsWith('.jsx')).sort();
const code = [
  "import * as React from 'react';",
  "import * as ReactDOM from 'react-dom/client';",
  // Listing photos and logos are served from /assets (the design looked them up relative to its own file).
  'window.__resources = {};',
  ...files.map((f) => `\n// ── ${f}\n` + readFileSync(join(src, f), 'utf8')),
].join('\n')
  .replace("window.gzAsset = (p) => { const id = window.GZ_ASSET_IDS[p]; return (id && window.__resources && window.__resources[id]) || p; };", "window.gzAsset = (p) => '/' + p;");

if (!code.includes("window.gzAsset = (p) => '/' + p;")) throw new Error('build-app: could not patch gzAsset');

await build({
  stdin: { contents: code, loader: 'jsx', resolveDir: root, sourcefile: 'swipas-app.jsx' },
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2020', 'safari15'],
  define: { 'process.env.NODE_ENV': '"production"' },
  outfile: join(out, 'app.js'),
  logLevel: 'warning',
});

const css = ['styles/design.css', 'styles/web.css'].map((f) => readFileSync(join(src, f), 'utf8'))
  .concat(['phosphor-regular.css', 'phosphor-fill.css', 'phosphor-bold.css'].map((f) => readFileSync(join(root, 'app/styles', f), 'utf8')))
  .join('\n');
writeFileSync(join(out, 'app.css'), css);
console.log(`build-app: ${files.length} source files → public/app/app.js, app.css`);

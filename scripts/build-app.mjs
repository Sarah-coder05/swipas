// Builds the Swipas web app (swipas.com/app) from the design's source files in app-src/.
// The design's files share one scope (they were plain <script> tags), so they are joined in
// filename order and compiled together. Output: public/app/app.js and public/app/app.css.
// Runs automatically before `next build` (see "prebuild" in package.json).
import { build } from 'esbuild';
import { readFileSync, readdirSync, mkdirSync, writeFileSync, cpSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const src = join(root, 'app-src');
const out = join(root, 'public/app');
mkdirSync(out, { recursive: true });

const all = readdirSync(src).filter((f) => f.endsWith('.jsx')).sort();
const css = ['styles/design.css', 'styles/web.css'].map((f) => readFileSync(join(src, f), 'utf8'))
  .concat(['phosphor-regular.css', 'phosphor-fill.css', 'phosphor-bold.css'].map((f) => readFileSync(join(root, 'app/styles', f), 'utf8')))
  .join('\n');

// Two builds from the same design files:
//   preview (swipas.com/app): sample data, no live code.
//   live (the phone app, mobile/www): real accounts and listings through Supabase (21-live.jsx).
async function make(live, outDir) {
  const files = all.filter((f) => live || !f.startsWith('21-'));
  const code = [
    "import * as React from 'react';",
    "import * as ReactDOM from 'react-dom/client';",
    live ? "import { createClient } from '@supabase/supabase-js';" : '',
    // Listing photos and logos are served from /assets (the design looked them up relative to its own file).
    'window.__resources = {};',
    ...files.map((f) => `\n// ── ${f}\n` + readFileSync(join(src, f), 'utf8')),
  ].join('\n')
    .replace("window.gzAsset = (p) => { const id = window.GZ_ASSET_IDS[p]; return (id && window.__resources && window.__resources[id]) || p; };", "window.gzAsset = (p) => '/' + p;");
  if (!code.includes("window.gzAsset = (p) => '/' + p;")) throw new Error('build-app: could not patch gzAsset');
  mkdirSync(outDir, { recursive: true });
  await build({
    stdin: { contents: code, loader: 'jsx', resolveDir: root, sourcefile: 'swipas-app.jsx' },
    bundle: true,
    minify: true,
    format: 'iife',
    target: ['es2020', 'safari15'],
    define: { 'process.env.NODE_ENV': '"production"', GZ_LIVE: live ? 'true' : 'false' },
    outfile: join(outDir, 'app.js'),
    logLevel: 'warning',
  });
  writeFileSync(join(outDir, 'app.css'), css);
  console.log(`build-app: ${files.length} source files → ${outDir.replace(root, '')}`);
}

await make(false, out);

// The phone app also needs its own copy of the page, fonts and images.
const mob = join(root, 'mobile/www');
await make(true, join(mob, 'app'));
writeFileSync(join(mob, 'index.html'), readFileSync(join(out, 'index.html'), 'utf8').replace('<meta name="robots" content="noindex">\n', '').replace('<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, maximum-scale=1">', '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, maximum-scale=1, user-scalable=no">'));
for (const d of ['assets', 'fonts']) cpSync(join(root, 'public', d), join(mob, d), { recursive: true });

// Shown by the phone app when it can't reach www.swipas.com (no internet).
writeFileSync(join(mob, 'offline.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, maximum-scale=1, user-scalable=no">
<title>Swipas</title><style>
html,body{height:100%;margin:0;background:#fff;color:#191c1f;font-family:-apple-system,system-ui,Roboto,Arial,sans-serif}
main{min-height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px;box-sizing:border-box}
img{height:28px;margin-bottom:32px}h1{font-size:24px;font-weight:600;margin:0 0 8px}p{font-size:16px;line-height:1.5;color:#505a63;margin:0 0 28px;max-width:300px}
button{height:52px;padding:0 32px;border:0;border-radius:9999px;background:#191c1f;color:#fff;font-size:17px;font-weight:600}
</style></head><body><main><img src="assets/swipas-logo.svg" alt="Swipas" onerror="this.remove()"><h1>You're offline</h1>
<p>Swipas needs the internet to show listings near you. Check your connection and try again.</p>
<button onclick="location.href='https://www.swipas.com/app-live'">Try again</button></main>
<script>addEventListener('online',function(){location.href='https://www.swipas.com/app-live'})</script></body></html>
`);

// The installed phone app loads this copy from www.swipas.com/app-live (see mobile/capacitor.config.json),
// so changes reach phones the next time Swipas opens, without reinstalling.
const web = join(root, 'public/app-live');
mkdirSync(web, { recursive: true });
for (const f of ['app.js', 'app.css']) cpSync(join(mob, 'app', f), join(web, f));
writeFileSync(join(web, 'index.html'), readFileSync(join(mob, 'index.html'), 'utf8')
  .replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="robots" content="noindex">')
  .replaceAll('/app/app.', '/app-live/app.'));
for (const f of ['favicon.ico']) if (existsSync(join(root, 'app', f))) cpSync(join(root, 'app', f), join(mob, f));

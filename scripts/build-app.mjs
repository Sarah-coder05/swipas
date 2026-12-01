// Builds the Swipas web app (swipas.com/app) from the design's source files in app-src/.
// The design's files share one scope (they were plain <script> tags), so they are joined in
// filename order and compiled together. Output: public/app/app.js and public/app/app.css.
// Runs automatically before `next build` (see "prebuild" in package.json).
import { build } from 'esbuild';
import { readFileSync, readdirSync, mkdirSync, writeFileSync, cpSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { phosphorSubset, readSources } from './icons.mjs';

const root = new URL('..', import.meta.url).pathname;
const src = join(root, 'app-src');
const out = join(root, 'public/app');
mkdirSync(out, { recursive: true });

const all = readdirSync(src).filter((f) => f.endsWith('.jsx')).sort();
// Only the icons the app uses (all builds read the same files, so one subset covers them all).
const icons = phosphorSubset(readSources(['app-src'], /\.jsx$/)).css;
const cssOf = (files) => files.map((f) => readFileSync(join(src, f), 'utf8')).concat([icons]).join('\n');
const css = cssOf(['styles/design.css', 'styles/web.css']);

// Three builds from the same design files:
//   preview (swipas.com/app): sample data, no live code.
//   live (the phone app, mobile/www): real accounts and listings through Supabase (21-live.jsx).
//   web (app.swipas.com): the live app in the computer layout (23–25, design 12).
async function make(live, outDir, web = false) {
  const files = all.filter((f) => (live || !/^2[12]-/.test(f)) && (web || !/^2[345]-/.test(f)));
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
    define: { 'process.env.NODE_ENV': '"production"', GZ_LIVE: live ? 'true' : 'false', GZ_WEB: web ? 'true' : 'false' },
    outfile: join(outDir, 'app.js'),
    logLevel: 'warning',
  });
  writeFileSync(join(outDir, 'app.css'), web ? cssOf(['styles/design.css', 'styles/webapp.css']) : css);
  console.log(`build-app: ${files.length} source files → ${outDir.replace(root, '')}`);
}

await make(false, out);

// The phone app also needs its own copy of the page, fonts and images.
const mob = join(root, 'mobile/www');
await make(true, join(mob, 'app'));
writeFileSync(join(mob, 'index.html'), readFileSync(join(out, 'index.html'), 'utf8').replace('<meta name="robots" content="noindex">\n', '').replace('<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, maximum-scale=1">', '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, maximum-scale=1, user-scalable=no">'));
for (const d of ['assets', 'fonts']) cpSync(join(root, 'public', d), join(mob, d), { recursive: true });

// The offline screen (offline-src/, design: Swipas App Prototype (8)). The phone app shows it
// when it can't reach www.swipas.com (capacitor.config.json "errorPath"); the website's
// service worker (public/sw.js, below) shows it when a page is opened with no internet.
{
  const ofOut = join(root, 'public/offline');
  mkdirSync(ofOut, { recursive: true });
  await build({
    entryPoints: [join(root, 'offline-src/offline.jsx')],
    bundle: true,
    minify: true,
    format: 'iife',
    jsx: 'automatic',
    target: ['es2020', 'safari15'],
    define: { 'process.env.NODE_ENV': '"production"' },
    outfile: join(ofOut, 'offline.js'),
    logLevel: 'warning',
  });
  const ofCss = [
    ...['app/styles/fonts.css', 'app/styles/tokens.css'].map((f) => readFileSync(join(root, f), 'utf8')),
    phosphorSubset(readSources(['offline-src'], /\.jsx$/)).css,   // only the icons the offline screen uses
    readFileSync(join(root, 'offline-src/offline.css'), 'utf8'),
  ].join('\n');
  writeFileSync(join(ofOut, 'offline.css'), ofCss);
  const page = (mode) => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, maximum-scale=1${mode === 'app' ? ', user-scalable=no' : ''}">
<meta name="robots" content="noindex"><meta name="theme-color" content="#ffffff">
<title>Swipas · You're offline</title><link rel="stylesheet" href="/offline/offline.css"></head>
<body data-mode="${mode}"><div id="root"></div><script src="/offline/offline.js"></script></body></html>
`;
  writeFileSync(join(root, 'public/offline.html'), page('web'));
  cpSync(ofOut, join(mob, 'offline'), { recursive: true });
  writeFileSync(join(mob, 'offline.html'), page('app'));

  // Website service worker: saves the offline screen and what it needs, and shows it when a
  // page can't be loaded. Everything else goes straight to the network as normal.
  // The cache name changes whenever the offline screen does, so visitors get the new one.
  const assets = ['/offline.html', '/offline/offline.js', '/offline/offline.css',
    '/assets/swipas-logo-white.svg',
    ...['washer-samsung', 'sneakers-court', 'ac-hisense', 'slides-navy', 'clogs-suede', 'tv-lg50', 'clogs-boston'].map((k) => `/assets/listings/${k}.jpg`),
    '/fonts/saprona-500.ttf', '/fonts/saprona-600.ttf', '/fonts/inter-400-latin.woff2',
    '/fonts/phosphor-normal.woff2', '/fonts/phosphor-fill-normal.woff2', '/fonts/phosphor-bold-normal.woff2'];
  const ver = createHash('sha256').update(readFileSync(join(ofOut, 'offline.js'))).update(ofCss).update(page('web')).digest('hex').slice(0, 10);
  writeFileSync(join(root, 'public/sw.js'), `// Generated by scripts/build-app.mjs. Shows the offline screen when a page can't load.
const CACHE = 'swipas-offline-${ver}';
const ASSETS = ${JSON.stringify(assets)};
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith('swipas-offline-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match('/offline.html')));
  } else if (ASSETS.includes(url.pathname)) {
    e.respondWith(fetch(req).catch(() => caches.match(url.pathname)));
  }
});
`);
  console.log('build-app: offline screen → public/offline, mobile/www/offline.html, public/sw.js');
}

// The installed phone app loads this copy from www.swipas.com/app-live (see mobile/capacitor.config.json),
// so changes reach phones the next time Swipas opens, without reinstalling.
const web = join(root, 'public/app-live');
mkdirSync(web, { recursive: true });
for (const f of ['app.js', 'app.css']) cpSync(join(mob, 'app', f), join(web, f));
writeFileSync(join(web, 'index.html'), readFileSync(join(mob, 'index.html'), 'utf8')
  .replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="robots" content="noindex">')
  .replaceAll('/app/app.', '/app-live/app.'));
for (const f of ['favicon.ico']) if (existsSync(join(root, 'app', f))) cpSync(join(root, 'app', f), join(mob, f));

// app.swipas.com: the live app in the computer layout. next.config.ts sends that address here.
{
  const out = join(root, 'public/web-app');
  await make(true, out, true);
  writeFileSync(join(out, 'index.html'), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#000000">
<meta name="color-scheme" content="only light">
<meta name="robots" content="noindex">
<title>Swipas</title>
<meta name="description" content="Buy and sell secondhand with people near you in Abuja. Every listing lasts 24 hours.">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="apple-touch-icon" href="/apple-icon.png">
<link rel="stylesheet" href="/web-app/app.css">
</head>
<body>
<div id="root"></div>
<script src="/web-app/app.js"></script>
</body>
</html>
`);
}

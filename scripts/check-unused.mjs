// npm run check:unused — run before every push. Lists code nothing uses any more:
//   1. CSS classes defined in our stylesheets but never written in a component or page
//   2. TypeScript locals and imports that are never used (tsc --noUnusedLocals)
//   3. Exports from lib/ and components/ that nothing uses at all
//   4. Functions and constants in app-src/ (the phone app) that nothing references
// Some hits can be false alarms (a class built from parts, like 'is-' + status), so read the
// list before deleting. Exit code 1 when anything is found.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { execSync } from 'node:child_process';

const root = new URL('..', import.meta.url).pathname;
const walk = (dir, ok) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  if (['node_modules', '.next', '.git', 'public', 'mobile'].includes(f)) return [];
  return statSync(p).isDirectory() ? walk(p, ok) : ok(p) ? [p] : [];
});
const read = (p) => readFileSync(p, 'utf8');
const rel = (p) => relative(root, p);
let found = 0;
const report = (title, items) => {
  if (!items.length) { console.log(`✓ ${title}: none`); return; }
  found += items.length;
  console.log(`✗ ${title} (${items.length}):`);
  for (const i of items) console.log('   ' + i);
};

/* 1. CSS classes */
// Classes that libraries add while the page runs, so they never appear in our code.
const RUNTIME = /^(ProseMirror(-.*)?|is-editor-empty|tiptap)$/;
const code = (dirs) => dirs.flatMap((d) => walk(join(root, d), (p) => /\.(tsx?|jsx?|mjs|html)$/.test(p)));
const word = (src, name) => new RegExp(`(^|[^\\w-])${name.replace(/[-]/g, '\\-')}($|[^\\w-])`).test(src);
function unusedClasses(cssFiles, srcFiles) {
  const src = srcFiles.map(read).join('\n');
  const out = [];
  for (const f of cssFiles) {
    const css = read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\([^)]*\)/g, '');
    const names = new Set();
    // Class names in selectors only (skip declarations like "1.5em" or "0.85").
    for (const block of css.split('}')) {
      const sel = block.split('{').slice(0, -1).join('{');
      for (const m of sel.matchAll(/\.(-?[a-zA-Z_][\w-]*)/g)) names.add(m[1]);
    }
    for (const n of names) if (!word(src, n) && !RUNTIME.test(n)) out.push(`${rel(f)}  .${n}`);
  }
  return out;
}
const siteCss = ['app/styles/site.css', 'app/styles/pages.css', 'app/styles/loader.css', 'app/styles/app.css', 'app/admin/admin.css'].map((f) => join(root, f));
const appCss = readdirSync(join(root, 'app-src/styles')).filter((f) => f.endsWith('.css')).map((f) => join(root, 'app-src/styles', f));
const offCss = walk(join(root, 'offline-src'), (p) => p.endsWith('.css'));
report('Unused CSS classes (website and admin)', unusedClasses(siteCss, code(['app', 'components', 'lib'])));
report('Unused CSS classes (phone app)', unusedClasses(appCss, code(['app-src'])));
report('Unused CSS classes (offline screen)', unusedClasses(offCss, code(['offline-src'])));

/* 2. TypeScript */
try {
  execSync('npx tsc --noEmit --noUnusedLocals -p .', { cwd: root, stdio: 'pipe' });
  report('Unused TypeScript locals and imports', []);
} catch (e) {
  const lines = String(e.stdout).split('\n').filter((l) => /TS6133|TS6192|TS6196|TS6198/.test(l));
  report('Unused TypeScript locals and imports', lines);
}

/* 3. Exports nobody imports */
const tsFiles = walk(root, (p) => /\.(tsx?)$/.test(p) && !p.endsWith('.d.ts'));
const allTs = tsFiles.map((p) => [p, read(p)]);
const deadExports = [], localOnly = [];
for (const [p, src] of allTs) {
  if (!/\/(lib|components)\//.test(p)) continue;
  for (const m of src.matchAll(/export (?:async )?(?:function|const|let|type|interface|class) ([A-Za-z_]\w*)/g)) {
    const name = m[1];
    const usedElsewhere = allTs.some(([q, s]) => q !== p && word(s, name));
    const usedInside = src.split(new RegExp(`\\b${name}\\b`)).length - 1 > 1;
    if (!usedElsewhere && !usedInside) deadExports.push(`${rel(p)}  ${name}`);
    else if (!usedElsewhere) localOnly.push(name);
  }
}
report('Exports nothing uses', deadExports);
// Harmless (no extra download), just tidier without "export":
if (localOnly.length) console.log(`  note: ${localOnly.length} exports are only used inside their own file`);

/* 4. Phone app (app-src shares one scope, so names are looked up across all files) */
const appFiles = readdirSync(join(root, 'app-src')).filter((f) => f.endsWith('.jsx')).map((f) => [f, read(join(root, 'app-src', f))]);
const appSrc = appFiles.map(([, s]) => s.split('\n').filter((l) => !/^Object\.assign\(window/.test(l)).join('\n')).join('\n');
const deadApp = [];
for (const [f, src] of appFiles) {
  for (const m of src.matchAll(/^(?:async )?function ([A-Za-z_]\w*)|^(?:const|let) ([A-Za-z_]\w*) =/gm)) {
    const name = m[1] || m[2];
    if ((appSrc.match(new RegExp(`\\b${name}\\b`, 'g')) || []).length <= 1) deadApp.push(`app-src/${f}  ${name}`);
  }
}
report('Phone app functions and constants nothing uses', deadApp);

console.log(found ? `\n${found} thing(s) to look at.` : '\nNothing unused found.');
process.exit(found ? 1 : 0);

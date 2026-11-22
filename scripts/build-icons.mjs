// Writes app/styles/icons.css: the Phosphor icons the website and admin use (see icons.mjs).
// Runs before `next build` and `next dev`. Commit the result too, so a fresh checkout works.
import { writeFileSync } from 'node:fs';
import { phosphorSubset, readSources } from './icons.mjs';

const { css, kept, total } = phosphorSubset(readSources(['app', 'components', 'lib']));
writeFileSync(new URL('../app/styles/icons.css', import.meta.url), css);
console.log(`build-icons: ${kept} of ${total} icon rules → app/styles/icons.css (${(css.length / 1024).toFixed(1)} KB)`);

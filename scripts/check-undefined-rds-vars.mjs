/**
 * Governance: every `var(--rds-*)` used WITHOUT a fallback must be defined somewhere
 * (token builder in raaghu-react-themes, an SCSS/CSS declaration, or a TS/TSX style object).
 * An undefined custom property with no fallback makes the whole declaration invalid
 * (transparent colours, collapsed sizes).
 *
 * Fails when a name appears that is not in scripts/undefined-rds-vars-baseline.txt.
 *
 * Usage: node scripts/check-undefined-rds-vars.mjs
 *        node scripts/check-undefined-rds-vars.mjs --inventory      (list every hit)
 *        node scripts/check-undefined-rds-vars.mjs --with-fallback  (also list undefined names that have a fallback)
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.join(__dirname, '..');
const BASELINE_FILE = path.join(__dirname, 'undefined-rds-vars-baseline.txt');
const INVENTORY = process.argv.includes('--inventory');
const WITH_FALLBACK = process.argv.includes('--with-fallback');

const SCAN_DIRS = ['raaghu-elements', 'raaghu-components', 'raaghu-layouts', 'raaghu-pages', 'raaghu-react-themes', 'src', '.storybook'];
const EXT_RE = /\.(scss|css|ts|tsx)$/;
const SKIP_DIRS = new Set(['node_modules', 'dist', 'storybook-static', 'coverage']);

function walk(dir, files = []) {
  if (!fs.existsSync(dir)) return files;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(full, files);
    } else if (EXT_RE.test(entry.name) && !entry.name.endsWith('.d.ts')) {
      files.push(full);
    }
  }
  return files;
}

/** Strip block and line comments (keeps line numbers). */
function stripComments(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:'"`])\/\/[^\n]*/g, (m, p1) => p1 + ' '.repeat(m.length - p1.length));
}

const NAME = '--rds-[A-Za-z0-9_-]+';
// Declarations: `--rds-x:` (scss/css) or `'--rds-x':` / `"--rds-x":` (TS objects) or setProperty('--rds-x'
const DEF_RE = new RegExp(`(${NAME})(#\\{|\\$\\{)?['"\`]?\\s*:`, 'g');
const SETPROP_RE = new RegExp(`setProperty\\(\\s*['"\`](${NAME})`, 'g');
// Uses: var(--rds-x  followed by ) or , (interpolated names are skipped)
const USE_RE = new RegExp(`var\\(\\s*(${NAME})(#\\{|\\$\\{)?\\s*([,)])?`, 'g');

const defined = new Set();
const definedPrefixes = [];
const uses = []; // { name, file, line, fallback }

const files = SCAN_DIRS.flatMap((d) => walk(path.join(REPO_ROOT, d)));
for (const file of files) {
  const rel = path.relative(REPO_ROOT, file).split(path.sep).join('/');
  const src = stripComments(fs.readFileSync(file, 'utf8'));
  for (const m of src.matchAll(DEF_RE)) {
    if (m[2]) definedPrefixes.push(m[1]);
    else defined.add(m[1]);
  }
  for (const m of src.matchAll(SETPROP_RE)) defined.add(m[1]);
  // Template keys in the token builder, e.g. vars[`--rds-breakpoint-${key}`]
  for (const m of src.matchAll(new RegExp(`\`(${NAME})\\$\\{`, 'g'))) definedPrefixes.push(m[1]);
  for (const m of src.matchAll(USE_RE)) {
    if (m[2]) continue; // interpolated name — cannot resolve statically
    const line = src.slice(0, m.index).split('\n').length;
    uses.push({ name: m[1], file: rel, line, fallback: m[3] === ',' });
  }
}

const isDefined = (name) => defined.has(name) || definedPrefixes.some((p) => name.startsWith(p));

const undefinedNoFallback = new Map();
const undefinedWithFallback = new Set();
for (const u of uses) {
  if (isDefined(u.name)) continue;
  if (u.fallback) {
    undefinedWithFallback.add(u.name);
    continue;
  }
  if (!undefinedNoFallback.has(u.name)) undefinedNoFallback.set(u.name, []);
  undefinedNoFallback.get(u.name).push(`${u.file}:${u.line}`);
}

const baseline = new Set(
  fs.existsSync(BASELINE_FILE)
    ? fs.readFileSync(BASELINE_FILE, 'utf8').split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'))
    : [],
);

const names = [...undefinedNoFallback.keys()].sort();
const fresh = names.filter((n) => !baseline.has(n));

console.log('undefined --rds-* var scan complete');
console.log(`  Undefined, no fallback  : ${names.length} (baseline ${baseline.size})`);
console.log(`  Undefined, with fallback: ${undefinedWithFallback.size} (informational)`);
if (INVENTORY) names.forEach((n) => console.log(`  ${n}  ${undefinedNoFallback.get(n).join(', ')}`));
if (WITH_FALLBACK) [...undefinedWithFallback].sort().forEach((n) => console.log(`  (fallback) ${n}`));

if (fresh.length) {
  console.error('\nFAIL: var(--rds-*) used without a fallback but never defined:');
  fresh.forEach((n) => console.error(`  ${n}  ${undefinedNoFallback.get(n).join(', ')}`));
  console.error('\nFix: add the token to raaghu-react-themes/tokens/build-rds-css-vars.ts (both modes), or give the var() a fallback.');
  process.exit(1);
}
console.log('\nPASS: no new undefined --rds-* vars without a fallback');

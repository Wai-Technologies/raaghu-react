#!/usr/bin/env node
/**
 * Package guardrails: run after `npm run build`. Packs the package (dry run) and fails when a
 * budget is exceeded or the published files are wrong. Budgets are based on measured values;
 * raise one only in a reviewed PR that explains which feature needs it.
 *
 * Usage: node scripts/check-package.mjs
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

<<<<<<< HEAD
/** Raised for the tree grid (`@waiin/raaghu-react/treegrid`): about +320 kB tarball, +1.05 MB unpacked, +316 files, +17 kB CSS; then +52 kB unpacked and +16 kB components.json for RdsCompDoughnutChart3D; then +18 kB unpacked, +8 files, +1.4 kB CSS for RdsCompCylinder3dChart; then +23 kB tarball, +58 kB unpacked, +19 files, +2 kB CSS, +4 kB components.json for RdsComp3DPyramidChart; then +12 kB tarball, +101 kB unpacked, +20 files, +10 kB CSS for RdsCompDateRangePicker; then RdsWatermark; then RdsOtpInput (CI measured ~2.031 MB tarball, ~8.437 MB unpacked); then RdsSplitter (CI measured ~2.039 MB tarball, ~8.467 MB unpacked, 1632 files, ~930.4 kB CSS). */
=======
/** Raised for the tree grid (`@waiin/raaghu-react/treegrid`): about +320 kB tarball, +1.05 MB unpacked, +316 files, +17 kB CSS; then +52 kB unpacked and +16 kB components.json for RdsCompDoughnutChart3D; then +18 kB unpacked, +8 files, +1.4 kB CSS for RdsCompCylinder3dChart; then +23 kB tarball, +58 kB unpacked, +19 files, +2 kB CSS, +4 kB components.json for RdsComp3DPyramidChart; then +12 kB tarball, +101 kB unpacked, +20 files, +10 kB CSS for RdsCompDateRangePicker; then RdsWatermark; then RdsOtpInput (CI measured ~2.031 MB tarball, ~8.437 MB unpacked); then RdsSplitter (CI measured ~2.033 MB tarball, ~8.445 MB unpacked). */
>>>>>>> 5fdde684defda626e48de77ab9c16172f981b999
const BUDGETS = {
  tarballBytes: 2_050_000,
  unpackedBytes: 8_470_000,
  // 1_170 -> 1_182 for the charts-3d subpath, then +338 for the tree grid.
  fileCount: 1_640,
  cssBytes: 935_000,
  largestFileBytes: 200_000,
};

/** Published files allowed to exceed `largestFileBytes`, each with its own limit. */
const LARGE_FILE_LIMITS = {
  'dist/raaghu-react.css': BUDGETS.cssBytes,
  'docs/ai/components.json': 400_000,
  'dist/vendor/emojibase-data/en/data.json.mjs': 240_000,
  'dist/vendor/emojibase-data/en/data.json.cjs': 240_000,
};

/** Runtime dependencies every client installs. Changing this list needs a reviewed PR. */
const ALLOWED_DEPENDENCIES = ['clsx', 'dompurify'];

const FORBIDDEN = /(\.(test|spec|stories|story|figma)\.)|(^|\/)(\.storybook|coverage|__mocks__|__tests__)\//;

const root = process.cwd();
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const pack = JSON.parse(
  execSync('npm pack --dry-run --json --ignore-scripts', { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
)[0];
const files = pack.files.map((f) => ({ path: f.path.split(path.sep).join('/'), size: f.size }));
const errors = [];
const fail = (message) => errors.push(message);
const kb = (n) => `${(n / 1000).toFixed(1)} kB`;

const over = (label, actual, limit) => {
  if (actual > limit) fail(`${label}: ${actual} > budget ${limit}`);
  console.log(`${actual > limit ? '✗' : '✓'} ${label}: ${actual} (budget ${limit})`);
};
over('Tarball bytes', pack.size, BUDGETS.tarballBytes);
over('Unpacked bytes', pack.unpackedSize, BUDGETS.unpackedBytes);
over('Published files', pack.entryCount, BUDGETS.fileCount);
over('dist/raaghu-react.css bytes', files.find((f) => f.path === 'dist/raaghu-react.css')?.size ?? 0, BUDGETS.cssBytes);

for (const f of files) {
  if (FORBIDDEN.test(f.path)) fail(`Development file published: ${f.path}`);
  const limit = LARGE_FILE_LIMITS[f.path] ?? BUDGETS.largestFileBytes;
  if (f.size > limit) fail(`Large file: ${f.path} is ${kb(f.size)} (limit ${kb(limit)})`);
}

const published = new Set(files.map((f) => f.path));
const targets = (value) =>
  typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(targets) : [];
for (const [subpath, value] of Object.entries(pkg.exports)) {
  for (const target of targets(value)) {
    if (!published.has(target.replace(/^\.\//, ''))) fail(`exports["${subpath}"] points to an unpublished file: ${target}`);
  }
}

const deps = Object.keys(pkg.dependencies ?? {}).sort();
if (deps.join() !== [...ALLOWED_DEPENDENCIES].sort().join()) {
  fail(`dependencies changed: [${deps}] (allowed: [${ALLOWED_DEPENDENCIES}]). Update ALLOWED_DEPENDENCIES in a reviewed PR.`);
}

const declared = new Set([...deps, ...Object.keys(pkg.peerDependencies ?? {})]);
const bare = /(?:from\s*|import\s*\(\s*|require\(\s*|import\s+)['"]([^'"./][^'"]*)['"]/g;
const packageName = (spec) => spec.split('/').slice(0, spec.startsWith('@') ? 2 : 1).join('/');
for (const f of files.filter((x) => x.path.startsWith('dist/') && /\.(mjs|cjs)$/.test(x.path))) {
  const code = fs.readFileSync(path.join(root, f.path), 'utf8');
  for (const m of code.matchAll(bare)) {
    const name = packageName(m[1]);
    if (!name.startsWith('node:') && !declared.has(name)) fail(`${f.path} imports undeclared package "${name}"`);
  }
}

// Node ESM cannot resolve an extensionless deep import ("dayjs/plugin/x") into a package that has
// no "exports" map, so SSR and Vitest break even though bundlers accept it. Write the ".js".
const hasExportsMap = new Map();
const exportsMapOf = (name) => {
  if (!hasExportsMap.has(name)) {
    const manifest = path.join(root, 'node_modules', name, 'package.json');
    hasExportsMap.set(name, fs.existsSync(manifest) ? Boolean(JSON.parse(fs.readFileSync(manifest, 'utf8')).exports) : true);
  }
  return hasExportsMap.get(name);
};
for (const f of files.filter((x) => x.path.startsWith('dist/') && x.path.endsWith('.mjs'))) {
  const code = fs.readFileSync(path.join(root, f.path), 'utf8');
  for (const m of code.matchAll(bare)) {
    const name = packageName(m[1]);
    const subpath = m[1].slice(name.length);
    if (subpath && !/\.[cm]?js$|\.json$/.test(subpath) && !exportsMapOf(name)) {
      fail(`${f.path} imports "${m[1]}" without a file extension; Node ESM cannot resolve it (use "${m[1]}.js")`);
    }
  }
}

for (const f of files) {
  const text = /\.(map|d\.ts|d\.mts)$/.test(f.path) ? fs.readFileSync(path.join(root, f.path), 'utf8') : '';
  if (f.path.endsWith('.map') && /"sourcesContent"\s*:\s*\[\s*"/.test(text)) fail(`Source map embeds source: ${f.path}`);
  if (/\.d\.m?ts$/.test(f.path) && /^import\s+['"][^'"]+\.s?css['"]/m.test(text)) fail(`Style import left in declaration: ${f.path}`);
}

if (errors.length) {
  console.error(`\n${errors.length} package check(s) failed:\n- ${errors.slice(0, 50).join('\n- ')}`);
  process.exit(1);
}
console.log('\nAll package checks passed.');

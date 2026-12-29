/**
 * Design-token lint: styles must use var(--rds-*) tokens instead of raw values.
 *
 * Checks (run all, or name some: `node scripts/check-tokens.mjs rgba ts-raw-values`):
 *   hex                 hex colors outside design-tokens.ts and allowlisted files (SCSS, CSS, TS)
 *   rgba                rgb()/rgba() color literals in SCSS
 *   important           !important in SCSS
 *   spacing             padding/margin/gap starting with a bare px value in SCSS
 *   raw-px              bare px on size, border, radius and font-size properties in SCSS
 *   local-dim-px        bare px/rem inside --custom-property definitions in SCSS
 *   typography-motion   literal font-size/weight, line-height, letter-spacing and durations in SCSS
 *   ts-raw-values       raw px/rem/em/duration literals and unitless sizes in TS/TSX styles
 *   orphaned-vars       var(--rds-*) references that nothing defines
 *
 * A check fails when its count is above its baseline in token-baselines.json (0 when not listed).
 * Lower a baseline whenever you remove violations; never raise it.
 *
 * Flags:
 *   --inventory      list every violation, not only the files with the most
 *   --set-baseline   write the current counts of the selected checks to token-baselines.json
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const SCRIPTS_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(SCRIPTS_DIR, '..');
const BASELINE_FILE = path.join(SCRIPTS_DIR, 'token-baselines.json');
const INVENTORY = process.argv.includes('--inventory');
const SET_BASELINE = process.argv.includes('--set-baseline');

const LIBRARY_DIRS = ['raaghu-elements', 'raaghu-components', 'raaghu-layouts'];

// ---------------------------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------------------------

const rel = (file) => path.relative(ROOT, file).split(path.sep).join('/');

/** Files under `dirs` (relative to the repo root) whose name passes `include`, skipping `skipDirs`. */
function walk(dirs, { include, skipDirs = ['node_modules', 'dist'] }) {
  const files = [];
  const visit = (dir) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!skipDirs.includes(entry.name)) visit(full);
      } else if (include(entry.name)) {
        files.push(full);
      }
    }
  };
  dirs.forEach((d) => visit(path.join(ROOT, d)));
  return files;
}

const readLines = (file) => fs.readFileSync(file, 'utf8').split(/\r?\n/);

/** Component SCSS, without story/test/spec files. */
const scssFiles = (extraSkipDirs = []) =>
  walk(LIBRARY_DIRS, {
    include: (name) => name.endsWith('.scss') && !/(stories|test|spec)/.test(name),
    skipDirs: ['node_modules', 'dist', ...extraSkipDirs],
  });

const isCommentLine = (trimmed) =>
  trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*') || trimmed.startsWith('*/');

/** Removes every var(...) call, fallback included (balanced parentheses). */
function removeVarCalls(value) {
  let cleaned = '';
  let i = 0;
  while (i < value.length) {
    if (value.startsWith('var(', i)) {
      let depth = 0;
      let k = i + 3;
      for (; k < value.length; k++) {
        if (value[k] === '(') depth++;
        else if (value[k] === ')' && --depth === 0) {
          k++;
          break;
        }
      }
      i = k;
      continue;
    }
    cleaned += value[i];
    i++;
  }
  return cleaned;
}

/** Removes var(...) calls whose arguments contain no parentheses, innermost first. */
function removeSimpleVarCalls(value) {
  let prev;
  do {
    prev = value;
    value = value.replace(/var\([^()]*\)/g, '');
  } while (value !== prev);
  return value;
}

/** Runs `countLine(line, trimmed)` over every non-comment line of `files`; one hit per counted item. */
function scanLines(files, countLine) {
  const hits = [];
  for (const file of files) {
    readLines(file).forEach((line, i) => {
      const trimmed = line.trim();
      if (isCommentLine(trimmed)) return;
      for (const text of countLine(line, trimmed)) hits.push({ file: rel(file), line: i + 1, text });
    });
  }
  return hits;
}

// ---------------------------------------------------------------------------------------------
// Checks: each returns a list of hits { file, line, text }
// ---------------------------------------------------------------------------------------------

function checkHex() {
  const allowExact = new Set([
    'raaghu-react-themes/tokens/design-tokens.ts',
    // Chart palette hex (bundle-safe split from design-tokens.ts, like pie3d-tokens.ts).
    'raaghu-react-themes/tokens/chart-palette-tokens.ts',
  ]);
  const allowIncludes = [
    'rds-comp-color-picker/color-picker-components.tsx',
    'rds-comp-color-picker/rds-comp-color-picker.tsx',
    'rds-comp-color-picker/rds-comp-color-picker.types.ts',
    'rds-comp-map/rds-comp-map.scss',
    'rds-comp-custom-tree-grid/export/index.ts',
  ];
  const allowSuffixes = ['.test.ts', '.test.tsx', '.spec.ts', '.spec.tsx', '.stories.ts', '.stories.tsx', '.figma.ts', '.figma.tsx'];
  const files = walk([...LIBRARY_DIRS, 'raaghu-react-themes'], {
    include: (name) => ['.ts', '.tsx', '.scss', '.css'].includes(path.extname(name)),
    skipDirs: ['node_modules', 'dist', 'storybook-static'],
  }).filter((file) => {
    const p = rel(file);
    return !allowExact.has(p) && !allowIncludes.some((s) => p.includes(s)) && !allowSuffixes.some((s) => p.endsWith(s));
  });
  return scanLines(files, (line) => line.match(/#[0-9a-fA-F]{3,8}\b/g) ?? []);
}

function checkRgba() {
  return scanLines(scssFiles(), (line) => line.match(/\brgba?\s*\(/gi) ?? []);
}

function checkImportant() {
  return scanLines(scssFiles(['rds-comp-custom-tree-grid']), (line) => line.match(/!important\b/gi) ?? []);
}

function checkSpacing() {
  const spacing = /(^|[\s;{])(padding|margin|gap|row-gap|column-gap)(-[a-z]+)?:\s*[0-9]+px/;
  return scanLines(scssFiles(), (line, trimmed) =>
    !trimmed.startsWith('--') && !line.includes('var(--rds') && spacing.test(line) ? [trimmed] : []
  );
}

function checkRawPx() {
  const targetProp =
    /^(width|height|min-width|max-width|min-height|max-height|flex-basis|font-size|border-radius|border-top-left-radius|border-top-right-radius|border-bottom-left-radius|border-bottom-right-radius|outline|outline-width|border|border-width|border-top|border-right|border-bottom|border-left)$/i;
  return scanLines(scssFiles(['rds-comp-custom-tree-grid']), (line, trimmed) => {
    if (trimmed.startsWith('@media') || trimmed.startsWith('@container') || trimmed.startsWith('--')) return [];
    const found = [];
    const declRe = /(^|[{;\s])([a-zA-Z][\w-]*)\s*:\s*/g;
    let m;
    while ((m = declRe.exec(line))) {
      if (!targetProp.test(m[2])) continue;
      const valueStart = m.index + m[0].length;
      let depth = 0;
      let j = valueStart;
      for (; j < line.length; j++) {
        const ch = line[j];
        if (ch === '(') depth++;
        else if (ch === ')') depth = Math.max(0, depth - 1);
        else if ((ch === ';' || ch === '}') && depth === 0) break;
      }
      found.push(...(removeVarCalls(line.slice(valueStart, j)).match(/-?\d*\.?\d+px\b/g) ?? []).map((px) => `${m[2]}: ${px}`));
      declRe.lastIndex = j;
    }
    return found;
  });
}

function checkLocalDimPx() {
  return scanLines(scssFiles(), (line, trimmed) => {
    if (!trimmed.startsWith('--')) return [];
    const found = [];
    const defRe = /(--[a-zA-Z0-9-_]+)\s*:\s*([^;{}]+)/g;
    let m;
    while ((m = defRe.exec(line))) {
      for (const len of removeVarCalls(m[2].trim()).match(/-?\d*\.?\d+(?:px|rem)\b/g) ?? []) found.push(`${m[1]}: ${len}`);
    }
    return found;
  });
}

function checkTypographyMotion() {
  const rules = [
    { prop: /^font-size$/, value: /(^|[\s(,])-?\d*\.?\d+(px|rem)\b/ },
    { prop: /^font-weight$/, value: /^(\d{3}|bold|bolder|lighter)\b/ },
    { prop: /^line-height$/, value: /^(\d*\.?\d+)(px|rem)?$/, ignore: /^(0|1)$/ },
    { prop: /^letter-spacing$/, value: /(^|\s)-?\d*\.?\d+(px|em|rem)\b/, ignore: /^0(px|em)?$/ },
    { prop: /^(transition|animation)(-duration|-delay)?$/, value: /(^|[\s,])\d*\.?\d+m?s\b/ },
  ];
  // Unlike the other SCSS checks, this one also scans story/test SCSS and keeps comment lines
  // (their `prop: value;` shape rarely matches).
  const files = walk(LIBRARY_DIRS, {
    include: (name) => name.endsWith('.scss'),
    skipDirs: ['node_modules', 'dist', 'rds-comp-custom-tree-grid'],
  });
  const hits = [];
  for (const file of files) {
    readLines(file).forEach((line, i) => {
      const m = line.match(/^\s*([a-z-]+)\s*:\s*([^;{]+);?\s*$/);
      if (!m) return;
      const rule = rules.find((r) => r.prop.test(m[1]));
      if (!rule) return;
      const value = removeSimpleVarCalls(m[2].replace(/!important/, '')).trim();
      if (!value || rule.ignore?.test(value)) return;
      if (rule.value.test(value)) hits.push({ file: rel(file), line: i + 1, text: `${m[1]}: ${m[2].trim()}` });
    });
  }
  return hits;
}

function checkTsRawValues() {
  const skipFile = /\.(test|spec|stories|figma)\.tsx?$|\.d\.ts$/;
  const unitLiteral = /(^|[\s(,/*+:])-?\d*\.?\d+(px|rem|em|ms|s)\b/g;
  const unitlessSize =
    /\b(width|height|minWidth|maxWidth|minHeight|maxHeight|top|left|right|bottom|fontSize|letterSpacing)\s*:\s*-?\d*\.?\d+\s*[,}\n]/g;
  const breakpointNumber = /\bbreakpoints\.(up|down|between|only)\(\s*-?\d+/g;
  const string = /'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g;
  const stripComments = (src) =>
    src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

  const files = walk([...LIBRARY_DIRS, 'raaghu-pages'], {
    include: (name) => /\.tsx?$/.test(name) && !skipFile.test(name),
    skipDirs: ['node_modules', 'dist', 'rds-comp-custom-tree-grid'],
  });
  const hits = [];
  for (const file of files) {
    const src = stripComments(fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'));
    const lineOf = (idx) => src.slice(0, idx).split('\n').length;
    let m;
    string.lastIndex = 0;
    while ((m = string.exec(src))) {
      const body = removeSimpleVarCalls(m[0].slice(1, -1).replace(/\$\{[^}]*\}/g, ' '));
      (body.match(unitLiteral) ?? [])
        .map((f) => f.trim().replace(/^[(,/*+:]/, ''))
        .filter((f) => parseFloat(f) !== 0)
        .forEach((text) => hits.push({ file: rel(file), line: lineOf(m.index), text }));
    }
    const noStrings = src.replace(string, (s) => s.replace(/[^\n]/g, ' '));
    for (const re of [unitlessSize, breakpointNumber]) {
      re.lastIndex = 0;
      while ((m = re.exec(noStrings))) {
        const text = m[0].replace(/[,}\n]$/, '').trim();
        if (/:\s*-?0*\.?0+$/.test(text) || /:\s*1$/.test(text)) continue;
        hits.push({ file: rel(file), line: lineOf(m.index), text });
      }
    }
  }
  return hits;
}

/** One hit per undefined variable, at its first use. */
function checkOrphanedVars() {
  const files = walk([...LIBRARY_DIRS, 'raaghu-react-themes'], {
    include: (name) => ['.scss', '.css', '.ts', '.tsx', '.js', '.jsx', '.mjs'].includes(path.extname(name)),
    skipDirs: ['node_modules', 'dist', '.git', 'coverage', 'storybook-static'],
  });
  const defined = new Set();
  const uses = new Map();
  const collect = (re, line, onMatch) => {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(line))) onMatch(m[1]);
  };
  for (const file of files) {
    const p = rel(file);
    const isTokenSource = p.includes('build-rds-css-vars') || p.includes('design-tokens');
    const isStyleSheet = file.endsWith('.scss') || file.endsWith('.css');
    readLines(file).forEach((line, i) => {
      if (isStyleSheet) collect(/(--rds-[a-zA-Z0-9_-]+)\s*:/g, line, (n) => defined.add(n));
      collect(/['"](--rds-[a-zA-Z0-9_-]+)['"]\s*:/g, line, (n) => defined.add(n));
      collect(/setProperty\(\s*['"](--rds-[a-zA-Z0-9_-]+)['"]/g, line, (n) => defined.add(n));
      if (isTokenSource) collect(/['"](--rds-[a-zA-Z0-9_-]+)['"]/g, line, (n) => defined.add(n));
      collect(/var\(\s*(--rds-[a-zA-Z0-9_-]+)/g, line, (n) => {
        if (n.endsWith('-')) return;
        if (!uses.has(n)) uses.set(n, []);
        uses.get(n).push({ file: p, line: i + 1 });
      });
    });
  }
  return [...uses.keys()]
    .filter((n) => !defined.has(n))
    .sort()
    .map((n) => ({ ...uses.get(n)[0], text: `${n} (${uses.get(n).length} use${uses.get(n).length > 1 ? 's' : ''})` }));
}

const CHECKS = {
  hex: { run: checkHex, fix: 'Author hex only in design-tokens.ts; use var(--rds-*).' },
  rgba: { run: checkRgba, fix: 'Use var(--rds-*), color-mix() or alpha tokens.' },
  important: { run: checkImportant, fix: 'Use theme styleOverrides, sx/slotProps or scoped BEM specificity.' },
  spacing: { run: checkSpacing, fix: 'Use var(--rds-spacing-*).' },
  'raw-px': { run: checkRawPx, fix: 'Use var(--rds-size-*), var(--rds-border-*) or var(--rds-font-size-*).' },
  'local-dim-px': { run: checkLocalDimPx, fix: 'Point --custom-properties at var(--rds-spacing-*) / var(--rds-size-*).' },
  'typography-motion': { run: checkTypographyMotion, fix: 'Use the typography and motion tokens in docs/TOKENS.md.' },
  'ts-raw-values': { run: checkTsRawValues, fix: 'Use var(--rds-*) tokens from docs/TOKENS.md in sx/style.' },
  'orphaned-vars': { run: checkOrphanedVars, fix: 'Define the variable in build-rds-css-vars.ts or fix the name.' },
};

// ---------------------------------------------------------------------------------------------
// Runner
// ---------------------------------------------------------------------------------------------

const requested = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const unknown = requested.filter((name) => !CHECKS[name]);
if (unknown.length) {
  console.error(`Unknown check(s): ${unknown.join(', ')}. Available: ${Object.keys(CHECKS).join(', ')}`);
  process.exit(1);
}
const selected = requested.length ? requested : Object.keys(CHECKS);
const baselines = fs.existsSync(BASELINE_FILE) ? JSON.parse(fs.readFileSync(BASELINE_FILE, 'utf8')) : {};

let failed = 0;
for (const name of selected) {
  const hits = CHECKS[name].run();
  const baseline = baselines[name] ?? 0;
  if (SET_BASELINE) {
    if (hits.length) baselines[name] = hits.length;
    else delete baselines[name];
  }
  const over = !SET_BASELINE && hits.length > baseline;
  console.log(`${over ? 'FAIL' : 'PASS'}  ${name}: ${hits.length}${baseline ? ` (baseline ${baseline})` : ''}`);
  if (over) {
    failed++;
    const byFile = new Map();
    hits.forEach((h) => byFile.set(h.file, (byFile.get(h.file) ?? 0) + 1));
    [...byFile]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 30)
      .forEach(([file, count]) => console.error(`        ${count}\t${file}`));
    console.error(`        Fix: ${CHECKS[name].fix}`);
  }
  if (INVENTORY) hits.forEach((h) => console.log(`        ${h.file}:${h.line}  ${h.text}`));
}

if (SET_BASELINE) {
  const sorted = Object.fromEntries(Object.entries(baselines).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(BASELINE_FILE, `${JSON.stringify(sorted, null, 2)}\n`);
  console.log(`Wrote ${rel(BASELINE_FILE)}`);
} else if (failed) {
  console.error(`\n${failed} token check(s) failed. Run with --inventory to list every violation.`);
  process.exit(1);
}

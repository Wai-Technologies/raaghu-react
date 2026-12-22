#!/usr/bin/env node
/**
 * Generates TypeScript declaration files into dist/ from tsconfig.json and tsconfig.app.json.
 *
 * Usage:
 *   node scripts/emit-declarations.js          # soft: emit even with type errors (exit 0 if index.d.ts exists)
 *   node scripts/emit-declarations.js --strict # fail if tsc reports errors or index.d.ts missing
 *
 * Soft mode keeps library JS builds unblocked while declarations are still produced.
 * Strict mode is for CI and npm publish gates.
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const strict = process.argv.includes('--strict');
// dist/index.d.ts itself is a re-export stub written by the Vite build; check what tsc emits behind it.
const indexDts = path.join(process.cwd(), 'dist', 'raaghu-components', 'index.d.ts');

// The two type-check programs, emitting declarations instead of nothing: tsconfig.json (the library) and
// tsconfig.app.json (the 3D charts, kept apart because of @react-three/fiber's JSX typings). Both also
// emit tests and stories; finalizeDeclarations() deletes every .d.ts no package entry reaches.
const declarationFlags = [
  '--noEmit', 'false',
  '--declaration',
  '--emitDeclarationOnly',
  '--declarationDir', 'dist',
  '--rootDir', '.',
  '--noEmitOnError', 'false',
];

const tscBin = require.resolve('typescript/lib/tsc.js');
let tscCode = 0;
for (const project of ['tsconfig.json', 'tsconfig.app.json']) {
  const result = spawnSync(
    process.execPath,
    ['--max-old-space-size=4096', tscBin, '--project', project, ...declarationFlags],
    { stdio: 'inherit' }
  );
  if (result.error) {
    console.error('Failed to run tsc:', result.error.message);
    process.exit(1);
  }
  if ((result.status ?? 1) !== 0) tscCode = result.status ?? 1;
}
const hasIndex = fs.existsSync(indexDts);

if (!hasIndex) {
  console.error('Declaration emit failed: dist/raaghu-components/index.d.ts was not created.');
  process.exit(1);
}

ensureEntryStubs();
inlineEntryDeclarations();
finalizeDeclarations();
assertEntryTypes();

if (strict && tscCode !== 0) {
  console.error(
    `Declaration type-check failed with exit code ${tscCode}. ` +
      'Fix TypeScript errors before publishing (npm run build:types -- --strict).'
  );
  process.exit(tscCode);
}

if (!strict && tscCode !== 0) {
  console.warn(
    `Warning: declaration emit completed with type errors (tsc exit ${tscCode}). ` +
      'dist/index.d.ts was written. Run `npm run build:types -- --strict` (or `npm run type-check:declarations`) to enforce a clean type gate.'
  );
}

process.exit(0);

/**
 * The Vite build writes each package entry's types as a stub (`dist/charts.d.ts`:
 * `export * from './raaghu-components/chart-shared/index';`). Replace each stub with the barrel's own
 * declarations, its relative imports rebased to the dist root, so finalizeDeclarations() prunes the
 * barrel's copy instead of publishing both.
 */
function inlineEntryDeclarations() {
  const dist = path.join(process.cwd(), 'dist');
  const stubLine = /^export (?:\*|\{ default \}) from '(\.\/[^']+)';$/;
  for (const name of fs.readdirSync(dist)) {
    if (!name.endsWith('.d.ts')) continue;
    const stub = path.join(dist, name);
    const lines = fs.readFileSync(stub, 'utf8').trim().split('\n');
    const targets = new Set(lines.map((line) => line.match(stubLine)?.[1]));
    if (targets.size !== 1 || targets.has(undefined)) continue;
    const barrel = path.join(dist, `${[...targets][0]}.d.ts`);
    if (!fs.existsSync(barrel)) continue;
    const code = fs
      .readFileSync(barrel, 'utf8')
      .replace(/((?:from\s*|import\(\s*)['"])(\.[^'"]*)(['"])/g, (match, head, spec, tail) => {
        const rel = path.relative(dist, path.resolve(path.dirname(barrel), spec)).split(path.sep).join('/');
        return `${head}${rel.startsWith('.') ? rel : `./${rel}`}${tail}`;
      });
    fs.writeFileSync(stub, code);
  }
}

/**
 * Finishes the emitted declarations for publishing:
 * - deletes .d.ts files that no public entry (package.json exports "types") reaches;
 * - removes side-effect style imports (`import './x.scss'`), which have no types;
 * - writes an ESM twin (.d.mts) of every kept file with explicit `.mjs` specifiers, so the
 *   `import` condition gets ESM types while `require` keeps the CommonJS .d.ts files.
 */
function finalizeDeclarations() {
  const root = process.cwd();
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const entries = Object.values(pkg.exports)
    .flatMap((e) => (e && typeof e === 'object' ? [e.types, e.require?.types] : []))
    .filter((t) => t && t.endsWith('.d.ts'))
    .map((t) => path.join(root, t))
    .filter((p) => fs.existsSync(p));
  const specifier = /((?:import|export)\s*(?:[^'"]*?from\s*)?|import\(\s*)(['"])(\.[^'"]*)['"]/g;
  const styleImport = /^import\s+['"][^'"]+\.s?css['"];?[ \t]*\r?\n/gm;
  const resolve = (from, spec) => {
    const base = path.resolve(path.dirname(from), spec);
    return [`${base}.d.ts`, path.join(base, 'index.d.ts'), `${base.replace(/\.[mc]?js$/, '')}.d.ts`].find(
      (c) => fs.existsSync(c) && fs.statSync(c).isFile()
    );
  };

  const reached = new Set();
  const stack = [...entries];
  while (stack.length) {
    const file = stack.pop();
    if (reached.has(file)) continue;
    reached.add(file);
    for (const m of fs.readFileSync(file, 'utf8').matchAll(specifier)) {
      const hit = resolve(file, m[3]);
      if (hit) stack.push(hit);
    }
  }

  const removed = fs
    .readdirSync(path.join(root, 'dist'), { recursive: true })
    .map((f) => path.join(root, 'dist', f))
    .filter((p) => p.endsWith('.d.ts') && !reached.has(p));
  removed.forEach((p) => fs.unlinkSync(p));

  for (const file of reached) {
    const code = fs.readFileSync(file, 'utf8').replace(styleImport, '');
    fs.writeFileSync(file, code);
    const esm = code.replace(specifier, (match, head, quote, spec) => {
      const hit = resolve(file, spec);
      if (!hit) return match;
      const rel = path.relative(path.dirname(file), hit).split(path.sep).join('/').replace(/\.d\.ts$/, '.mjs');
      return `${head}${quote}${rel.startsWith('.') ? rel : `./${rel}`}${quote}`;
    });
    fs.writeFileSync(file.replace(/\.d\.ts$/, '.d.mts'), esm);
  }
  console.log(`Declarations: pruned ${removed.length} unreferenced, kept ${reached.size} (.d.ts + .d.mts).`);
}

/**
 * Writes `dist/<name>.d.ts` for every package entry when it is not already there.
 *
 * During `npm run build` the Vite build emits these stubs itself. Running `npm run build:types`
 * on a clean checkout (as CI does) has no prior Vite build, so without this step nothing points
 * at the emitted declarations and finalizeDeclarations() prunes every one of them.
 */
function ensureEntryStubs() {
  const root = process.cwd();
  const dist = path.join(root, 'dist');
  const entries = JSON.parse(fs.readFileSync(path.join(root, 'scripts', 'package-entries.json'), 'utf8'));
  for (const [name, source] of Object.entries(entries)) {
    const stub = path.join(dist, `${name}.d.ts`);
    if (fs.existsSync(stub)) continue;
    const target = `./${source.replace(/\.tsx?$/, '')}`;
    const barrel = path.join(dist, `${target.slice(2)}.d.ts`);
    if (!fs.existsSync(barrel)) {
      console.error(`Declaration emit failed: no declarations at ${path.relative(root, barrel)} for entry "${name}".`);
      process.exit(1);
    }
    const lines = [`export * from '${target}';`];
    if (/(^|\n)(export default |export \{[^}]*\bdefault\b)/.test(fs.readFileSync(barrel, 'utf8'))) {
      lines.push(`export { default } from '${target}';`);
    }
    fs.writeFileSync(stub, `${lines.join('\n')}\n`);
  }
}

/**
 * Hard gate: every "types" path named in package.json "exports" must exist on disk. Without this a
 * pruned or never-emitted declaration ships as a silently untyped entry point.
 */
function assertEntryTypes() {
  const root = process.cwd();
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const missing = Object.entries(pkg.exports)
    .flatMap(([subpath, e]) =>
      e && typeof e === 'object'
        ? [e.types, e.import?.types, e.require?.types].filter(Boolean).map((t) => [subpath, t])
        : []
    )
    .filter(([, t]) => !fs.existsSync(path.join(root, t)));
  if (missing.length) {
    console.error('Declaration emit failed: package.json "exports" names types that were not emitted:');
    for (const [subpath, t] of missing) console.error(`  ${subpath} -> ${t}`);
    process.exit(1);
  }
}

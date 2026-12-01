#!/usr/bin/env node
/**
 * Generates TypeScript declaration files into dist/ using tsconfig.declaration.json.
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
const indexDts = path.join(process.cwd(), 'dist', 'index.d.ts');

const result = spawnSync(
  'tsc',
  ['--project', 'tsconfig.declaration.json'],
  { stdio: 'inherit', shell: true }
);

if (result.error) {
  console.error('Failed to run tsc:', result.error.message);
  process.exit(1);
}

const tscCode = result.status ?? 1;
const hasIndex = fs.existsSync(indexDts);

if (!hasIndex) {
  console.error('Declaration emit failed: dist/index.d.ts was not created.');
  process.exit(1);
}

finalizeDeclarations();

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

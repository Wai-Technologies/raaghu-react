#!/usr/bin/env node
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const result = spawnSync('tsc', ['--project', 'tsconfig.declaration.json'], { stdio: 'inherit', shell: true });

if (result.error) {
  console.error('Failed to run tsc:', result.error.message);
  process.exit(1);
}

if (result.status !== 0) {
  console.error(`Declaration build failed (tsc exit code ${result.status}).`);
  process.exit(result.status ?? 1);
}

if (!fs.existsSync(path.join(__dirname, '..', 'dist', 'index.d.ts'))) {
  console.error('Declaration build failed: dist/index.d.ts was not generated.');
  process.exit(1);
}

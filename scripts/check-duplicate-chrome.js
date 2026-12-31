#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');

const appDir = path.join(process.cwd(), 'app');
const strictMode = process.argv.includes('--strict');

function collectPageFiles(dir, out = []) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      collectPageFiles(fullPath, out);
      continue;
    }

    if (entry.isFile() && entry.name === 'page.tsx') {
      out.push(fullPath);
    }
  }

  return out;
}

function countTag(content, tagName) {
  const re = new RegExp(`<${tagName}\\b`, 'g');
  const matches = content.match(re);
  return matches ? matches.length : 0;
}

function stripComments(content) {
  // Remove block comments and single-line comments so commented JSX does not count.
  return content
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|\s)\/\/.*$/gm, '$1');
}

if (!fs.existsSync(appDir)) {
  console.error('app directory not found');
  process.exit(1);
}

const pageFiles = collectPageFiles(appDir);
const issues = [];

for (const file of pageFiles) {
  const content = stripComments(fs.readFileSync(file, 'utf8'));
  const headerCount = countTag(content, 'Header');
  const footerCount = countTag(content, 'Footer');

  if (headerCount > 1 || footerCount > 1) {
    issues.push({
      file: path.relative(process.cwd(), file),
      headerCount,
      footerCount,
    });
  }
}

if (issues.length > 0) {
  console.error('Duplicate page chrome detected (Header/Footer used more than once):');
  for (const issue of issues) {
    console.error(`- ${issue.file} (Header=${issue.headerCount}, Footer=${issue.footerCount})`);
  }
  if (strictMode) {
    process.exit(1);
  }

  console.error('Advisory mode: no failure. Use --strict to fail CI.');
  process.exit(0);
}

console.log(`Chrome duplication audit passed for ${pageFiles.length} page files.`);

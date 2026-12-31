#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');

const strictMode = process.argv.includes('--strict');
const reportJsonPath = getArgValue('--report-json');
const reportMdPath = getArgValue('--report-md');
const configPath = path.join(process.cwd(), 'parity-route-matrix.json');

function getArgValue(flag) {
  const index = process.argv.indexOf(flag);
  if (index === -1 || index + 1 >= process.argv.length) {
    return null;
  }

  return process.argv[index + 1];
}

function loadConfig() {
  if (!fs.existsSync(configPath)) {
    throw new Error(`Config not found: ${configPath}`);
  }

  return JSON.parse(fs.readFileSync(configPath, 'utf8'));
}

function routeToPageFile(route) {
  if (route === '/') {
    return path.join(process.cwd(), 'app', 'page.tsx');
  }

  const trimmed = route.replace(/^\//, '');
  return path.join(process.cwd(), 'app', trimmed, 'page.tsx');
}

function routeToApiFile(route) {
  const trimmed = route.replace(/^\//, '');
  return path.join(process.cwd(), 'app', 'api', trimmed, 'route.ts');
}

function exists(filePath) {
  return fs.existsSync(filePath);
}

function rel(filePath) {
  return path.relative(process.cwd(), filePath).replace(/\\/g, '/');
}

function checkFeature(feature) {
  const result = {
    key: feature.key,
    mobileScreens: [],
    webPages: [],
    webApis: [],
    ok: true,
  };

  for (const screen of feature.mobileScreens || []) {
    const absolute = path.resolve(process.cwd(), screen);
    const present = exists(absolute);
    result.mobileScreens.push({ path: screen, present });
    if (!present) {
      result.ok = false;
    }
  }

  for (const route of feature.webPages || []) {
    const file = routeToPageFile(route);
    const present = exists(file);
    result.webPages.push({ route, file: rel(file), present });
    if (!present) {
      result.ok = false;
    }
  }

  for (const route of feature.webApis || []) {
    const file = routeToApiFile(route);
    const present = exists(file);
    result.webApis.push({ route, file: rel(file), present });
    if (!present) {
      result.ok = false;
    }
  }

  return result;
}

function printSummary(results) {
  const total = results.length;
  const passed = results.filter((r) => r.ok).length;
  const failed = total - passed;

  console.log(`Parity matrix coverage: ${passed}/${total} features passing`);

  if (failed === 0) {
    console.log('All mapped parity features have required mobile+web paths.');
    return;
  }

  console.log('\nMissing parity artifacts:');
  for (const feature of results.filter((r) => !r.ok)) {
    console.log(`- ${feature.key}`);

    for (const m of feature.mobileScreens.filter((i) => !i.present)) {
      console.log(`  mobile missing: ${m.path}`);
    }

    for (const w of feature.webPages.filter((i) => !i.present)) {
      console.log(`  web page missing: ${w.route} (${w.file})`);
    }

    for (const a of feature.webApis.filter((i) => !i.present)) {
      console.log(`  web api missing: ${a.route} (${a.file})`);
    }
  }
}

function toSummary(results) {
  const total = results.length;
  const passed = results.filter((r) => r.ok).length;
  const failed = total - passed;
  const coveragePercent = total === 0 ? 100 : Math.round((passed / total) * 10000) / 100;

  return {
    generatedAt: new Date().toISOString(),
    total,
    passed,
    failed,
    coveragePercent,
  };
}

function ensureParentDir(filePath) {
  const parentDir = path.dirname(filePath);
  fs.mkdirSync(parentDir, { recursive: true });
}

function writeJsonReport(filePath, summary, results) {
  ensureParentDir(filePath);
  const payload = {
    summary,
    results,
  };
  fs.writeFileSync(filePath, JSON.stringify(payload, null, 2));
}

function writeMarkdownReport(filePath, summary, results) {
  ensureParentDir(filePath);

  const lines = [];
  lines.push('# Parity Route Matrix Report');
  lines.push('');
  lines.push(`- Generated: ${summary.generatedAt}`);
  lines.push(`- Coverage: ${summary.passed}/${summary.total} (${summary.coveragePercent}%)`);
  lines.push(`- Failed: ${summary.failed}`);
  lines.push('');

  lines.push('## Feature Status');
  lines.push('');
  lines.push('| Feature | Status | Missing Count |');
  lines.push('|---|---|---:|');

  for (const feature of results) {
    const missingCount = [
      ...feature.mobileScreens.filter((i) => !i.present),
      ...feature.webPages.filter((i) => !i.present),
      ...feature.webApis.filter((i) => !i.present),
    ].length;

    lines.push(`| ${feature.key} | ${feature.ok ? 'PASS' : 'FAIL'} | ${missingCount} |`);
  }

  const failedFeatures = results.filter((r) => !r.ok);
  if (failedFeatures.length > 0) {
    lines.push('');
    lines.push('## Missing Artifacts');
    lines.push('');

    for (const feature of failedFeatures) {
      lines.push(`### ${feature.key}`);

      for (const m of feature.mobileScreens.filter((i) => !i.present)) {
        lines.push(`- mobile missing: ${m.path}`);
      }

      for (const w of feature.webPages.filter((i) => !i.present)) {
        lines.push(`- web page missing: ${w.route} (${w.file})`);
      }

      for (const a of feature.webApis.filter((i) => !i.present)) {
        lines.push(`- web api missing: ${a.route} (${a.file})`);
      }

      lines.push('');
    }
  }

  fs.writeFileSync(filePath, `${lines.join('\n')}\n`);
}

function main() {
  const config = loadConfig();
  const features = config.features || [];

  if (features.length === 0) {
    console.log('No features found in parity matrix config.');
    process.exit(0);
  }

  const results = features.map(checkFeature);
  const summary = toSummary(results);

  if (reportJsonPath) {
    writeJsonReport(path.resolve(process.cwd(), reportJsonPath), summary, results);
    console.log(`Wrote parity JSON report: ${reportJsonPath}`);
  }

  if (reportMdPath) {
    writeMarkdownReport(path.resolve(process.cwd(), reportMdPath), summary, results);
    console.log(`Wrote parity Markdown report: ${reportMdPath}`);
  }

  printSummary(results);

  const hasFailures = results.some((r) => !r.ok);
  if (hasFailures && strictMode) {
    process.exit(1);
  }

  if (hasFailures) {
    console.log('\nAdvisory mode: failures reported without exiting non-zero. Use --strict to fail.');
  }
}

main();

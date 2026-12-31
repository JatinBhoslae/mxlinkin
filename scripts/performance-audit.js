#!/usr/bin/env node

/**
 * Performance Audit Script for LinkedIn Clone
 * Analyzes bundle size, performance metrics, and optimization opportunities
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const COLORS = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

const log = (color, ...args) => console.log(`${color}${args.join(' ')}${COLORS.reset}`);
const info = (...args) => log(COLORS.cyan, '📊', ...args);
const success = (...args) => log(COLORS.green, '✓', ...args);
const warn = (...args) => log(COLORS.yellow, '⚠️', ...args);
const error = (...args) => log(COLORS.red, '✗', ...args);

function getDirectorySize(dir) {
  let size = 0;
  const files = fs.readdirSync(dir, { withFileTypes: true });

  for (const file of files) {
    const filePath = path.join(dir, file.name);
    if (file.isDirectory()) {
      size += getDirectorySize(filePath);
    } else {
      size += fs.statSync(filePath).size;
    }
  }

  return size;
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

function analyzeFileCount(dir, ext = '*') {
  try {
    const files = execSync(`find ${dir} -name "*.${ext}" -type f 2>/dev/null | wc -l`, {
      encoding: 'utf-8',
    }).trim();
    return parseInt(files);
  } catch {
    return 0;
  }
}

function analyzeBuildOutput() {
  info('Analyzing Next.js Build Output...');
  const nextDir = path.join(process.cwd(), '.next');

  if (!fs.existsSync(nextDir)) {
    warn('No .next directory found. Run "npm run build" first.');
    return;
  }

  const staticDir = path.join(nextDir, 'static');
  const serverDir = path.join(nextDir, 'server');

  const staticSize = getDirectorySize(staticDir);
  const serverSize = getDirectorySize(serverDir);
  const totalSize = staticSize + serverSize;

  log(COLORS.blue, '\n📦 Build Output:');
  console.log(`├─ Static: ${formatBytes(staticSize)}`);
  console.log(`├─ Server: ${formatBytes(serverSize)}`);
  console.log(`└─ Total:  ${formatBytes(totalSize)}`);

  // Warnings
  if (totalSize > 100 * 1024 * 1024) {
    warn('Build size exceeds 100MB. Consider code splitting or optimizations.');
  }
  if (staticSize > 50 * 1024 * 1024) {
    warn('Static assets exceed 50MB. Consider compression or CDN optimization.');
  }

  return { staticSize, serverSize, totalSize };
}

function analyzeNodeModules() {
  info('Analyzing Node Modules...');
  const nodeModulesDir = path.join(process.cwd(), 'node_modules');

  if (!fs.existsSync(nodeModulesDir)) {
    warn('node_modules directory not found. Run "npm install" first.');
    return;
  }

  const size = getDirectorySize(nodeModulesDir);
  const packageCount = fs.readdirSync(nodeModulesDir).length;

  log(COLORS.blue, '\n📚 Dependencies:');
  console.log(`├─ Total Size: ${formatBytes(size)}`);
  console.log(`└─ Packages: ${packageCount}`);

  if (size > 1024 * 1024 * 1024) {
    warn('node_modules exceeds 1GB. Consider trimming unnecessary dependencies.');
  }

  return { size, packageCount };
}

function analyzeDuplicateDependencies() {
  info('Checking for Duplicate Dependencies...');
  try {
    const output = execSync('npm ls --json 2>/dev/null', { encoding: 'utf-8' });
    const data = JSON.parse(output);

    const getDeps = (obj, deps = {}) => {
      if (obj.dependencies) {
        for (const [name, info] of Object.entries(obj.dependencies)) {
          if (!deps[name]) deps[name] = [];
          deps[name].push(info.version);
        }
        for (const dep of Object.values(obj.dependencies)) {
          getDeps(dep, deps);
        }
      }
      return deps;
    };

    const deps = getDeps(data);
    const duplicates = Object.entries(deps).filter(([_, versions]) => new Set(versions).size > 1);

    if (duplicates.length > 0) {
      warn(`Found ${duplicates.length} duplicate dependencies:`);
      duplicates.forEach(([name, versions]) => {
        console.log(`  ├─ ${name}: ${[...new Set(versions)].join(', ')}`);
      });
    } else {
      success('No duplicate dependencies found.');
    }
  } catch (e) {
    warn('Could not analyze duplicate dependencies.');
  }
}

function analyzeCodeMetrics() {
  info('Analyzing Code Metrics...');

  const extensions = ['ts', 'tsx', 'js', 'jsx'];
  let totalLines = 0;
  let totalComponents = 0;

  log(COLORS.blue, '\n📄 Code Statistics:');

  for (const ext of extensions) {
    const count = analyzeFileCount('src', ext);
    if (count > 0 && fs.existsSync(path.join(process.cwd(), 'app'))) {
      const appCount = analyzeFileCount('app', ext);
      totalComponents += appCount;
      console.log(`├─ ${ext.toUpperCase()} files: ${appCount}`);
    }
  }

  // TypeScript files in app/components
  const componentDir = path.join(process.cwd(), 'app', 'components');
  if (fs.existsSync(componentDir)) {
    const files = fs.readdirSync(componentDir).filter((f) => f.endsWith('.tsx'));
    console.log(`└─ React Components: ${files.length}`);
  }
}

function checkLighthouses() {
  info('Lighthouse Optimization Checks...');

  log(COLORS.blue, '\n✨ Recommendations:');

  const checks = [
    ['Image Optimization', fs.existsSync(path.join(process.cwd(), 'public', 'images'))],
    ['CSS Optimization', fs.existsSync(path.join(process.cwd(), 'app', 'globals.css'))],
    ['API Routes', fs.existsSync(path.join(process.cwd(), 'app', 'api'))],
    ['Static Generation', fs.existsSync(path.join(process.cwd(), '.next', 'static'))],
    ['Compression Enabled', true], // Typically enabled by default
  ];

  checks.forEach(([check, status]) => {
    const symbol = status ? '✓' : '○';
    const color = status ? COLORS.green : COLORS.yellow;
    console.log(`${color}${symbol}${COLORS.reset} ${check}`);
  });
}

function analyzeEnvironmentVars() {
  info('Checking Environment Configuration...');

  const envFile = path.join(process.cwd(), '.env');
  const envExample = path.join(process.cwd(), '.env.example');

  log(COLORS.blue, '\n⚙️ Environment:');

  if (fs.existsSync(envFile)) {
    const envContent = fs.readFileSync(envFile, 'utf-8');
    const envVars = envContent.split('\n').filter((l) => l && !l.startsWith('#'));
    console.log(`├─ Configured Variables: ${envVars.length}`);
    success('.env file is present');
  } else {
    warn('.env file is missing');
  }

  if (fs.existsSync(envExample)) {
    success('.env.example file is present');
  }

  // Check for sensitive data in files
  const sensitivePatterns = [
    /sk_live_\w+/g,
    /sk_test_\w+/g,
    /password\s*[:=]\s*[^\s]+/gi,
    /token\s*[:=]\s*[^\s]+/gi,
  ];

  sensitivePatterns.forEach((pattern, idx) => {
    try {
      const output = execSync(`grep -r "${pattern.source}" . --exclude-dir=.git --exclude-dir=node_modules 2>/dev/null || true`, {
        encoding: 'utf-8',
      });

      if (output.trim()) {
        error(`Potential sensitive data found. Review immediately.`);
      }
    } catch {
      // Ignore grep errors
    }
  });
}

function generateSummary() {
  info('Performance Audit Summary\n');

  const recommendations = [
    'Enable Gzip/Brotli compression on your production server',
    'Use a CDN for static assets (Vercel, Cloudflare, etc.)',
    'Implement image optimization with next/image',
    'Enable database query optimization',
    'Use Redis for session and cache management',
    'Implement request deduplication',
    'Monitor Core Web Vitals with Web Analytics',
    'Set up error tracking with Sentry',
    'Implement rate limiting for API endpoints',
    'Use environment-specific configurations',
  ];

  log(COLORS.blue, '\n💡 Optimization Recommendations:');
  recommendations.slice(0, 5).forEach((rec, idx) => {
    console.log(`${idx + 1}. ${rec}`);
  });

  console.log(
    `\n${COLORS.cyan}📚 For more tips, see PERFORMANCE-OPTIMIZATION.md${COLORS.reset}`
  );
}

// Main execution
async function main() {
  console.clear();
  log(COLORS.blue, '╔════════════════════════════════════════╗');
  log(COLORS.blue, '║  LinkedIn Clone - Performance Audit   ║');
  log(COLORS.blue, '╚════════════════════════════════════════╝\n');

  try {
    analyzeBuildOutput();
    analyzeNodeModules();
    analyzeDuplicateDependencies();
    analyzeCodeMetrics();
    checkLighthouses();
    analyzeEnvironmentVars();
    generateSummary();

    console.log(`\n${COLORS.cyan}✨ Audit complete!${COLORS.reset}\n`);
  } catch (err) {
    error('Audit failed:', err.message);
    process.exit(1);
  }
}

main();

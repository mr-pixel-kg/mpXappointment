#!/usr/bin/env node
import { execSync, spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { parseArgs } from 'node:util';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const playwrightCli = join(dirname(require.resolve('playwright/package.json')), 'cli.js');

const { values } = parseArgs({
  options: {
    port: { type: 'string', default: '3099' },
    output: { type: 'string', short: 'o', default: 'preview.png' },
    width: { type: 'string', default: '1600' },
    height: { type: 'string', default: '900' },
    timeout: { type: 'string', default: '60000' },
    'full-page': { type: 'boolean', default: true },
    scale: { type: 'string', default: '2' },
  },
  strict: false,
});

const PORT = Number(values.port);
const OUTPUT = resolve(values.output);
const WIDTH = Number(values.width);
const HEIGHT = Number(values.height);
const TIMEOUT = Number(values.timeout);
const FULL_PAGE = values['full-page'];
const SCALE = Number(values.scale);
const URL = `http://localhost:${PORT}/__preview`;

// Ensure Playwright chromium browser is installed
try {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  await browser.close();
} catch {
  console.log('Installing Playwright chromium browser...');
  execSync(`node "${playwrightCli}" install --with-deps chromium`, { stdio: 'inherit' });
}

const env = {
  ...process.env,
  BOOKING_ENABLE_PREVIEW_PAGE: 'true',
  NITRO_PRESET: 'node-server',
};

console.log('Building production bundle...');
execSync('pnpm exec nuxt build', { stdio: 'inherit', env });

console.log('Starting preview server...');
const server = spawn('node', ['.output/server/index.mjs'], {
  stdio: ['ignore', 'pipe', 'pipe'],
  env: { ...env, PORT: String(PORT), HOST: '127.0.0.1' },
});

let serverOutput = '';
server.stderr.on('data', (d) => (serverOutput += d));
server.stdout.on('data', (d) => (serverOutput += d));

await new Promise((resolve, reject) => {
  const timer = setTimeout(() => {
    console.error('Server output:', serverOutput);
    reject(new Error('Server did not start in time'));
  }, TIMEOUT);

  const check = async () => {
    try {
      const res = await fetch(`http://localhost:${PORT}/_health/liveness`);
      if (res.ok) {
        clearTimeout(timer);
        resolve();
        return;
      }
    } catch {
      /* not ready */
    }
    setTimeout(check, 250);
  };

  server.on('error', (err) => {
    clearTimeout(timer);
    reject(err);
  });
  check();
});

console.log(`Server ready, taking screenshot of ${URL}`);

let exitCode = 0;
try {
  const { chromium } = await import('playwright');
  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: WIDTH, height: HEIGHT },
    deviceScaleFactor: SCALE,
  });

  await page.goto(URL, { waitUntil: 'networkidle' });

  mkdirSync(resolve(OUTPUT, '..'), { recursive: true });
  await page.screenshot({ path: OUTPUT, fullPage: FULL_PAGE });
  await browser.close();

  console.log(`Screenshot saved to ${OUTPUT}`);
} catch (err) {
  console.error('Screenshot failed:', err);
  exitCode = 1;
} finally {
  server.kill('SIGTERM');
  process.exit(exitCode);
}

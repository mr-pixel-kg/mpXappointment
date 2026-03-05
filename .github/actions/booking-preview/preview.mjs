#!/usr/bin/env node
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';

const { values } = parseArgs({
  options: {
    port: { type: 'string', default: '3099' },
    output: { type: 'string', short: 'o', default: 'preview.png' },
    width: { type: 'string', default: '1600' },
    height: { type: 'string', default: '900' },
    delay: { type: 'string', default: '2000' },
    timeout: { type: 'string', default: '60000' },
    'full-page': { type: 'boolean', default: true },
  },
  strict: false,
});

const PORT = Number(values.port);
const OUTPUT = resolve(values.output);
const WIDTH = Number(values.width);
const HEIGHT = Number(values.height);
const DELAY = Number(values.delay);
const TIMEOUT = Number(values.timeout);
const FULL_PAGE = values['full-page'];
const URL = `http://localhost:${PORT}/__preview`;

console.log('Starting Nuxt dev server...');
const server = spawn('npx', ['nuxt', 'dev', '--port', String(PORT)], {
  stdio: ['ignore', 'pipe', 'pipe'],
  env: { ...process.env, NODE_ENV: 'development' },
});

let serverOutput = '';
server.stderr.on('data', (d) => (serverOutput += d));
server.stdout.on('data', (d) => (serverOutput += d));

await new Promise((resolve, reject) => {
  const timer = setTimeout(() => {
    console.error('Server output:', serverOutput);
    reject(new Error('Dev server did not start in time'));
  }, TIMEOUT);

  const check = async () => {
    try {
      await fetch(`http://localhost:${PORT}`);
      clearTimeout(timer);
      resolve();
      return;
    } catch {
      /* empty */
    }
    setTimeout(check, 500);
  };

  server.on('error', (err) => {
    clearTimeout(timer);
    reject(err);
  });
  check();
});

console.log(`Server ready, navigating to ${URL}`);

try {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT } });

  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(DELAY);

  mkdirSync(resolve(OUTPUT, '..'), { recursive: true });
  await page.screenshot({ path: OUTPUT, fullPage: FULL_PAGE });
  await browser.close();

  console.log(`Screenshot saved to ${OUTPUT}`);
} finally {
  server.kill();
}

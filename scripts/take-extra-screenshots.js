const { chromium } = require('playwright');
const GIFEncoder = require('gif-encoder-2');
const { PNG } = require('pngjs');
const fs = require('fs');
const path = require('path');

const SAVE_DIR = path.join(__dirname, '..', 'docs', 'assets', 'screenshots');
const BASE_URL = 'http://localhost:5173';

function getRgbaFromPng(buffer) {
  const png = PNG.sync.read(buffer);
  return { data: png.data, width: png.width, height: png.height };
}

async function captureGif(page, durationMs, intervalMs, outputPath) {
  const frames = [];
  const startTime = Date.now();
  while (Date.now() - startTime < durationMs) {
    frames.push(await page.screenshot({ type: 'png' }));
    await page.waitForTimeout(intervalMs);
  }
  console.log(`  ${frames.length} frames captured, encoding GIF...`);

  const { width, height } = getRgbaFromPng(frames[0]);
  const encoder = new GIFEncoder(width, height, 'neuquant', true);
  encoder.setDelay(intervalMs);
  encoder.setQuality(10);
  encoder.setRepeat(0);

  const out = fs.createWriteStream(outputPath);
  encoder.createReadStream().pipe(out);
  encoder.start();
  for (const buf of frames) encoder.addFrame(getRgbaFromPng(buf).data);
  encoder.finish();

  await new Promise((res) => out.on('finish', res));
  console.log(`  Saved: ${outputPath}`);
}

async function run() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1400, height: 860 } });
  const page = await context.newPage();

  console.log('Opening app...');
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);

  // ── 1. 集中力スコア（ヘッダー右端をクリップ） ──────────────────────────
  console.log('Taking screenshot: focus-score...');
  await page.screenshot({
    path: path.join(SAVE_DIR, 'focus-score.png'),
    clip: { x: 900, y: 0, width: 500, height: 55 },
  });

  // ── 2. 花火アニメーション GIF ──────────────────────────────────────────
  console.log('Preparing fireworks GIF...');

  // CDN から canvas-confetti を注入
  await page.addScriptTag({
    url: 'https://cdn.jsdelivr.net/npm/canvas-confetti@1.9.4/dist/confetti.browser.min.js',
  });
  await page.waitForTimeout(200);

  // Lv.3 スタイルの打ち上げ花火を発動
  await page.evaluate(() => {
    const rnd = (min, max) => Math.random() * (max - min) + min;
    const COLOR_SETS = [
      ['#7c3aed', '#a855f7', '#c084fc', '#e9d5ff'],
      ['#fbbf24', '#f59e0b', '#fcd34d', '#fef3c7'],
      ['#34d399', '#10b981', '#6ee7b7', '#d1fae5'],
      ['#f87171', '#ef4444', '#fca5a5', '#fee2e2'],
      ['#60a5fa', '#3b82f6', '#93c5fd', '#dbeafe'],
      ['#f9a8d4', '#ec4899', '#fbcfe8', '#fce7f3'],
    ];
    const positions = [0.12, 0.30, 0.50, 0.70, 0.88, 0.20, 0.60, 0.40, 0.80, 0.25];

    for (let i = 0; i < 10; i++) {
      const delay = i < 6 ? i * 360 : (i - 6) * 130 + 6 * 360;
      setTimeout(() => {
        const x = Math.max(0.05, Math.min(0.95, positions[i] + rnd(-0.05, 0.05)));
        const targetY = rnd(0.05, 0.32);
        const colors = COLOR_SETS[Math.floor(rnd(0, COLOR_SETS.length))];

        // 打ち上げ軌跡
        window.confetti({
          particleCount: 22, angle: 90, spread: 4,
          origin: { x, y: 1.0 }, startVelocity: 62, ticks: 85,
          gravity: 0.45, colors: ['#ffffff', '#fffde7', '#fef9c3'], scalar: 0.45,
        });

        // 爆発
        setTimeout(() => {
          window.confetti({
            particleCount: 110, startVelocity: 24, spread: 360,
            origin: { x, y: targetY }, ticks: 300, gravity: 0.72,
            colors, scalar: 1.25, shapes: ['circle', 'square'],
          });
          window.confetti({
            particleCount: 35, startVelocity: 9, spread: 360,
            origin: { x, y: targetY }, ticks: 180, gravity: 0.35,
            colors: ['#ffffff', '#ffd700', '#fff9c4'], shapes: ['star'], scalar: 0.85,
          });
        }, 280 + (1 - targetY) * 70);
      }, delay);
    }
  });

  // アニメーション録画（4.5秒）
  console.log('  Recording fireworks animation...');
  await captureGif(page, 4500, 80, path.join(SAVE_DIR, 'task-complete.gif'));

  await browser.close();
  console.log('All done!');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

const { chromium } = require('playwright');
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const SAVE_DIR = path.join(__dirname, '..', 'docs', 'assets');
const VIDEO_DIR = path.join(__dirname, 'tmp-video');
const BASE_URL = 'http://localhost:5173';
const FFMPEG = [
  process.env.FFMPEG_PATH,
  'C:\\Users\\3fort\\AppData\\Local\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-8.1.1-full_build\\bin\\ffmpeg.exe',
].find((p) => p && fs.existsSync(p));

if (!FFMPEG) throw new Error('ffmpeg not found. Set FFMPEG_PATH env var.');
console.log('ffmpeg:', FFMPEG);

// 指定ミリ秒待つ
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ゆっくりマウス移動（DnD認識させるため）
async function mouseMoveSlowly(page, x1, y1, x2, y2, steps = 40) {
  for (let i = 0; i <= steps; i++) {
    await page.mouse.move(x1 + ((x2 - x1) * i) / steps, y1 + ((y2 - y1) * i) / steps);
    await wait(20);
  }
}

// HTML5 DnD を dataTransfer 付きでシミュレート
async function simulateDrop(page, taskId, targetSelector) {
  await page.evaluate(
    ({ taskId, targetSelector }) => {
      const target = document.querySelector(targetSelector);
      if (!target) return;
      const dt = new DataTransfer();
      dt.setData('taskId', String(taskId));
      target.dispatchEvent(new DragEvent('dragover', { dataTransfer: dt, bubbles: true, cancelable: true }));
      target.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
    },
    { taskId, targetSelector },
  );
}

async function run() {
  if (!fs.existsSync(VIDEO_DIR)) fs.mkdirSync(VIDEO_DIR, { recursive: true });
  if (!fs.existsSync(SAVE_DIR)) fs.mkdirSync(SAVE_DIR, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    recordVideo: { dir: VIDEO_DIR, size: { width: 1280, height: 720 } },
  });
  const page = await context.newPage();

  // ── ① アプリを開く ────────────────────────────────────────────────────
  console.log('Opening app...');
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await wait(2000); // ボード全体を見せる

  // ── ② 検索 → クリア ──────────────────────────────────────────────────
  console.log('Demonstrating search...');
  const searchBox = page.locator('input[placeholder*="検索"], input[type="search"]').first();
  await searchBox.click();
  await wait(400);
  await page.keyboard.type('API', { delay: 120 });
  await wait(1200);
  await page.keyboard.triple_press?.('a').catch(() => {});
  await searchBox.fill('');
  await page.keyboard.press('Escape');
  await wait(800);

  // ── ③ タスクを 完了 カラムへドラッグ ──────────────────────────────────
  console.log('Dragging task to 完了 column...');

  // Lv.3オーバーレイが出ないようにカウントを0にリセット
  await page.evaluate(() => localStorage.setItem('taskboard_completions', '0'));

  // 完了カラムのIDをAPIから取得
  const columns = await page.evaluate(() => fetch('/api/columns').then((r) => r.json()));
  const doneCol = columns.find((c) => c.name.includes('完了'));
  const tasks = await page.evaluate(() => fetch('/api/tasks').then((r) => r.json()));
  // 進行中のタスクを探す
  const progressCol = columns.find((c) => c.name.includes('進行中'));
  const taskToMove = tasks.find((t) => t.columnId === progressCol?.id);

  if (taskToMove && doneCol) {
    // タスクカードの位置を取得
    const card = page
      .locator('[draggable="true"]')
      .filter({ hasText: taskToMove.title })
      .first();
    const cardBox = await card.boundingBox().catch(() => null);

    // 完了カラムのドロップ先位置
    const doneHeader = page.locator('text=完了').first();
    const doneBox = await doneHeader.boundingBox().catch(() => null);

    if (cardBox && doneBox) {
      const srcX = cardBox.x + cardBox.width / 2;
      const srcY = cardBox.y + cardBox.height / 2;
      const dstX = doneBox.x + doneBox.width / 2;
      const dstY = doneBox.y + doneBox.height + 120;

      // マウスドラッグ（視覚的演出）
      await page.mouse.move(srcX, srcY);
      await wait(300);
      await page.mouse.down();
      await wait(200);
      await mouseMoveSlowly(page, srcX, srcY, dstX, dstY, 50);
      await wait(300);
      await page.mouse.up();
      await wait(300);

      // DnD イベントをディスパッチしてアプリ状態を更新
      const colSelector = `[class*="column"]:has(h2:text("完了"), h3:text("完了"), [class*="title"]:text("完了"))`;
      await simulateDrop(page, taskToMove.id, colSelector).catch(async () => {
        // フォールバック: 直接APIで移動
        await page.evaluate(
          ({ taskId, colId }) =>
            fetch(`/api/tasks/${taskId}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ columnId: colId }),
            }),
          { taskId: taskToMove.id, colId: doneCol.id },
        );
      });
    }
  }

  // ── ④ 花火アニメーション ───────────────────────────────────────────────
  console.log('Triggering fireworks...');
  await page.addScriptTag({
    url: 'https://cdn.jsdelivr.net/npm/canvas-confetti@1.9.4/dist/confetti.browser.min.js',
  });
  await wait(300);

  await page.evaluate(() => {
    const rnd = (min, max) => Math.random() * (max - min) + min;
    const COLOR_SETS = [
      ['#7c3aed', '#a855f7', '#c084fc'],
      ['#fbbf24', '#f59e0b', '#fcd34d'],
      ['#34d399', '#10b981', '#6ee7b7'],
      ['#f87171', '#ef4444', '#fca5a5'],
      ['#60a5fa', '#3b82f6', '#93c5fd'],
    ];
    const positions = [0.15, 0.35, 0.55, 0.75, 0.25, 0.65, 0.45, 0.85, 0.10, 0.90];
    for (let i = 0; i < 10; i++) {
      setTimeout(() => {
        const x = Math.max(0.05, Math.min(0.95, positions[i] + rnd(-0.05, 0.05)));
        const y = rnd(0.05, 0.30);
        const colors = COLOR_SETS[i % COLOR_SETS.length];
        window.confetti({ particleCount: 22, angle: 90, spread: 4, origin: { x, y: 1 }, startVelocity: 62, ticks: 85, gravity: 0.45, colors: ['#fff', '#fffde7'], scalar: 0.45 });
        setTimeout(() => {
          window.confetti({ particleCount: 110, startVelocity: 24, spread: 360, origin: { x, y }, ticks: 300, gravity: 0.72, colors, scalar: 1.25 });
        }, 300);
      }, i * 380);
    }
  });

  await wait(4500); // 花火が終わるまで待つ
  await wait(1000); // エンド余韻

  // ── 録画終了 ──────────────────────────────────────────────────────────
  console.log('Closing browser...');
  const videoPath = await page.video()?.path();
  await context.close();
  await browser.close();

  if (!videoPath) throw new Error('Video path not found');
  console.log('webm saved:', videoPath);

  // ── ffmpeg で webm → mp4 変換 ──────────────────────────────────────────
  const outputMp4 = path.join(SAVE_DIR, 'demo.mp4');
  console.log('Converting to mp4...');
  execSync(
    `"${FFMPEG}" -y -i "${videoPath}" -vf "fps=24,scale=1280:720" -c:v libx264 -preset fast -crf 22 -pix_fmt yuv420p "${outputMp4}"`,
  );
  console.log('mp4 saved:', outputMp4);

  // 一時ファイル削除
  fs.unlinkSync(videoPath);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

const { chromium } = require('playwright');
const path = require('path');

const SAVE_DIR = path.join(__dirname, '..', 'docs', 'assets', 'screenshots');
const BASE_URL = 'http://localhost:5173';

async function takeScreenshots() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1400, height: 860 },
  });
  const page = await context.newPage();

  console.log('Opening app...');
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);

  // 1. メインボード（ライトモード）
  console.log('Taking screenshot: main-board...');
  await page.screenshot({ path: path.join(SAVE_DIR, 'main-board.png'), fullPage: false });

  // 2. タスク編集モーダル（最初のタスクカードのeditアイコンをクリック）
  console.log('Taking screenshot: task-edit-modal...');
  const editBtn = page.locator('[data-testid="edit-button"], button[aria-label*="edit"], button[title*="edit"], button[title*="編集"]').first();
  const hasEditBtn = await editBtn.count();
  if (hasEditBtn) {
    await editBtn.click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(SAVE_DIR, 'task-edit-modal.png'), fullPage: false });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
  } else {
    // フォールバック：最初のカードをクリック
    const firstCard = page.locator('[draggable="true"], .task-card, [class*="card"]').first();
    if (await firstCard.count()) {
      await firstCard.dblclick();
      await page.waitForTimeout(600);
      await page.screenshot({ path: path.join(SAVE_DIR, 'task-edit-modal.png'), fullPage: false });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(400);
    }
  }

  // オーバーレイが残っている場合はクリックして閉じる
  const overlay = page.locator('[class*="overlay"]');
  if (await overlay.count() > 0) {
    await overlay.first().click({ force: true, position: { x: 10, y: 10 } }).catch(() => {});
    await page.waitForTimeout(500);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
  }

  // 3. ダークモード
  console.log('Taking screenshot: dark-mode...');
  const darkToggle = page.locator('button[title*="ダーク"], button[title*="dark"], button[aria-label*="dark"], button[aria-label*="ダーク"]').first();
  if (await darkToggle.count()) {
    await darkToggle.click({ force: true });
    await page.waitForTimeout(800);
  }
  await page.screenshot({ path: path.join(SAVE_DIR, 'dark-mode.png'), fullPage: false });

  await browser.close();
  console.log('Done! Screenshots saved to docs/assets/screenshots/');
}

takeScreenshots().catch(err => {
  console.error(err);
  process.exit(1);
});

import confetti from 'canvas-confetti';

const STORAGE_KEY = 'taskboard_completions';

export function getCompletionCount(): number {
  return parseInt(localStorage.getItem(STORAGE_KEY) ?? '0', 10);
}

export function incrementCompletionCount(): number {
  const next = getCompletionCount() + 1;
  localStorage.setItem(STORAGE_KEY, String(next));
  return next;
}

export function resetCompletionCount(): void {
  localStorage.setItem(STORAGE_KEY, '0');
}

// Lv.1: 小さな紙吹雪
function triggerLv1() {
  confetti({
    particleCount: 60,
    spread: 55,
    origin: { y: 0.65 },
    colors: ['#7c3aed', '#a78bfa', '#ddd6fe', '#f9a8d4', '#fbbf24'],
  });
}

// Lv.2: 星のシャワー（両端から）
function triggerLv2() {
  const fire = (originX: number, angle: number) => {
    confetti({
      particleCount: 40,
      angle,
      spread: 60,
      origin: { x: originX, y: 0.7 },
      shapes: ['star'],
      colors: ['#fbbf24', '#f59e0b', '#fcd34d', '#7c3aed', '#fff'],
      scalar: 1.2,
    });
  };
  fire(0.1, 60);
  fire(0.9, 120);
}

const rnd = (min: number, max: number) => Math.random() * (max - min) + min;

const COLOR_SETS = [
  ['#7c3aed', '#a855f7', '#c084fc', '#e9d5ff'],
  ['#fbbf24', '#f59e0b', '#fcd34d', '#fef3c7'],
  ['#34d399', '#10b981', '#6ee7b7', '#d1fae5'],
  ['#f87171', '#ef4444', '#fca5a5', '#fee2e2'],
  ['#60a5fa', '#3b82f6', '#93c5fd', '#dbeafe'],
  ['#f9a8d4', '#ec4899', '#fbcfe8', '#fce7f3'],
  ['#fb923c', '#f97316', '#fdba74', '#fff7ed'],
];

// 1発の打ち上げ花火: 下から軌跡→上空で爆発
function launchFirework(x: number, targetY: number, colors: string[], zIndex = 200) {
  confetti({
    particleCount: 22,
    angle: 90,
    spread: 4,
    origin: { x, y: 1.0 },
    startVelocity: 62,
    ticks: 85,
    gravity: 0.45,
    colors: ['#ffffff', '#fffde7', '#fef9c3'],
    scalar: 0.45,
    drift: 0,
    zIndex,
  });

  const travelMs = 280 + (1 - targetY) * 70;
  setTimeout(() => {
    confetti({
      particleCount: 110,
      startVelocity: 24,
      spread: 360,
      origin: { x, y: targetY },
      ticks: 300,
      gravity: 0.72,
      colors,
      scalar: 1.25,
      shapes: ['circle', 'square'],
      zIndex,
    });
    confetti({
      particleCount: 35,
      startVelocity: 9,
      spread: 360,
      origin: { x, y: targetY },
      ticks: 180,
      gravity: 0.35,
      colors: ['#ffffff', '#ffd700', '#fff9c4'],
      shapes: ['star'],
      scalar: 0.85,
      zIndex,
    });
  }, travelMs);
}

// Lv.3: 打ち上げ花火を連発（豪華版）
// zIndex 9995 = 夜空オーバーレイ(9990)の上に花火を描画
function triggerLv3() {
  const TOTAL = 14;
  const FIREWORK_Z = 9995;
  const positions = [0.12, 0.3, 0.5, 0.7, 0.88, 0.2, 0.6, 0.4, 0.8, 0.25, 0.55, 0.75, 0.15, 0.45];

  for (let i = 0; i < TOTAL; i++) {
    const isFinale = i >= TOTAL - 4;
    const delay = isFinale
      ? (TOTAL - 4) * 360 + (i - (TOTAL - 4)) * 130
      : i * 360;

    setTimeout(() => {
      const x = positions[i] + rnd(-0.05, 0.05);
      const targetY = rnd(0.05, 0.32);
      const colors = COLOR_SETS[Math.floor(rnd(0, COLOR_SETS.length))];
      launchFirework(Math.max(0.05, Math.min(0.95, x)), targetY, colors, FIREWORK_Z);
    }, delay);
  }
}

export type CelebrationLevel = 1 | 2 | 3;

export function getCelebrationLevel(count: number): CelebrationLevel {
  if (count % 10 === 0) return 3;
  if (count % 5 === 0) return 2;
  return 1;
}

export function triggerCelebration(level: CelebrationLevel) {
  if (level === 1) triggerLv1();
  else if (level === 2) triggerLv2();
  else triggerLv3();
}

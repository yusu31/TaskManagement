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

// Lv.3: 花火（両端から連続）
function triggerLv3() {
  const duration = 2000;
  const end = Date.now() + duration;

  const frame = () => {
    confetti({
      particleCount: 5,
      angle: 60,
      spread: 55,
      origin: { x: 0, y: 0.7 },
      colors: ['#7c3aed', '#f9a8d4', '#fbbf24', '#34d399'],
    });
    confetti({
      particleCount: 5,
      angle: 120,
      spread: 55,
      origin: { x: 1, y: 0.7 },
      colors: ['#7c3aed', '#f9a8d4', '#fbbf24', '#34d399'],
    });
    if (Date.now() < end) requestAnimationFrame(frame);
  };
  frame();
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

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

const rnd = (min: number, max: number) => Math.random() * (max - min) + min;

// Lv.3: 打ち上げ花火（上空でランダムに爆発）
function triggerLv3() {
  const duration = 3500;
  const end = Date.now() + duration;
  const colors = ['#7c3aed', '#f9a8d4', '#fbbf24', '#34d399', '#f87171', '#60a5fa', '#fff'];

  const burst = () => {
    const timeLeft = end - Date.now();
    if (timeLeft <= 0) return;

    const particleCount = Math.floor(60 * (timeLeft / duration));

    // 上空左側で爆発
    confetti({
      particleCount,
      startVelocity: 28,
      spread: 360,
      origin: { x: rnd(0.1, 0.45), y: rnd(0.05, 0.38) },
      colors,
      ticks: 220,
      gravity: 0.75,
      scalar: 1.1,
    });
    // 上空右側で爆発
    confetti({
      particleCount,
      startVelocity: 28,
      spread: 360,
      origin: { x: rnd(0.55, 0.9), y: rnd(0.05, 0.38) },
      colors,
      ticks: 220,
      gravity: 0.75,
      scalar: 1.1,
    });

    setTimeout(burst, 320);
  };
  burst();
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

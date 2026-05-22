import type { CareerPath } from '../types/career';
import { getConfig } from './careerVisualConfig';
import styles from './CareerMonsterSVG.module.css';

interface Props {
  level: number;
  careerPath: CareerPath;
  animated?: boolean;
}

export function CareerMonsterSVG({ level, careerPath, animated = true }: Props) {
  const cfg = getConfig(level, careerPath);
  const bodyId  = `bodyGrad-${level}-${careerPath}`;
  const suitId  = `suitGrad-${level}-${careerPath}`;
  const skinId  = `skinGrad-${level}-${careerPath}`;
  const shadowId = `shadow-${level}-${careerPath}`;
  const glowId  = `glow-${level}-${careerPath}`;
  const fireId  = `fire-${level}-${careerPath}`;

  return (
    <svg
      viewBox="0 0 200 280"
      className={`${styles.svg} ${animated ? styles.animated : ''}`}
      aria-label={`Lv.${level} キャリアキャラクター`}
    >
      <defs>
        {/* ボディグラデーション（3D球体感） */}
        <radialGradient id={bodyId} cx="38%" cy="32%" r="65%">
          <stop offset="0%"   stopColor={cfg.bodyHighlight} />
          <stop offset="55%"  stopColor={cfg.bodyBase} />
          <stop offset="100%" stopColor={cfg.bodyShadow} />
        </radialGradient>

        {/* スーツグラデーション */}
        <radialGradient id={suitId} cx="40%" cy="30%" r="70%">
          <stop offset="0%"   stopColor={cfg.suitHighlight} />
          <stop offset="60%"  stopColor={cfg.suitBase} />
          <stop offset="100%" stopColor={cfg.suitShadow} />
        </radialGradient>

        {/* 肌グラデーション */}
        <radialGradient id={skinId} cx="35%" cy="30%" r="65%">
          <stop offset="0%"   stopColor={cfg.skinHighlight} />
          <stop offset="100%" stopColor={cfg.skinBase} />
        </radialGradient>

        {/* ドロップシャドウ */}
        <filter id={shadowId} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="2" dy="6" stdDeviation="5" floodColor={cfg.bodyShadow} floodOpacity="0.35" />
        </filter>

        {/* グロー（glow/fireパス用） */}
        <filter id={glowId} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {/* 炎エフェクト用グラデーション */}
        <radialGradient id={fireId} cx="50%" cy="80%" r="60%">
          <stop offset="0%"   stopColor="#ff8c00" stopOpacity="0.9" />
          <stop offset="50%"  stopColor="#ff4400" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#ff0000" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* ── オーラ（背景） ── */}
      {cfg.aura === 'fire' && (
        <g className={styles.auraFire}>
          <ellipse cx="100" cy="200" rx="70" ry="50" fill={`url(#${fireId})`} />
          <ellipse cx="100" cy="180" rx="50" ry="40" fill={`url(#${fireId})`} opacity="0.7" />
        </g>
      )}
      {cfg.aura === 'glow' && (
        <g className={styles.auraGlow}>
          <ellipse cx="100" cy="145" rx="75" ry="85" fill={cfg.bodyBase} opacity="0.15" />
          <ellipse cx="100" cy="145" rx="60" ry="70" fill={cfg.bodyHighlight} opacity="0.1" />
        </g>
      )}
      {cfg.aura === 'mist' && (
        <g className={styles.auraMist}>
          <ellipse cx="100" cy="155" rx="80" ry="75" fill={cfg.bodyShadow} opacity="0.12" />
        </g>
      )}
      {cfg.aura === 'soft' && (
        <ellipse cx="100" cy="150" rx="65" ry="75" fill={cfg.bodyBase} opacity="0.08" />
      )}

      {/* ── 影（地面） ── */}
      <ellipse
        cx="100" cy="268" rx="52" ry="8"
        fill="#000" opacity="0.12"
        className={styles.shadow}
      />

      <g className={styles.floatGroup} filter={`url(#${shadowId})`}>
        {/* ── 体（胴体） ── */}
        {cfg.bodyShape === 'tall' ? (
          <rect x="62" y="145" width="76" height="100" rx="16"
            fill={`url(#${suitId})`} />
        ) : cfg.bodyShape === 'slim' ? (
          <rect x="68" y="148" width="64" height="96" rx="14"
            fill={`url(#${suitId})`} />
        ) : (
          <ellipse cx="100" cy="195" rx="44" ry="52"
            fill={`url(#${suitId})`} />
        )}

        {/* ── 頭 ── */}
        <ellipse
          cx="100" cy="118"
          rx={cfg.bodyShape === 'slim' ? 36 : 42}
          ry={cfg.bodyShape === 'slim' ? 38 : 44}
          fill={`url(#${bodyId})`}
        />

        {/* ── 首 ── */}
        <rect
          x={cfg.bodyShape === 'slim' ? 85 : 84}
          y="155"
          width={cfg.bodyShape === 'slim' ? 30 : 32}
          height="10"
          fill={`url(#${skinId})`}
        />

        {/* ── 顔のパーツ ── */}
        <EyeSet eyeStyle={cfg.eyeStyle} cx={100} cy={112} />

        {/* ── 口 ── */}
        <MouthPath level={level} cx={100} cy={130} />

        {/* ── 耳 ── */}
        <ellipse cx={cfg.bodyShape === 'slim' ? 63 : 58} cy="118" rx="6" ry="8"
          fill={`url(#${bodyId})`} />
        <ellipse cx={cfg.bodyShape === 'slim' ? 137 : 142} cy="118" rx="6" ry="8"
          fill={`url(#${bodyId})`} />

        {/* ── アクセサリー ── */}
        <AccessoryComponent accessory={cfg.accessory} suitId={suitId} cx={100} />

        {/* ── Lv7-8: クラウン（glow効果付き） ── */}
        {level >= 7 && cfg.accessory === 'crown' && (
          <g filter={`url(#${glowId})`}>
            <polygon points="100,70 85,85 75,78 80,88 120,88 125,78 115,85"
              fill="#ffd700" stroke="#ffaa00" strokeWidth="1" />
            <circle cx="100" cy="74" r="4" fill="#fff8a0" />
            <circle cx="82"  cy="82" r="3" fill="#ffcc00" />
            <circle cx="118" cy="82" r="3" fill="#ffcc00" />
          </g>
        )}
      </g>
    </svg>
  );
}

// ── 目コンポーネント ──────────────────────────────────
function EyeSet({ eyeStyle, cx, cy }: { eyeStyle: string; cx: number; cy: number }) {
  const lx = cx - 14;
  const rx = cx + 14;

  if (eyeStyle === 'sharp') {
    return (
      <g className={styles.eyes}>
        {/* 左目（鋭い） */}
        <ellipse cx={lx} cy={cy} rx="7" ry="5" fill="#111" />
        <ellipse cx={lx - 1} cy={cy - 1} rx="2.5" ry="2" fill="white" opacity="0.7" />
        {/* 右目 */}
        <ellipse cx={rx} cy={cy} rx="7" ry="5" fill="#111" />
        <ellipse cx={rx - 1} cy={cy - 1} rx="2.5" ry="2" fill="white" opacity="0.7" />
        {/* 眉（鋭い） */}
        <line x1={lx - 8} y1={cy - 8} x2={lx + 6} y2={cy - 6} stroke="#333" strokeWidth="2.5" strokeLinecap="round" />
        <line x1={rx - 6} y1={cy - 6} x2={rx + 8} y2={cy - 8} stroke="#333" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    );
  }

  if (eyeStyle === 'sleepy') {
    return (
      <g className={styles.eyes}>
        {/* 左目（眠そう） */}
        <ellipse cx={lx} cy={cy} rx="7" ry="3.5" fill="#222" />
        <line x1={lx - 7} y1={cy - 2} x2={lx + 7} y2={cy - 2} stroke="#555" strokeWidth="1.5" />
        <ellipse cx={lx - 1} cy={cy - 0.5} rx="2" ry="1.5" fill="white" opacity="0.6" />
        {/* 右目 */}
        <ellipse cx={rx} cy={cy} rx="7" ry="3.5" fill="#222" />
        <line x1={rx - 7} y1={cy - 2} x2={rx + 7} y2={cy - 2} stroke="#555" strokeWidth="1.5" />
        <ellipse cx={rx - 1} cy={cy - 0.5} rx="2" ry="1.5" fill="white" opacity="0.6" />
      </g>
    );
  }

  if (eyeStyle === 'determined') {
    return (
      <g className={styles.eyes}>
        <ellipse cx={lx} cy={cy} rx="7" ry="6.5" fill="#1a1a1a" />
        <circle cx={lx} cy={cy} r="4" fill="#2a3a5a" />
        <ellipse cx={lx - 1.5} cy={cy - 1.5} rx="2" ry="1.5" fill="white" opacity="0.8" />
        <ellipse cx={rx} cy={cy} rx="7" ry="6.5" fill="#1a1a1a" />
        <circle cx={rx} cy={cy} r="4" fill="#2a3a5a" />
        <ellipse cx={rx - 1.5} cy={cy - 1.5} rx="2" ry="1.5" fill="white" opacity="0.8" />
        {/* 眉（凛々しい） */}
        <line x1={lx - 8} y1={cy - 9} x2={lx + 7} y2={cy - 7} stroke="#333" strokeWidth="2.5" strokeLinecap="round" />
        <line x1={rx - 7} y1={cy - 7} x2={rx + 8} y2={cy - 9} stroke="#333" strokeWidth="2.5" strokeLinecap="round" />
      </g>
    );
  }

  // round（デフォルト）
  return (
    <g className={styles.eyes}>
      <ellipse cx={lx} cy={cy} rx="7.5" ry="8" fill="#1a1a1a" />
      <circle cx={lx} cy={cy} r="4.5" fill="#3a5a8a" />
      <ellipse cx={lx - 2} cy={cy - 2} rx="2.5" ry="2" fill="white" opacity="0.85" />
      <ellipse cx={rx} cy={cy} rx="7.5" ry="8" fill="#1a1a1a" />
      <circle cx={rx} cy={cy} r="4.5" fill="#3a5a8a" />
      <ellipse cx={rx - 2} cy={cy - 2} rx="2.5" ry="2" fill="white" opacity="0.85" />
    </g>
  );
}

// ── 口コンポーネント ──────────────────────────────────
function MouthPath({ level, cx, cy }: { level: number; cx: number; cy: number }) {
  if (level >= 7) {
    // 高レベル：クールな薄い笑み
    return <path d={`M${cx - 9},${cy} Q${cx},${cy + 7} ${cx + 9},${cy}`}
      fill="none" stroke="#333" strokeWidth="2.5" strokeLinecap="round" />;
  }
  if (level >= 5) {
    // 中レベル：真剣な顔
    return <line x1={cx - 8} y1={cy + 2} x2={cx + 8} y2={cy + 2}
      stroke="#333" strokeWidth="2.5" strokeLinecap="round" />;
  }
  if (level >= 3) {
    // 分岐後：少し自信ある顔
    return <path d={`M${cx - 8},${cy} Q${cx},${cy + 6} ${cx + 8},${cy}`}
      fill="none" stroke="#444" strokeWidth="2" strokeLinecap="round" />;
  }
  // 新入社員：ちょっと不安そう
  return <path d={`M${cx - 7},${cy + 2} Q${cx},${cy - 2} ${cx + 7},${cy + 2}`}
    fill="none" stroke="#555" strokeWidth="2" strokeLinecap="round" />;
}

// ── アクセサリーコンポーネント ──────────────────────────
function AccessoryComponent({ accessory, suitId, cx }: { accessory: string; suitId: string; cx: number }) {
  if (accessory === 'tie') {
    return (
      <g>
        <polygon points={`${cx},162 ${cx - 6},170 ${cx},192 ${cx + 6},170`}
          fill="#c0392b" />
        <polygon points={`${cx},162 ${cx - 5},158 ${cx + 5},158`}
          fill="#e74c3c" />
      </g>
    );
  }

  if (accessory === 'briefcase') {
    return (
      <g>
        <rect x={cx + 30} y="190" width="28" height="22" rx="4"
          fill={`url(#${suitId})`} stroke="#aaa" strokeWidth="1.5" />
        <rect x={cx + 37} y="186" width="14" height="6" rx="3"
          fill="none" stroke="#aaa" strokeWidth="1.5" />
        <line x1={cx + 44} y1="190" x2={cx + 44} y2="212"
          stroke="#aaa" strokeWidth="1" />
      </g>
    );
  }

  if (accessory === 'heels') {
    return (
      <g>
        <path d={`M${cx - 18},242 L${cx - 8},250 L${cx - 4},250 L${cx - 4},242 Z`}
          fill="#d4a0b0" />
        <path d={`M${cx + 4},242 L${cx + 14},250 L${cx + 18},250 L${cx + 18},242 Z`}
          fill="#d4a0b0" />
      </g>
    );
  }

  if (accessory === 'coffee') {
    return (
      <g>
        <rect x={cx + 28} y="195" width="20" height="16" rx="3"
          fill="white" stroke="#ccc" strokeWidth="1" />
        <path d={`M${cx + 48},200 Q${cx + 56},200 ${cx + 56},207 Q${cx + 56},214 ${cx + 48},214`}
          fill="none" stroke="#ccc" strokeWidth="1.5" />
        <rect x={cx + 30} y="197" width="16" height="5" rx="2"
          fill="#7b4f2e" opacity="0.6" />
        {/* 湯気 */}
        <path d={`M${cx + 34},193 Q${cx + 36},188 ${cx + 34},183`}
          fill="none" stroke="#ccc" strokeWidth="1.5" strokeLinecap="round" />
        <path d={`M${cx + 40},193 Q${cx + 42},187 ${cx + 40},182`}
          fill="none" stroke="#ccc" strokeWidth="1.5" strokeLinecap="round" />
      </g>
    );
  }

  if (accessory === 'glasses') {
    return (
      <g>
        <circle cx={cx - 14} cy={112} r="9" fill="none" stroke="#aaa" strokeWidth="2" />
        <circle cx={cx + 14} cy={112} r="9" fill="none" stroke="#aaa" strokeWidth="2" />
        <line x1={cx - 5} y1={112} x2={cx + 5} y2={112} stroke="#aaa" strokeWidth="2" />
        <line x1={cx - 23} y1={108} x2={cx - 26} y2={106} stroke="#aaa" strokeWidth="1.5" />
        <line x1={cx + 23} y1={108} x2={cx + 26} y2={106} stroke="#aaa" strokeWidth="1.5" />
      </g>
    );
  }

  if (accessory === 'badge') {
    return (
      <g opacity="0.8">
        <rect x={cx + 18} y="168" width="16" height="20" rx="3"
          fill="white" stroke="#ccc" strokeWidth="1" />
        <rect x={cx + 21} y="171" width="10" height="4" rx="1"
          fill="#7ab0d0" />
        <line x1={cx + 21} y1="178" x2={cx + 31} y2="178"
          stroke="#ccc" strokeWidth="1" />
        <line x1={cx + 21} y1="181" x2={cx + 28} y2="181"
          stroke="#ccc" strokeWidth="1" />
      </g>
    );
  }

  // crown は LevelUpModal のグラデーション付きで実装済み
  return null;
}

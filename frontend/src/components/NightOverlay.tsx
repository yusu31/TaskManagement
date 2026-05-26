import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import styles from './NightOverlay.module.css';

interface Props {
  count: number;
  onClose: () => void;
}

export function NightOverlay({ count, onClose }: Props) {
  const [fading, setFading] = useState(false);
  const fadingRef = useRef(false);

  const dismiss = useCallback(() => {
    if (fadingRef.current) return;
    fadingRef.current = true;
    setFading(true);
    setTimeout(onClose, 900);
  }, [onClose]);

  useEffect(() => {
    const t = setTimeout(dismiss, 5000);
    return () => clearTimeout(t);
  }, [dismiss]);

  const stars = useMemo(() =>
    Array.from({ length: 160 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 2.2 + 0.4,
      delay: Math.random() * 4,
      duration: Math.random() * 2 + 1.5,
    })), []
  );

  // 流れ星（数本）
  const meteors = useMemo(() =>
    Array.from({ length: 5 }, (_, i) => ({
      id: i,
      x: 15 + i * 17,
      delay: 0.5 + i * 1.1,
    })), []
  );

  return (
    <div
      className={`${styles.overlay} ${fading ? styles.fadeOut : styles.fadeIn}`}
      onClick={dismiss}
    >
      {/* 星 */}
      {stars.map((s) => (
        <span
          key={s.id}
          className={styles.star}
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            width: `${s.size}px`,
            height: `${s.size}px`,
            animationDelay: `${s.delay}s`,
            animationDuration: `${s.duration}s`,
          }}
        />
      ))}

      {/* 流れ星 */}
      {meteors.map((m) => (
        <span
          key={m.id}
          className={styles.meteor}
          style={{
            left: `${m.x}%`,
            animationDelay: `${m.delay}s`,
          }}
        />
      ))}

      {/* 中央テキスト */}
      <div className={styles.content}>
        <div className={styles.moon}>🌙</div>
        <p className={styles.count}>{count}件達成！</p>
        <p className={styles.sub}>✨ 夜空に花火が咲く ✨</p>
        <p className={styles.hint}>タップで閉じる</p>
      </div>
    </div>
  );
}

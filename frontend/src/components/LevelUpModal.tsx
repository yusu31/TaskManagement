import type { CareerPath } from '../types/career';
import { CareerMonsterSVG } from './CareerMonsterSVG';
import styles from './LevelUpModal.module.css';

interface Props {
  level: number;
  title: string;
  careerPath: CareerPath;
  onClose: () => void;
}

const PATH_LABELS: Record<CareerPath, string> = {
  NEUTRAL: '',
  SALARYMAN: 'サラリーマン路線',
  CAREER_WOMAN: 'キャリアウーマン路線',
  ANNUI: 'アンニュイ路線',
};

export function LevelUpModal({ level, title, careerPath, onClose }: Props) {
  const pathLabel = PATH_LABELS[careerPath];
  const isPathReveal = level === 3 && careerPath !== 'NEUTRAL';

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.sparkles} aria-hidden>
          {['✨','⭐','✨','💫','⭐','✨'].map((s, i) => (
            <span key={i} className={styles.sparkle} style={{ '--i': i } as React.CSSProperties}>
              {s}
            </span>
          ))}
        </div>

        <div className={styles.badge}>LEVEL UP!</div>
        <div className={styles.level}>Lv.{level}</div>
        <div className={styles.title}>{title}</div>

        {isPathReveal && (
          <div className={styles.pathReveal}>
            <span className={styles.pathLabel}>✦ {pathLabel} に覚醒 ✦</span>
          </div>
        )}

        <div className={styles.character}>
          <CareerMonsterSVG level={level} careerPath={careerPath} animated />
        </div>

        <button className={styles.closeBtn} onClick={onClose}>
          つづける →
        </button>
      </div>
    </div>
  );
}

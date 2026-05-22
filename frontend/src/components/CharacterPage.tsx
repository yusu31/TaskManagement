import { useState, useEffect, useRef } from 'react';
import type { CareerCharacter, CareerPath } from '../types/career';
import { fetchCareerCharacter, resetCareerCharacter } from '../api/careerApi';
import { CareerMonsterSVG } from './CareerMonsterSVG';
import { LevelUpModal } from './LevelUpModal';
import styles from './CharacterPage.module.css';

interface Props {
  refreshKey: number;
}

const PATH_LABELS: Record<CareerPath, string> = {
  NEUTRAL: '？？？',
  SALARYMAN: 'サラリーマン',
  CAREER_WOMAN: 'キャリアウーマン',
  ANNUI: 'アンニュイ',
};

const LEVEL_TITLES: Record<number, string> = {
  1: '新入社員',
  2: '後輩社員',
  3: '中堅社員',
  4: 'チームリーダー',
  5: 'マネージャー',
  6: '部長',
  7: '役員',
  8: '伝説の猛者',
};

export function CharacterPage({ refreshKey }: Props) {
  const [character, setCharacter] = useState<CareerCharacter | null>(null);
  const [loading, setLoading]     = useState(true);
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [levelUpData, setLevelUpData] = useState<{ level: number; careerPath: CareerPath } | null>(null);
  const [localRefreshKey, setLocalRefreshKey] = useState(0);

  // localStorageからの既知レベルはrefで管理（再レンダリング不要）
  const knownLevelRef = useRef<number>(
    parseInt(localStorage.getItem('career_last_known_level') ?? '1', 10)
  );

  // App.tsx と同パターン：Promise.then 内でのみ setState（useEffect 内で同期 setState しない）
  useEffect(() => {
    let cancelled = false;
    fetchCareerCharacter()
      .then((data) => {
        if (cancelled) return;
        if (data.level > knownLevelRef.current) {
          setLevelUpData({ level: data.level, careerPath: data.careerPath });
          setShowLevelUp(true);
          localStorage.setItem('career_last_known_level', String(data.level));
          knownLevelRef.current = data.level;
        }
        setCharacter(data);
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [refreshKey, localRefreshKey]);

  const handleReset = async () => {
    if (!confirm('キャラクターをリセットしますか？')) return;
    await resetCareerCharacter();
    localStorage.removeItem('career_last_known_level');
    knownLevelRef.current = 1;
    setLocalRefreshKey((k) => k + 1);
  };

  if (loading) {
    return <div className={styles.loading}>読み込み中...</div>;
  }

  if (!character) {
    return <div className={styles.loading}>キャラクターを取得できませんでした</div>;
  }

  const title = LEVEL_TITLES[character.level] ?? '？';
  const pathLabel = PATH_LABELS[character.careerPath];

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        {/* キャラクタービジュアル */}
        <div className={styles.visualArea}>
          <CareerMonsterSVG level={character.level} careerPath={character.careerPath} />
        </div>

        {/* キャラクター情報 */}
        <div className={styles.infoArea}>
          <div className={styles.levelBadge}>Lv.{character.level}</div>
          <div className={styles.title}>{title}</div>
          <div className={styles.path}>
            {character.careerPath === 'NEUTRAL'
              ? '路線：まだ謎に包まれている...'
              : `路線：${pathLabel}`}
          </div>

          {/* EXPバー */}
          <div className={styles.expSection}>
            <div className={styles.expLabel}>
              {character.level < 8
                ? `EXP: ${character.expInCurrentLevel} / ${character.expInCurrentLevel + character.expForNextLevel}`
                : `EXP: MAX`}
            </div>
            <div className={styles.expBarOuter}>
              <div
                className={styles.expBarInner}
                style={{ width: `${Math.round(character.levelProgress * 100)}%` }}
              />
            </div>
            {character.level < 8 && (
              <div className={styles.expHint}>次のレベルまで {character.expForNextLevel} EXP</div>
            )}
          </div>

          {/* タスク完了統計 */}
          <div className={styles.statsSection}>
            <div className={styles.statsTitle}>タスク完了実績</div>
            <div className={styles.statsGrid}>
              <div className={styles.statItem}>
                <span className={styles.statDot} data-priority="high" />
                <span>HIGH</span>
                <span className={styles.statCount}>{character.completedHighCount}</span>
              </div>
              <div className={styles.statItem}>
                <span className={styles.statDot} data-priority="medium" />
                <span>MEDIUM</span>
                <span className={styles.statCount}>{character.completedMediumCount}</span>
              </div>
              <div className={styles.statItem}>
                <span className={styles.statDot} data-priority="low" />
                <span>LOW</span>
                <span className={styles.statCount}>{character.completedLowCount}</span>
              </div>
              <div className={`${styles.statItem} ${styles.statTotal}`}>
                <span>合計</span>
                <span className={styles.statCount}>{character.totalCompleted}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* リセットボタン（開発用） */}
      <button className={styles.resetBtn} onClick={handleReset}>
        リセット（開発用）
      </button>

      {showLevelUp && levelUpData && (
        <LevelUpModal
          level={levelUpData.level}
          title={LEVEL_TITLES[levelUpData.level] ?? '？'}
          careerPath={levelUpData.careerPath}
          onClose={() => setShowLevelUp(false)}
        />
      )}
    </div>
  );
}

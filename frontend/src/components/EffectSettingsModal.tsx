import { useMemo, useState } from 'react';
import styles from './EffectSettingsModal.module.css';

interface Props {
  enabled: boolean;
  completionCount: number;
  resetDays: number;
  onToggle: () => void;
  onReset: () => void;
  onSetResetDays: (days: number) => void;
  onClose: () => void;
}

export function EffectSettingsModal({ enabled, completionCount, resetDays, onToggle, onReset, onSetResetDays, onClose }: Props) {
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [daysInput, setDaysInput] = useState(String(resetDays === 0 ? '' : resetDays));

  const nextResetDate = useMemo(
    () => localStorage.getItem('taskboard_reset_date'),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [resetDays]
  );

  const handleDaysBlur = () => {
    const num = parseInt(daysInput, 10);
    const val = isNaN(num) || num < 0 ? 0 : num;
    setDaysInput(val === 0 ? '' : String(val));
    onSetResetDays(val);
  };

  const handleReset = () => {
    onReset();
    setShowResetConfirm(false);
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>

        {/* ヘッダー */}
        <div className={styles.header}>
          <span className={styles.headerIcon}>✨</span>
          <h2 className={styles.title}>達成エフェクト</h2>
          <button className={styles.closeBtn} onClick={onClose}>✕</button>
        </div>

        <div className={styles.body}>

          {/* エフェクト ON/OFF */}
          <div className={styles.row}>
            <div className={styles.rowInfo}>
              <span className={styles.rowLabel}>エフェクト</span>
              <span className={styles.rowDesc}>完了時のアニメーション演出</span>
            </div>
            <label className={styles.toggleSwitch}>
              <input type="checkbox" checked={enabled} onChange={onToggle} />
              <span className={styles.toggleKnob} />
            </label>
          </div>

          <div className={styles.divider} />

          {/* 累計完了数 */}
          <div className={styles.row}>
            <div className={styles.rowInfo}>
              <span className={styles.rowLabel}>累計完了数</span>
              <span className={styles.rowDesc}>{completionCount} 件達成中</span>
            </div>
            {showResetConfirm ? (
              <div className={styles.confirmRow}>
                <span className={styles.confirmText}>リセットする？</span>
                <button className={styles.confirmYes} onClick={handleReset}>はい</button>
                <button className={styles.confirmNo} onClick={() => setShowResetConfirm(false)}>いいえ</button>
              </div>
            ) : (
              <button className={styles.resetBtn} onClick={() => setShowResetConfirm(true)}>
                リセット
              </button>
            )}
          </div>

          <div className={styles.divider} />

          {/* 自動リセット */}
          <div className={styles.row}>
            <div className={styles.rowInfo}>
              <span className={styles.rowLabel}>自動リセット</span>
              <span className={styles.rowDesc}>
                {resetDays > 0 && nextResetDate
                  ? `次回: ${nextResetDate.replace(/-/g, '/')}`
                  : '設定なし'}
              </span>
            </div>
            <div className={styles.daysWrap}>
              <input
                type="number"
                min={0}
                max={365}
                className={styles.daysInput}
                value={daysInput}
                placeholder="0"
                onChange={(e) => setDaysInput(e.target.value)}
                onBlur={handleDaysBlur}
              />
              <span className={styles.daysUnit}>日</span>
            </div>
          </div>
          <p className={styles.daysHint}>空欄または 0 で自動リセットなし</p>

        </div>
      </div>
    </div>
  );
}

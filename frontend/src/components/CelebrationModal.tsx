import styles from './CelebrationModal.module.css';

interface Props {
  count: number;
  onClose: () => void;
}

export function CelebrationModal({ count, onClose }: Props) {
  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.fireworks}>🎆</div>
        <h2 className={styles.title}>{count}件達成！</h2>
        <p className={styles.message}>素晴らしい！タスクをたくさん完了しました🎉</p>
        <button className={styles.closeBtn} onClick={onClose}>
          閉じる
        </button>
      </div>
    </div>
  );
}

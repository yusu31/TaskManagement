import styles from './DeleteConfirmModal.module.css';

interface Props {
  taskTitle: string;
  message?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DeleteConfirmModal({ taskTitle, message, onConfirm, onCancel }: Props) {
  const defaultMessage = `「${taskTitle}」を削除します。この操作は元に戻せません。`;
  return (
    <div className={styles.overlay} onClick={onCancel}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <p className={styles.icon}>🗑️</p>
        <h2 className={styles.title}>削除しますか？</h2>
        <p className={styles.message}>{message ?? defaultMessage}</p>
        <div className={styles.actions}>
          <button className={styles.cancelButton} onClick={onCancel}>
            キャンセル
          </button>
          <button className={styles.deleteButton} onClick={onConfirm}>
            削除する
          </button>
        </div>
      </div>
    </div>
  );
}

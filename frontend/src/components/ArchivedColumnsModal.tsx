import { useState, useEffect } from 'react';
import type { Column } from '../types/task';
import { fetchArchivedColumns, restoreColumn } from '../api/columnApi';
import styles from './ArchivedColumnsModal.module.css';

interface Props {
  onClose: () => void;
  onRestored: () => void;
}

export function ArchivedColumnsModal({ onClose, onRestored }: Props) {
  const [columns, setColumns] = useState<Column[]>([]);
  const [loading, setLoading] = useState(true);
  const [restoringId, setRestoringId] = useState<number | null>(null);

  useEffect(() => {
    fetchArchivedColumns()
      .then(setColumns)
      .finally(() => setLoading(false));
  }, []);

  const handleRestore = async (id: number) => {
    setRestoringId(id);
    try {
      await restoreColumn(id);
      setColumns((prev) => prev.filter((c) => c.id !== id));
      onRestored();
    } catch {
      alert('復元に失敗しました。');
    } finally {
      setRestoringId(null);
    }
  };

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString('ja-JP', { year: 'numeric', month: 'short', day: 'numeric' });

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <button className={styles.closeButton} onClick={onClose}>✕</button>
        <h2 className={styles.title}>📦 アーカイブ済みカラム</h2>

        {loading ? (
          <p className={styles.empty}>読み込み中...</p>
        ) : columns.length === 0 ? (
          <p className={styles.empty}>アーカイブされたカラムはありません</p>
        ) : (
          <ul className={styles.list}>
            {columns.map((col) => (
              <li key={col.id} className={styles.item}>
                <div className={styles.itemInfo}>
                  <span className={styles.itemName}>{col.name}</span>
                  <span className={styles.itemDate}>
                    {col.archivedAt ? formatDate(col.archivedAt) : ''} にアーカイブ
                  </span>
                </div>
                <button
                  className={styles.restoreBtn}
                  onClick={() => handleRestore(col.id)}
                  disabled={restoringId === col.id}
                >
                  {restoringId === col.id ? '復元中...' : '復元'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

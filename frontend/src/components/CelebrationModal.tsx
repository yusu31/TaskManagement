import { useEffect, useState } from 'react';
import styles from './CelebrationModal.module.css';

interface Props {
  count: number;
  onClose: () => void;
}

export function CelebrationModal({ count, onClose }: Props) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(onClose, 300);
    }, 3500);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div
      className={`${styles.toast} ${visible ? styles.toastVisible : styles.toastHide}`}
      onClick={() => { setVisible(false); setTimeout(onClose, 300); }}
    >
      <span className={styles.stars}>🎆🎆</span>
      <span className={styles.text}>{count}件達成！！</span>
      <span className={styles.sub}>すごい！！</span>
      <span className={styles.stars}>🎆🎆</span>
    </div>
  );
}

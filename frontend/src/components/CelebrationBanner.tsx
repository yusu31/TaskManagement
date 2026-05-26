import { useEffect, useState } from 'react';
import styles from './CelebrationBanner.module.css';

interface Props {
  count: number;
  onClose: () => void;
}

export function CelebrationBanner({ count, onClose }: Props) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
      setTimeout(onClose, 300);
    }, 2500);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className={`${styles.banner} ${visible ? styles.bannerVisible : styles.bannerHide}`}>
      <span className={styles.stars}>★ ★ ★</span>
      <span className={styles.text}>{count}件達成！</span>
      <span className={styles.stars}>★ ★ ★</span>
    </div>
  );
}

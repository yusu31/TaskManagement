import { useMemo } from 'react';
import type { Task, Column } from '../types/task';
import styles from './StatsPanel.module.css';

interface Props {
  tasks: Task[];
  columns: Column[];
  completionCount: number;
}

export function StatsPanel({ tasks, columns, completionCount }: Props) {
  const stats = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const todayDate = new Date(today);

    const doneColumnIds = new Set(
      columns.filter((c) => c.name === '完了').map((c) => c.id)
    );
    const doneCount  = tasks.filter((t) => doneColumnIds.has(t.columnId)).length;
    const total      = tasks.length;
    const doneRate   = total > 0 ? Math.round((doneCount / total) * 100) : 0;
    const overdueCount = tasks.filter(
      (t) => t.dueDate && new Date(t.dueDate) < todayDate && !doneColumnIds.has(t.columnId)
    ).length;
    const todayCount = tasks.filter(
      (t) => t.dueDate === today && !doneColumnIds.has(t.columnId)
    ).length;

    return { total, doneCount, doneRate, overdueCount, todayCount };
  }, [tasks, columns]);

  return (
    <div className={styles.panel}>
      <div className={styles.stat}>
        <span className={styles.statIcon}>📋</span>
        <span className={styles.statValue}>{stats.total}</span>
        <span className={styles.statLabel}>全タスク</span>
      </div>

      <div className={styles.divider} />

      <div className={styles.stat}>
        <span className={styles.statIcon}>✅</span>
        <span className={styles.statValue}>{stats.doneCount}</span>
        <span className={styles.statLabel}>完了</span>
      </div>

      <div className={styles.progressWrap}>
        <div className={styles.progressBar}>
          <div className={styles.progressFill} style={{ width: `${stats.doneRate}%` }} />
        </div>
        <span className={styles.progressPct}>{stats.doneRate}%</span>
      </div>

      <div className={styles.divider} />

      {stats.overdueCount > 0 && (
        <div className={`${styles.stat} ${styles.statOverdue}`}>
          <span className={styles.statIcon}>⚠️</span>
          <span className={styles.statValue}>{stats.overdueCount}</span>
          <span className={styles.statLabel}>期限切れ</span>
        </div>
      )}

      {stats.todayCount > 0 && (
        <div className={`${styles.stat} ${styles.statToday}`}>
          <span className={styles.statIcon}>📅</span>
          <span className={styles.statValue}>{stats.todayCount}</span>
          <span className={styles.statLabel}>今日期限</span>
        </div>
      )}

      {stats.overdueCount === 0 && stats.todayCount === 0 && (
        <span className={styles.allGood}>🎉 期限切れなし</span>
      )}

      <span className={styles.spacer} />

      <div className={styles.totalCount}>
        <span className={styles.totalCountStar}>⭐</span>
        <span className={styles.totalCountText}>
          累計<span className={styles.totalCountValue}>{completionCount}</span>タスク完了
        </span>
        <span className={styles.totalCountStar}>⭐</span>
      </div>
    </div>
  );
}

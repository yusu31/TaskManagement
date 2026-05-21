import type { FilterState } from '../types/task';
import { getLabelStyle } from '../types/task';
import { useLabelColor } from '../context/LabelColorContext';
import styles from './SearchBar.module.css';

interface Props {
  filter: FilterState;
  onFilterChange: (filter: FilterState) => void;
  totalCount: number;
  filteredCount: number;
  allLabels: string[];
  onLabelManage: () => void;
}

const DEADLINE_FILTERS: { key: FilterState['deadline']; label: string }[] = [
  { key: 'overdue', label: '⚠️ 期限切れ' },
  { key: 'today',   label: '📅 今日期限' },
  { key: 'week',    label: '📆 今週期限' },
];

export function SearchBar({
  filter,
  onFilterChange,
  totalCount,
  filteredCount,
  allLabels,
  onLabelManage,
}: Props) {
  const colorMap = useLabelColor();

  const handleQueryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onFilterChange({ ...filter, q: e.target.value });
  };

  const handleReset = () => {
    onFilterChange({ q: '', labels: [], deadline: null });
  };

  const handleLabelToggle = (label: string) => {
    const next = filter.labels.includes(label)
      ? filter.labels.filter((l) => l !== label)
      : [...filter.labels, label];
    onFilterChange({ ...filter, labels: next });
  };

  const handleDeadlineToggle = (key: FilterState['deadline']) => {
    onFilterChange({ ...filter, deadline: filter.deadline === key ? null : key });
  };

  const sortedLabels = [...allLabels].sort((a, b) => a.localeCompare(b, 'ja'));

  const hasFilter = filter.q || filter.labels.length > 0 || filter.deadline;

  return (
    <div className={styles.bar}>
      {/* 🔍 検索入力欄 */}
      <div className={styles.searchWrap}>
        <span className={styles.searchIcon}>🔍</span>
        <input
          type="text"
          className={styles.input}
          placeholder="タスクを検索..."
          value={filter.q}
          onChange={handleQueryChange}
        />
      </div>

      {/* すべてボタン */}
      <button
        className={`${styles.allBtn} ${!hasFilter ? styles.allBtnActive : ''}`}
        onClick={handleReset}
      >
        すべて
      </button>

      {/* 期限フィルター */}
      <div className={styles.sep} />
      {DEADLINE_FILTERS.map(({ key, label }) => (
        <button
          key={key}
          className={`${styles.deadlineBtn} ${filter.deadline === key ? styles.deadlineBtnActive : ''}`}
          onClick={() => handleDeadlineToggle(key)}
        >
          {label}
        </button>
      ))}

      {/* ラベルセパレーター */}
      {sortedLabels.length > 0 && <div className={styles.sep} />}

      {/* ラベルフィルターチップ */}
      {sortedLabels.map((label) => {
        const { color, bg } = getLabelStyle(label, colorMap[label]);
        const active = filter.labels.includes(label);
        return (
          <button
            key={label}
            className={`${styles.chip} ${active ? styles.chipActive : ''}`}
            style={{
              background: active ? color : bg,
              color: active ? '#fff' : color,
              borderColor: active ? color : 'transparent',
            }}
            onClick={() => handleLabelToggle(label)}
          >
            {label}
          </button>
        );
      })}

      {/* ラベル管理ボタン */}
      <button
        className={styles.labelManageBtn}
        onClick={onLabelManage}
        title="ラベルを管理"
      >
        🏷️
      </button>

      {/* フィルター中のみ件数表示（右端） */}
      {filteredCount !== totalCount && (
        <div className={styles.progressWrap}>
          <span className={styles.progressText}>
            絞り込み中 {filteredCount}件
          </span>
        </div>
      )}
    </div>
  );
}

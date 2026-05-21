import { useState, useEffect, useRef } from 'react';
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
  rightContent?: React.ReactNode;
}

const DEADLINE_FILTERS: { key: FilterState['deadline']; label: string }[] = [
  { key: 'overdue', label: '⚠️ 期限切れ' },
  { key: 'today',   label: '📅 今日期限' },
  { key: 'week',    label: '📆 今週期限' },
];

const DEADLINE_LABEL: Record<string, string> = {
  overdue: '⚠️ 期限切れ',
  today:   '📅 今日期限',
  week:    '📆 今週期限',
};

export function SearchBar({
  filter,
  onFilterChange,
  totalCount,
  filteredCount,
  allLabels,
  onLabelManage,
  rightContent,
}: Props) {
  const colorMap = useLabelColor();
  const [filterOpen, setFilterOpen] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!filterOpen) return;
    const handler = (e: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setFilterOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [filterOpen]);

  const handleQueryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onFilterChange({ ...filter, q: e.target.value });
  };

  const handleReset = () => {
    onFilterChange({ q: '', labels: [], deadline: null });
    setFilterOpen(false);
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
  const activeFilterCount =
    (filter.deadline ? 1 : 0) + filter.labels.length;
  const isFiltered = filteredCount !== totalCount;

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

      {/* フィルタードロップダウン */}
      <div className={styles.filterWrap} ref={filterRef}>
        <button
          className={`${styles.filterBtn} ${activeFilterCount > 0 ? styles.filterBtnActive : ''} ${filterOpen ? styles.filterBtnOpen : ''}`}
          onClick={() => setFilterOpen((v) => !v)}
        >
          <span>フィルター</span>
          {activeFilterCount > 0 && (
            <span className={styles.filterBadge}>{activeFilterCount}</span>
          )}
          <span className={styles.filterChevron}>{filterOpen ? '▲' : '▼'}</span>
        </button>

        {filterOpen && (
          <div className={styles.filterDropdown}>
            {/* 期限フィルター */}
            <div className={styles.filterSection}>
              <span className={styles.filterSectionLabel}>期限</span>
              <div className={styles.filterChips}>
                {DEADLINE_FILTERS.map(({ key, label }) => (
                  <button
                    key={key}
                    className={`${styles.deadlineBtn} ${filter.deadline === key ? styles.deadlineBtnActive : ''}`}
                    onClick={() => handleDeadlineToggle(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* ラベルフィルター */}
            {sortedLabels.length > 0 && (
              <>
                <div className={styles.filterDivider} />
                <div className={styles.filterSection}>
                  <div className={styles.filterSectionRow}>
                    <span className={styles.filterSectionLabel}>ラベル</span>
                    <button className={styles.labelManageBtn} onClick={onLabelManage} title="ラベルを管理">
                      🏷️
                    </button>
                  </div>
                  <div className={styles.filterChips}>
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
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* アクティブフィルターチップ */}
      {filter.q && (
        <button
          className={styles.activeChip}
          onClick={() => onFilterChange({ ...filter, q: '' })}
        >
          🔍 {filter.q.length > 10 ? filter.q.slice(0, 10) + '…' : filter.q}
          <span className={styles.activeChipX}>✕</span>
        </button>
      )}
      {filter.deadline && (
        <button
          className={styles.activeChip}
          onClick={() => onFilterChange({ ...filter, deadline: null })}
        >
          {DEADLINE_LABEL[filter.deadline]}
          <span className={styles.activeChipX}>✕</span>
        </button>
      )}
      {filter.labels.map((label) => {
        const { color, bg } = getLabelStyle(label, colorMap[label]);
        return (
          <button
            key={label}
            className={styles.activeChip}
            style={{ background: bg, color, borderColor: color }}
            onClick={() => onFilterChange({ ...filter, labels: filter.labels.filter((l) => l !== label) })}
          >
            {label}
            <span className={styles.activeChipX}>✕</span>
          </button>
        );
      })}
      {isFiltered && (
        <span className={styles.filterCount}>{filteredCount}件</span>
      )}

      {/* 右端アクションボタン群 */}
      {rightContent && (
        <div className={styles.rightActions}>{rightContent}</div>
      )}
    </div>
  );
}

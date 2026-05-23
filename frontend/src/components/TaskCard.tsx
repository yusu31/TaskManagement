import { useState } from 'react';
import type { Task } from '../types/task';
import { getLabelStyle } from '../types/task';
import { useLabelColor } from '../context/LabelColorContext';
import { DeleteConfirmModal } from './DeleteConfirmModal';
import styles from './TaskCard.module.css';

const PRIORITY_LABELS: Record<string, string> = {
  HIGH: '高', MEDIUM: '中', LOW: '低',
};

const PRIORITY_BADGE_STYLE: Record<string, string> = {
  HIGH: styles.badgeHigh, MEDIUM: styles.badgeMedium, LOW: styles.badgeLow,
};

const PRIORITY_BAR_STYLE: Record<string, string> = {
  HIGH: styles.priorityBarHigh, MEDIUM: styles.priorityBarMedium, LOW: styles.priorityBarLow,
};

interface Props {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (id: number) => void;
  onDuplicate?: (task: Task) => void;
  isSelected?: boolean;
  isSelectionMode?: boolean;
  selectionMode?: boolean;
  onSelect?: (id: number) => void;
}

export function TaskCard({ task, onEdit, onDelete, onDuplicate, isSelected, isSelectionMode, selectionMode, onSelect }: Props) {
  const [isDragging, setIsDragging] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const colorMap = useLabelColor();

  const isOverdue =
    task.dueDate != null && new Date(task.dueDate) < new Date(new Date().toDateString());

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('taskId', String(task.id));
    if (isSelected && isSelectionMode) {
      e.dataTransfer.setData('bulkDrag', 'true');
    }
    e.dataTransfer.effectAllowed = 'move';
    e.stopPropagation();
    setTimeout(() => setIsDragging(true), 0);
  };

  const handleDragEnd = () => setIsDragging(false);

  return (
    <>
    <div
      className={`${styles.card} ${isDragging ? styles.cardDragging : ''} ${isSelected ? styles.cardSelected : ''} ${selectionMode ? styles.cardSelectable : ''}`}
      draggable
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onClick={selectionMode ? () => onSelect?.(task.id) : undefined}
    >
      {/* 選択チェックボックス（ホバー時・選択モード時に表示） */}
      <div
        className={`${styles.selectBox} ${isSelected ? styles.selectBoxActive : ''} ${isSelectionMode && !isSelected ? styles.selectBoxVisible : ''}`}
        onClick={(e) => { e.stopPropagation(); onSelect?.(task.id); }}
        title={isSelected ? '選択解除' : 'タスクを選択'}
      >
        {isSelected ? '✓' : ''}
      </div>
      {/* 優先度カラーバー (D-04) */}
      {task.priority && (
        <div className={`${styles.priorityBar} ${PRIORITY_BAR_STYLE[task.priority] ?? ''}`} />
      )}

      {/* カード上端からはみ出す付箋タブ */}
      {task.labels && task.labels.length > 0 && (
        <div className={styles.labelTabs}>
          {task.labels.map((label, i) => {
            const { color, bg } = getLabelStyle(label, colorMap[label]);
            return (
              <span
                key={label}
                className={styles.labelTab}
                style={{
                  background: bg,
                  color,
                  transform: `rotate(${[-4, 2.5, -3, 3.5, -2][i % 5]}deg)`,
                }}
                title={label}
              >
                {label}
              </span>
            );
          })}
        </div>
      )}

      {/* タイトル */}
      <p className={styles.title}>{task.title}</p>

      {/* ホバー時説明文プレビュー (D-07) */}
      {task.description && (
        <span className={styles.descTooltip}>
          {task.description.slice(0, 80)}{task.description.length > 80 ? '…' : ''}
        </span>
      )}

      {/* 優先度・期限・操作ボタンを1行に並べる */}
      <div className={styles.meta}>
        {task.priority && (
          <span className={`${styles.badge} ${PRIORITY_BADGE_STYLE[task.priority] ?? ''}`}>
            {PRIORITY_LABELS[task.priority] ?? task.priority}
          </span>
        )}
        {task.dueDate && (
          <span className={`${styles.dueDate} ${isOverdue ? styles.dueDateOverdue : ''}`}>
            {isOverdue ? '⚠️' : '📅'} {task.dueDate.replace(/-/g, '/')}
          </span>
        )}
        <span className={styles.spacer} />
        {!selectionMode && onDuplicate && (
          <button
            className={styles.duplicateButton}
            onClick={(e) => { e.stopPropagation(); onDuplicate(task); }}
            title="複製"
          >
            📋
          </button>
        )}
        {!selectionMode && (
          <button
            className={styles.editButton}
            onClick={(e) => { e.stopPropagation(); onEdit(task); }}
            title="編集"
          >
            ✏️
          </button>
        )}
        {!selectionMode && (
          <button
            className={styles.deleteButton}
            onClick={(e) => { e.stopPropagation(); setShowDeleteModal(true); }}
            title="削除"
          >
            🗑️
          </button>
        )}
      </div>
    </div>

    {showDeleteModal && (
      <DeleteConfirmModal
        taskTitle={task.title}
        onConfirm={() => { setShowDeleteModal(false); onDelete(task.id); }}
        onCancel={() => setShowDeleteModal(false)}
      />
    )}
    </>
  );
}

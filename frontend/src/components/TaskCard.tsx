import { useState, useRef, useEffect } from 'react';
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
  selectedCount?: number;
  bulkDragSourceId?: number | null;
  onBulkDragStart?: (taskId: number) => void;
  onBulkDragEnd?: () => void;
  onInlineEdit?: (taskId: number, newTitle: string) => void;
}

export function TaskCard({ task, onEdit, onDelete, onDuplicate, isSelected, isSelectionMode, selectionMode, onSelect, selectedCount, bulkDragSourceId, onBulkDragStart, onBulkDragEnd, onInlineEdit }: Props) {
  const [isDragging, setIsDragging] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editingTitle, setEditingTitle] = useState('');
  const titleInputRef = useRef<HTMLInputElement>(null);
  const colorMap = useLabelColor();

  useEffect(() => {
    if (isEditingTitle) titleInputRef.current?.select();
  }, [isEditingTitle]);

  const handleTitleDoubleClick = (e: React.MouseEvent) => {
    if (selectionMode) return;
    e.stopPropagation();
    setEditingTitle(task.title);
    setIsEditingTitle(true);
  };

  const commitTitle = () => {
    const trimmed = editingTitle.trim();
    if (trimmed && trimmed !== task.title) onInlineEdit?.(task.id, trimmed);
    setIsEditingTitle(false);
  };

  const handleTitleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') commitTitle();
    if (e.key === 'Escape') setIsEditingTitle(false);
  };

  const isOverdue =
    task.dueDate != null && new Date(task.dueDate) < new Date(new Date().toDateString());

  // ドラッグ元カード自身(task.id === bulkDragSourceId)は gathering しない
  const isGathering = !!(bulkDragSourceId != null && isSelected && bulkDragSourceId !== task.id);

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('taskId', String(task.id));
    const isBulk = isSelected && isSelectionMode;
    if (isBulk) {
      e.dataTransfer.setData('bulkDrag', 'true');
      const count = selectedCount ?? 1;
      if (count > 1) {
        onBulkDragStart?.(task.id);
        // スタック型ゴーストイメージを生成
        const stackCount = Math.min(count, 3);
        const wrapper = document.createElement('div');
        wrapper.style.cssText = 'position:absolute;top:-9999px;left:-9999px;pointer-events:none;width:240px;height:80px;';
        // 背面カード（後ろから順に）
        for (let i = stackCount - 1; i >= 1; i--) {
          const back = document.createElement('div');
          const rot = i === 1 ? -3 : 2.5;
          back.style.cssText = `position:absolute;width:220px;height:52px;background:#f5f3ff;border:1.5px solid #ddd6fe;border-radius:9px;top:${10 + i * 5}px;left:${i * 2}px;transform:rotate(${rot}deg);box-shadow:0 2px 0 #ddd6fe;`;
          wrapper.appendChild(back);
        }
        // 前面カード（タイトル表示）
        const front = document.createElement('div');
        front.style.cssText = 'position:absolute;width:220px;height:52px;background:#faf9ff;border:1.5px solid #ede9fe;border-radius:9px;top:10px;left:0;box-shadow:0 4px 14px rgba(124,58,237,0.28);display:flex;align-items:center;padding:0 13px;box-sizing:border-box;';
        const titleEl = document.createElement('span');
        titleEl.textContent = task.title.length > 22 ? task.title.slice(0, 22) + '…' : task.title;
        titleEl.style.cssText = 'font-size:13px;font-weight:600;color:#3d3557;overflow:hidden;white-space:nowrap;';
        front.appendChild(titleEl);
        wrapper.appendChild(front);
        // 件数バッジ
        const badge = document.createElement('div');
        badge.textContent = `${count}件`;
        badge.style.cssText = 'position:absolute;top:0;right:0;z-index:10;background:#7c3aed;color:#fff;border-radius:99px;padding:3px 10px;font-size:11px;font-weight:700;box-shadow:0 2px 6px rgba(124,58,237,0.45);white-space:nowrap;';
        wrapper.appendChild(badge);
        document.body.appendChild(wrapper);
        e.dataTransfer.setDragImage(wrapper, 110, 36);
        setTimeout(() => wrapper.remove(), 0);
      }
    }
    e.dataTransfer.effectAllowed = 'move';
    e.stopPropagation();
    setTimeout(() => setIsDragging(true), 0);
  };

  const handleDragEnd = () => {
    setIsDragging(false);
    onBulkDragEnd?.();
  };

  return (
    <>
    <div
      className={`${styles.card} ${isDragging ? styles.cardDragging : ''} ${isSelected ? styles.cardSelected : ''} ${selectionMode ? styles.cardSelectable : ''} ${isGathering ? styles.cardGathering : ''}`}
      draggable
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onClick={isSelectionMode ? () => onSelect?.(task.id) : undefined}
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
      {isEditingTitle ? (
        <input
          ref={titleInputRef}
          className={styles.titleInput}
          value={editingTitle}
          onChange={(e) => setEditingTitle(e.target.value)}
          onBlur={commitTitle}
          onKeyDown={handleTitleKeyDown}
          onClick={(e) => e.stopPropagation()}
        />
      ) : (
        <p className={styles.title} onDoubleClick={handleTitleDoubleClick}>
          {task.title}
        </p>
      )}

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

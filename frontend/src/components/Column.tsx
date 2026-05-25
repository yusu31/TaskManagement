import { useState, useRef, useEffect } from 'react';
import type { Task, Column } from '../types/task';
import { TaskCard } from './TaskCard';
import { DeleteConfirmModal } from './DeleteConfirmModal';
import styles from './Column.module.css';

type SortKey = 'pri' | 'due' | null;

const PRIORITY_ORDER: Record<string, number> = { HIGH: 0, MEDIUM: 1, LOW: 2 };

interface Props {
  column: Column;
  colIndex: number;
  tasks: Task[];
  onEdit: (task: Task) => void;
  onDelete: (id: number) => void;
  onDuplicate: (task: Task) => void;
  onAddTask: (columnId: number) => void;
  onDrop: (taskId: number, newColumnId: number, toIndex: number) => void;
  onDeleteColumn: (columnId: number) => void;
  onRename: (columnId: number, name: string) => void;
  onClear: (columnId: number) => void;
  onInlineEditTask: (taskId: number, newTitle: string) => void;
  onColDragStart: (e: React.DragEvent, columnId: number, height: number) => void;
  onColDragEnd: () => void;
  isDraggingThis: boolean;
  isAnyColDragging: boolean;
  onColorChange: (columnId: number, color: string) => void;
  selectedIds: number[];
  onSelectTask: (id: number) => void;
  onBulkDrop: (newColumnId: number) => void;
  selectionMode: boolean;
  onToggleSelectionMode: () => void;
  bulkDragSourceId: number | null;
  onBulkDragStart: (taskId: number) => void;
  onBulkDragEnd: () => void;
}

export function Column({ column, colIndex, tasks, onEdit, onDelete, onDuplicate, onAddTask, onDrop, onDeleteColumn, onRename, onClear, onInlineEditTask, onColDragStart, onColDragEnd, isDraggingThis, isAnyColDragging, onColorChange, selectedIds, onSelectTask, onBulkDrop, selectionMode, onToggleSelectionMode, bulkDragSourceId, onBulkDragStart, onBulkDragEnd }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const lastDropIndexRef = useRef<number | null>(null);
  const [showDeleteColumnModal, setShowDeleteColumnModal] = useState(false);
  const [showClearModal, setShowClearModal] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [editingName, setEditingName] = useState('');
  const nameInputRef = useRef<HTMLInputElement>(null);
  const columnRef = useRef<HTMLDivElement>(null);
  const colorInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditingName) nameInputRef.current?.select();
  }, [isEditingName]);

  const handleNameDoubleClick = () => {
    setEditingName(column.name);
    setIsEditingName(true);
  };

  const commitName = () => {
    const trimmed = editingName.trim();
    if (trimmed && trimmed !== column.name) onRename(column.id, trimmed);
    setIsEditingName(false);
  };

  const handleNameKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') commitName();
    if (e.key === 'Escape') setIsEditingName(false);
  };

  const sortedTasks = [...tasks].sort((a, b) => {
    if (sortKey === 'pri') {
      const diff = (PRIORITY_ORDER[a.priority] ?? 99) - (PRIORITY_ORDER[b.priority] ?? 99);
      if (diff !== 0) return diff;
      if (!a.dueDate && !b.dueDate) return 0;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    }
    if (sortKey === 'due') {
      if (!a.dueDate && !b.dueDate) {
        return (PRIORITY_ORDER[a.priority] ?? 99) - (PRIORITY_ORDER[b.priority] ?? 99);
      }
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      const diff = a.dueDate.localeCompare(b.dueDate);
      if (diff !== 0) return diff;
      return (PRIORITY_ORDER[a.priority] ?? 99) - (PRIORITY_ORDER[b.priority] ?? 99);
    }
    return 0;
  });

  const handleColumnDragOver = (e: React.DragEvent) => { e.preventDefault(); };

  const handleColumnDragLeave = (e: React.DragEvent) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setDropIndex(null);
      lastDropIndexRef.current = null;
    }
  };

  const handleColumnDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const taskId = Number(e.dataTransfer.getData('taskId'));
    const isBulk = e.dataTransfer.getData('bulkDrag') === 'true';
    const di = lastDropIndexRef.current ?? sortedTasks.length;
    setDropIndex(null);
    lastDropIndexRef.current = null;
    if (!taskId) return;
    if (isBulk) {
      onBulkDrop(column.id);
    } else {
      onDrop(taskId, column.id, di);
    }
  };

  const handleZoneDragOver = (e: React.DragEvent, index: number) => {
    if (isAnyColDragging) return;
    e.preventDefault();
    e.stopPropagation();
    setDropIndex(index);
    lastDropIndexRef.current = index;
  };

  const deleteMessage = tasks.length > 0
    ? `「${column.name}」を削除します。このリストのタスク ${tasks.length} 件も一緒に削除されます。よろしいですか？`
    : undefined;

  const taskIds = tasks.map((t) => t.id);
  const hasSelectedInColumn = selectedIds.some((id) => taskIds.includes(id));
  const isSelectActive = selectionMode || hasSelectedInColumn;

  return (
    <>
    <div
      ref={columnRef}
      className={`${styles.column} ${dropIndex !== null && !isAnyColDragging ? styles.columnDragOver : ''} ${isDraggingThis ? styles.columnDragging : ''}`}
      onDragOver={handleColumnDragOver}
      onDragLeave={handleColumnDragLeave}
      onDrop={handleColumnDrop}
    >
      {/* アクセントカラーバー（クリックでカラーピッカー） */}
      <div
        className={styles.colorBar}
        style={{ background: column.accentColor ?? `var(--col-accent-${colIndex % 6})` }}
        title="クリックして色を変更"
        onClick={() => colorInputRef.current?.click()}
      >
        <input
          ref={colorInputRef}
          type="color"
          className={styles.colorInput}
          value={column.accentColor ?? '#e49aab'}
          onChange={(e) => onColorChange(column.id, e.target.value)}
        />
      </div>

      {/* 1行目：⠿ カラム名 件数 … ✕ */}
      <div className={styles.header}>
        <div
          className={styles.dragHandle}
          draggable
          onDragStart={(e) => {
            const el = columnRef.current;
            if (el) {
              const rect = el.getBoundingClientRect();
              const clone = el.cloneNode(true) as HTMLElement;
              clone.style.cssText = `
                position: absolute; top: -9999px; left: -9999px;
                width: ${rect.width}px; opacity: 0.65; pointer-events: none;
              `;
              document.body.appendChild(clone);
              e.dataTransfer.setDragImage(clone, e.clientX - rect.left, e.clientY - rect.top);
              setTimeout(() => clone.remove(), 0);
              onColDragStart(e, column.id, el.offsetHeight);
            } else {
              onColDragStart(e, column.id, 200);
            }
          }}
          onDragEnd={onColDragEnd}
          title="ドラッグして移動"
        >
          ⠿
        </div>
        {isEditingName ? (
          <input
            ref={nameInputRef}
            className={styles.titleInput}
            value={editingName}
            onChange={(e) => setEditingName(e.target.value)}
            onBlur={commitName}
            onKeyDown={handleNameKeyDown}
          />
        ) : (
          <h2
            className={styles.title}
            onDoubleClick={handleNameDoubleClick}
            title="ダブルクリックで名前を編集"
          >
            {column.name}
          </h2>
        )}
        <span className={styles.count}>{tasks.length}</span>
        <button
          className={styles.deleteColumnBtn}
          onClick={() => setShowDeleteColumnModal(true)}
          title={`${column.name}を削除`}
        >
          ✕
        </button>
      </div>

      {/* 2行目：○選択 ＋追加 … ソート▼ 🗑️ */}
      <div className={styles.actionRow}>
        <div className={styles.actionLeft}>
          <button
            className={`${styles.selectModeBtn} ${isSelectActive ? styles.selectModeBtnActive : ''}`}
            onClick={onToggleSelectionMode}
            title={selectionMode ? '選択モードを終了' : '選択モードに切り替え'}
          >
            {isSelectActive ? '☑' : '○'}
          </button>
          <button
            className={styles.addTaskBtn}
            onClick={() => onAddTask(column.id)}
            title={`${column.name}にタスクを追加`}
          >
            ＋
          </button>
        </div>
        <div className={styles.actionRight}>
          <select
            className={styles.sortSelect}
            value={sortKey ?? ''}
            onChange={(e) => setSortKey((e.target.value as SortKey) || null)}
          >
            <option value="">作成順</option>
            <option value="due">期限順</option>
            <option value="pri">優先度順</option>
          </select>
          {tasks.length > 0 && (
            <button
              className={styles.clearColumnBtn}
              onClick={() => setShowClearModal(true)}
              title={`${column.name}のタスクをすべて削除`}
            >
              🗑️
            </button>
          )}
        </div>
      </div>

      <div className={styles.cards}>
        {sortedTasks.length === 0 ? (
          <p className={styles.empty}>タスクがありません</p>
        ) : (
          <>
            <div
              className={`${styles.dropZone} ${dropIndex === 0 ? styles.dropZoneActive : ''}`}
              onDragOver={(e) => handleZoneDragOver(e, 0)}
            />
            {sortedTasks.map((task, i) => (
              <>
                <TaskCard key={task.id} task={task} onEdit={onEdit} onDelete={onDelete} onDuplicate={onDuplicate} isSelected={selectedIds.includes(task.id)} isSelectionMode={selectionMode || selectedIds.length > 0} selectionMode={selectionMode} onSelect={onSelectTask} selectedCount={selectedIds.length} bulkDragSourceId={bulkDragSourceId} onBulkDragStart={onBulkDragStart} onBulkDragEnd={onBulkDragEnd} onInlineEdit={onInlineEditTask} />
                <div
                  key={`zone-${task.id}`}
                  className={`${styles.dropZone} ${dropIndex === i + 1 ? styles.dropZoneActive : ''}`}
                  onDragOver={(e) => handleZoneDragOver(e, i + 1)}
                />
              </>
            ))}
          </>
        )}
      </div>
    </div>

    {showDeleteColumnModal && (
      <DeleteConfirmModal
        taskTitle={column.name}
        message={deleteMessage}
        onConfirm={() => { setShowDeleteColumnModal(false); onDeleteColumn(column.id); }}
        onCancel={() => setShowDeleteColumnModal(false)}
      />
    )}
    {showClearModal && (
      <DeleteConfirmModal
        taskTitle={column.name}
        message={`「${column.name}」のタスク ${tasks.length} 件をすべて削除します。よろしいですか？`}
        onConfirm={() => { setShowClearModal(false); onClear(column.id); }}
        onCancel={() => setShowClearModal(false)}
      />
    )}
    </>
  );
}

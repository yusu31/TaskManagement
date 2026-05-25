import React, { useState, useCallback } from 'react';
import type { Task, Column } from '../types/task';
import { Column as ColumnComponent } from './Column';
import styles from './Board.module.css';

interface Props {
  columns: Column[];
  tasks: Task[];
  loading: boolean;
  error: string | null;
  onEdit: (task: Task) => void;
  onDelete: (id: number) => void;
  onDuplicate: (task: Task) => void;
  onAddTask: (columnId: number) => void;
  onDrop: (taskId: number, newColumnId: number, toIndex: number) => void;
  onDeleteColumn: (columnId: number) => void;
  onColumnReorder: (columnId: number, toIndex: number) => void;
  onColumnColorChange: (columnId: number, color: string) => void;
  onRenameColumn: (columnId: number, name: string) => void;
  onClearColumn: (columnId: number) => void;
  onInlineEditTask: (taskId: number, newTitle: string) => void;
  selectedIds: number[];
  onSelectTask: (id: number) => void;
  onBulkDrop: (newColumnId: number) => void;
  selectionMode: boolean;
  onToggleSelectionMode: () => void;
  bulkDragSourceId: number | null;
  onBulkDragStart: (taskId: number) => void;
  onBulkDragEnd: () => void;
}

export function Board({ columns, tasks, loading, error, onEdit, onDelete, onDuplicate, onAddTask, onDrop, onDeleteColumn, onColumnReorder, onColumnColorChange, onRenameColumn, onClearColumn, onInlineEditTask, selectedIds, onSelectTask, onBulkDrop, selectionMode, onToggleSelectionMode, bulkDragSourceId, onBulkDragStart, onBulkDragEnd }: Props) {
  const [draggingColId, setDraggingColId]       = useState<number | null>(null);
  const [colDropIndex, setColDropIndex]         = useState<number | null>(null);
  const [draggingColHeight, setDraggingColHeight] = useState<number>(200);

  const tasksByColumn: Record<number, Task[]> = {};
  columns.forEach((col) => {
    tasksByColumn[col.id] = tasks.filter((t) => t.columnId === col.id);
  });

  const handleColDragStart = useCallback((e: React.DragEvent, columnId: number, height: number) => {
    e.dataTransfer.setData('colId', String(columnId));
    e.dataTransfer.effectAllowed = 'move';
    setTimeout(() => { setDraggingColId(columnId); setDraggingColHeight(height); }, 0);
  }, []);

  const handleColDragEnd = useCallback(() => {
    setDraggingColId(null);
    setColDropIndex(null);
  }, []);

  const handleZoneDragOver = (e: React.DragEvent, index: number) => {
    if (!e.dataTransfer.types.includes('colid')) return;
    e.preventDefault();
    e.stopPropagation();
    setColDropIndex(index);
  };

  const handleZoneDragLeave = () => {
    setColDropIndex(null);
  };

  const handleZoneDrop = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    const colId = Number(e.dataTransfer.getData('colId'));
    setColDropIndex(null);
    setDraggingColId(null);
    if (colId) onColumnReorder(colId, index);
  };

  if (loading) return <p className={styles.loading}>読み込み中...</p>;
  if (error)   return <p className={styles.error}>{error}</p>;

  return (
    <div className={styles.board}>
      <div
        className={`${styles.colDropZone} ${colDropIndex === 0 ? styles.colDropZoneActive : ''}`}
        onDragOver={(e) => handleZoneDragOver(e, 0)}
        onDragLeave={handleZoneDragLeave}
        onDrop={(e) => handleZoneDrop(e, 0)}
      >
        <div
          className={styles.colDropZoneInner}
          style={colDropIndex === 0 ? { height: draggingColHeight } : undefined}
        />
      </div>

      {columns.map((col, i) => (
        <React.Fragment key={col.id}>
          <ColumnComponent
            column={col}
            colIndex={i}
            tasks={tasksByColumn[col.id] ?? []}
            onEdit={onEdit}
            onDelete={onDelete}
            onDuplicate={onDuplicate}
            onAddTask={onAddTask}
            onDrop={onDrop}
            onDeleteColumn={onDeleteColumn}
            onColDragStart={handleColDragStart}
            onColDragEnd={handleColDragEnd}
            isDraggingThis={draggingColId === col.id}
            isAnyColDragging={draggingColId !== null}
            onColorChange={onColumnColorChange}
            onRename={onRenameColumn}
            onClear={onClearColumn}
            onInlineEditTask={onInlineEditTask}
            selectedIds={selectedIds}
            onSelectTask={onSelectTask}
            onBulkDrop={onBulkDrop}
            selectionMode={selectionMode}
            onToggleSelectionMode={onToggleSelectionMode}
            bulkDragSourceId={bulkDragSourceId}
            onBulkDragStart={onBulkDragStart}
            onBulkDragEnd={onBulkDragEnd}
          />
          <div
            className={`${styles.colDropZone} ${colDropIndex === i + 1 ? styles.colDropZoneActive : ''}`}
            onDragOver={(e) => handleZoneDragOver(e, i + 1)}
            onDragLeave={handleZoneDragLeave}
            onDrop={(e) => handleZoneDrop(e, i + 1)}
          >
            <div
              className={styles.colDropZoneInner}
              style={colDropIndex === i + 1 ? { height: draggingColHeight } : undefined}
            />
          </div>
        </React.Fragment>
      ))}
    </div>
  );
}

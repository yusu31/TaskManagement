import { useState, useCallback } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { Task } from '../types/task';
import { deleteTask, updateTask } from '../api/taskApi';

export function useBulkSelection({
  allTasks,
  setAllTasks,
  refresh,
  fireCelebration,
}: {
  allTasks: Task[];
  setAllTasks: Dispatch<SetStateAction<Task[]>>;
  refresh: () => void;
  fireCelebration: (columnId: number, count?: number) => void;
}) {
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [selectionMode, setSelectionMode] = useState(false);
  const [bulkDragSourceId, setBulkDragSourceId] = useState<number | null>(null);
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);

  const handleSelectTask = useCallback((id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }, []);

  const handleToggleSelectionMode = useCallback(() => {
    setSelectionMode((v) => {
      if (v) setSelectedIds([]);
      return !v;
    });
  }, []);

  const handleBulkDragStart = useCallback((taskId: number) => setBulkDragSourceId(taskId), []);
  const handleBulkDragEnd   = useCallback(() => setBulkDragSourceId(null), []);

  const handleBulkDelete = useCallback(async () => {
    const ids = [...selectedIds];
    setSelectedIds([]);
    setSelectionMode(false);
    setAllTasks((prev) => prev.filter((t) => !ids.includes(t.id)));
    try {
      await Promise.all(ids.map((id) => deleteTask(id)));
    } catch {
      refresh();
      alert('一括削除に失敗しました。');
    }
  }, [selectedIds, setAllTasks, refresh]);

  const handleBulkMove = useCallback(async (columnId: number) => {
    const ids = [...selectedIds];
    setSelectedIds([]);
    setSelectionMode(false);
    setBulkDragSourceId(null);
    setAllTasks((prev) => prev.map((t) => ids.includes(t.id) ? { ...t, columnId } : t));
    try {
      const tasksToMove = allTasks.filter((t) => ids.includes(t.id));
      await Promise.all(tasksToMove.map((t) => updateTask(t.id, {
        title: t.title,
        description: t.description ?? undefined,
        priority: t.priority,
        columnId,
        dueDate: t.dueDate ?? undefined,
        labels: t.labels,
      })));
      fireCelebration(columnId, ids.length);
    } catch {
      refresh();
      alert('一括移動に失敗しました。');
    }
  }, [selectedIds, allTasks, setAllTasks, refresh, fireCelebration]);

  return {
    selectedIds, setSelectedIds,
    selectionMode, setSelectionMode,
    bulkDragSourceId,
    showBulkDeleteConfirm, setShowBulkDeleteConfirm,
    handleSelectTask,
    handleToggleSelectionMode,
    handleBulkDragStart,
    handleBulkDragEnd,
    handleBulkDelete,
    handleBulkMove,
  };
}

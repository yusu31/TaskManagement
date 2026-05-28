import { useState, useCallback } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { Task, FilterState } from '../types/task';
import { updateTask, deleteTask, createTask } from '../api/taskApi';

export function useTaskActions({
  allTasks,
  setAllTasks,
  refresh,
  setFilter,
}: {
  allTasks: Task[];
  setAllTasks: Dispatch<SetStateAction<Task[]>>;
  refresh: () => void;
  setFilter: Dispatch<SetStateAction<FilterState>>;
}) {
  const [addingColumnId, setAddingColumnId] = useState<number | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const handleAddTask = (columnId: number) => {
    setAddingColumnId(columnId);
    setIsCreateModalOpen(true);
  };

  const handleEdit = (task: Task) => setEditingTask(task);
  const handleEditClose = () => setEditingTask(null);
  const handleUpdated = () => refresh();

  const handleCreated = useCallback(() => {
    setFilter((prev) => ({ ...prev, deadline: null }));
    refresh();
  }, [refresh, setFilter]);

  const handleDelete = useCallback(async (id: number) => {
    setAllTasks((prev) => prev.filter((t) => t.id !== id));
    try {
      await deleteTask(id);
    } catch {
      refresh();
      alert('削除に失敗しました。もう一度お試しください。');
    }
  }, [refresh, setAllTasks]);

  const handleDuplicate = useCallback(async (task: Task) => {
    try {
      await createTask({
        title: `${task.title} (コピー)`,
        description: task.description ?? undefined,
        priority: task.priority,
        columnId: task.columnId,
        dueDate: task.dueDate ?? undefined,
        labels: task.labels,
      });
      refresh();
    } catch {
      alert('複製に失敗しました。');
    }
  }, [refresh]);

  const handleInlineEditTask = useCallback(async (taskId: number, newTitle: string) => {
    const task = allTasks.find((t) => t.id === taskId);
    if (!task) return;
    setAllTasks((prev) => prev.map((t) => t.id === taskId ? { ...t, title: newTitle } : t));
    try {
      await updateTask(taskId, {
        title: newTitle,
        description: task.description ?? undefined,
        priority: task.priority,
        columnId: task.columnId,
        dueDate: task.dueDate ?? undefined,
        labels: task.labels,
      });
    } catch {
      refresh();
    }
  }, [allTasks, setAllTasks, refresh]);

  return {
    addingColumnId,
    isCreateModalOpen, setIsCreateModalOpen,
    editingTask,
    handleAddTask,
    handleEdit,
    handleEditClose,
    handleCreated,
    handleUpdated,
    handleDelete,
    handleDuplicate,
    handleInlineEditTask,
  };
}

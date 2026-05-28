import { useState, useCallback, useRef } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { Column, Task } from '../types/task';
import { createColumn, archiveColumn, reorderColumns, updateColumnColor, renameColumn, clearColumnTasks } from '../api/columnApi';

export function useColumnActions({
  columns,
  setColumns,
  allTasks,
  setAllTasks,
  refresh,
  setArchivedCount,
  setSettingsOpen,
}: {
  columns: Column[];
  setColumns: Dispatch<SetStateAction<Column[]>>;
  allTasks: Task[];
  setAllTasks: Dispatch<SetStateAction<Task[]>>;
  refresh: () => void;
  setArchivedCount: Dispatch<SetStateAction<number>>;
  setSettingsOpen: Dispatch<SetStateAction<boolean>>;
}) {
  const [isAddingColumn, setIsAddingColumn] = useState(false);
  const [newColumnName, setNewColumnName]   = useState('');
  const columnInputRef = useRef<HTMLInputElement>(null);

  const handleOpenAddColumn = () => {
    setIsAddingColumn(true);
    setNewColumnName('');
    setTimeout(() => columnInputRef.current?.focus(), 50);
  };

  const handleCancelAddColumn = () => {
    setIsAddingColumn(false);
    setNewColumnName('');
  };

  const handleConfirmAddColumn = async () => {
    if (!newColumnName.trim()) return;
    try {
      await createColumn(newColumnName.trim());
      refresh();
    } catch {
      alert('リストの追加に失敗しました。');
    }
    handleCancelAddColumn();
  };

  const handleColumnInputKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleConfirmAddColumn();
    if (e.key === 'Escape') handleCancelAddColumn();
  };

  const handleExportJson = useCallback(() => {
    const data = {
      exportedAt: new Date().toISOString(),
      columns: columns.map((col) => ({
        ...col,
        tasks: allTasks.filter((t) => t.columnId === col.id),
      })),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `taskboard-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setSettingsOpen(false);
  }, [allTasks, columns, setSettingsOpen]);

  const handleColumnReorder = useCallback(async (columnId: number, toIndex: number) => {
    const fromIndex = columns.findIndex((c) => c.id === columnId);
    if (fromIndex === -1) return;

    setColumns((prev) => {
      const without = prev.filter((c) => c.id !== columnId);
      const col = prev[fromIndex];
      let insertIndex = toIndex;
      if (fromIndex < toIndex) insertIndex = toIndex - 1;
      insertIndex = Math.max(0, Math.min(insertIndex, without.length));
      return [
        ...without.slice(0, insertIndex),
        col,
        ...without.slice(insertIndex),
      ];
    });

    try {
      const updated = columns.filter((c) => c.id !== columnId);
      const col = columns[fromIndex];
      let insertIndex = toIndex;
      if (fromIndex < toIndex) insertIndex = toIndex - 1;
      insertIndex = Math.max(0, Math.min(insertIndex, updated.length));
      const reordered = [
        ...updated.slice(0, insertIndex),
        col,
        ...updated.slice(insertIndex),
      ];
      await reorderColumns(reordered.map((c, i) => ({ id: c.id, position: i + 1 })));
    } catch {
      refresh();
      alert('リストの並び替えに失敗しました。');
    }
  }, [columns, setColumns, refresh]);

  const handleDeleteColumn = useCallback(async (columnId: number) => {
    setColumns((prev) => prev.filter((c) => c.id !== columnId));
    try {
      await archiveColumn(columnId);
      setArchivedCount((n) => n + 1);
    } catch {
      refresh();
      alert('アーカイブに失敗しました。');
    }
  }, [refresh, setColumns, setArchivedCount]);

  const handleColumnColorChange = useCallback(async (columnId: number, color: string) => {
    setColumns((prev) => prev.map((c) => c.id === columnId ? { ...c, accentColor: color } : c));
    try {
      await updateColumnColor(columnId, color);
    } catch {
      refresh();
    }
  }, [refresh, setColumns]);

  const handleRenameColumn = useCallback(async (columnId: number, name: string) => {
    setColumns((prev) => prev.map((c) => c.id === columnId ? { ...c, name } : c));
    try {
      await renameColumn(columnId, name);
    } catch {
      refresh();
    }
  }, [refresh, setColumns]);

  const handleClearColumn = useCallback(async (columnId: number) => {
    setAllTasks((prev) => prev.filter((t) => t.columnId !== columnId));
    try {
      await clearColumnTasks(columnId);
    } catch {
      refresh();
    }
  }, [refresh, setAllTasks]);

  return {
    isAddingColumn,
    newColumnName, setNewColumnName,
    columnInputRef,
    handleOpenAddColumn,
    handleCancelAddColumn,
    handleConfirmAddColumn,
    handleColumnInputKeyDown,
    handleExportJson,
    handleColumnReorder,
    handleDeleteColumn,
    handleColumnColorChange,
    handleRenameColumn,
    handleClearColumn,
  };
}

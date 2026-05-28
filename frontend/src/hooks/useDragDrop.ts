import { useCallback } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { Task } from '../types/task';
import { updateTask, reorderTasks } from '../api/taskApi';

export function useDragDrop({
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
  const handleDrop = useCallback(
    async (taskId: number, newColumnId: number, toIndex: number) => {
      const task = allTasks.find((t) => t.id === taskId);
      if (!task) return;

      const isSameColumn = task.columnId === newColumnId;
      const without = allTasks.filter((t) => t.id !== taskId);
      const targetCol = without.filter((t) => t.columnId === newColumnId);
      const sourceCol = without.filter((t) => t.columnId === task.columnId);
      const others    = without.filter((t) => t.columnId !== newColumnId && t.columnId !== task.columnId);

      let insertIndex = toIndex;
      if (isSameColumn) {
        const origIdx = allTasks
          .filter((t) => t.columnId === newColumnId)
          .findIndex((t) => t.id === taskId);
        if (origIdx < toIndex) insertIndex = toIndex - 1;
      }
      insertIndex = Math.max(0, Math.min(insertIndex, targetCol.length));

      const newTargetCol = [
        ...targetCol.slice(0, insertIndex),
        { ...task, columnId: newColumnId },
        ...targetCol.slice(insertIndex),
      ];

      // 同一カラム: sourceCol === targetCol なので重複しないよう newTargetCol のみ使う
      if (isSameColumn) {
        setAllTasks([...others, ...newTargetCol]);
      } else {
        setAllTasks([...others, ...sourceCol, ...newTargetCol]);
      }

      if (!isSameColumn) {
        try {
          await updateTask(taskId, {
            title: task.title,
            description: task.description ?? undefined,
            priority: task.priority,
            columnId: newColumnId,
            dueDate: task.dueDate ?? undefined,
            labels: task.labels,
          });
          fireCelebration(newColumnId);
        } catch {
          refresh();
          alert('移動に失敗しました。もう一度お試しください。');
          return;
        }
      }

      const reorderItems = [
        ...newTargetCol.map((t, i) => ({ id: t.id, position: i + 1 })),
        ...(!isSameColumn ? sourceCol.map((t, i) => ({ id: t.id, position: i + 1 })) : []),
      ];
      reorderTasks(reorderItems).catch(() => {});
    },
    [allTasks, setAllTasks, refresh, fireCelebration]
  );

  return { handleDrop };
}

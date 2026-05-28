import { useState, useEffect, useCallback, useMemo } from 'react';
import type { Task, Column, FilterState } from '../types/task';
import { LABEL_COLORS } from '../types/task';
import { fetchTasks } from '../api/taskApi';
import { fetchColumns, fetchArchivedColumns } from '../api/columnApi';

export function useTaskData() {
  const [allTasks, setAllTasks] = useState<Task[]>([]);
  const [columns, setColumns]   = useState<Column[]>([]);
  const [error, setError]       = useState<string | null>(null);

  const [filter, setFilter] = useState<FilterState>({ q: '', labels: [], deadline: null });

  const [archivedCount, setArchivedCount] = useState(0);

  const [storedColorMap, setStoredColorMap] = useState<Record<string, number>>(() => {
    try { return JSON.parse(localStorage.getItem('taskboard_label_colors') ?? '{}'); }
    catch { return {}; }
  });

  const [customLabels, setCustomLabels] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('taskboard_custom_labels');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });

  const [refreshKey, setRefreshKey] = useState(0);
  const [hasLoaded, setHasLoaded]   = useState(false);
  const loading = !hasLoaded;
  const refresh = useCallback(() => setRefreshKey((k) => k + 1), []);

  // ===== データ読み込み =====
  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchTasks(), fetchColumns(), fetchArchivedColumns()])
      .then(([tasks, cols, archived]) => {
        if (!cancelled) {
          setAllTasks(tasks.sort((a, b) => {
            if (a.columnId !== b.columnId) return 0;
            const pa = a.position ?? 9999;
            const pb = b.position ?? 9999;
            if (pa !== pb) return pa - pb;
            return b.id - a.id;
          }));
          setColumns(cols);
          setArchivedCount(archived.length);
          setError(null);
          setHasLoaded(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError('タスクの取得に失敗しました。バックエンドが起動しているか確認してください。');
        }
      });
    return () => { cancelled = true; };
  }, [refreshKey]);

  // ===== フロントエンドフィルター =====
  const filteredTasks = useMemo(() => {
    const today = new Date().toDateString();
    const todayDate = new Date(today);
    const weekLater = new Date(todayDate);
    weekLater.setDate(weekLater.getDate() + 7);

    return allTasks.filter((t) => {
      if (filter.q && !t.title.toLowerCase().includes(filter.q.toLowerCase())) return false;
      if (filter.labels.length > 0 && !filter.labels.some((l) => t.labels.includes(l))) return false;
      if (filter.deadline) {
        if (!t.dueDate) return false;
        const due = new Date(t.dueDate);
        if (filter.deadline === 'overdue') return due < todayDate;
        if (filter.deadline === 'today')   return t.dueDate === new Date().toISOString().slice(0, 10);
        if (filter.deadline === 'week')    return due >= todayDate && due <= weekLater;
      }
      return true;
    });
  }, [allTasks, filter]);

  const saveCustomLabels = (labels: string[]) => {
    setCustomLabels(labels);
    localStorage.setItem('taskboard_custom_labels', JSON.stringify(labels));
  };

  const allLabels = useMemo(() => {
    const set = new Set<string>();
    allTasks.forEach((t) => t.labels.forEach((l) => set.add(l)));
    customLabels.forEach((l) => set.add(l));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'ja'));
  }, [allTasks, customLabels]);

  const labelColorMap = useMemo(() => {
    const usedIndices = new Set(Object.values(storedColorMap));
    const result = { ...storedColorMap };
    let nextIdx = 0;
    for (const label of allLabels) {
      if (result[label] === undefined) {
        let searched = 0;
        while (usedIndices.has(nextIdx % LABEL_COLORS.length) && searched < LABEL_COLORS.length) {
          nextIdx++;
          searched++;
        }
        const assignedIdx = nextIdx % LABEL_COLORS.length;
        result[label] = assignedIdx;
        usedIndices.add(assignedIdx);
        nextIdx++;
      }
    }
    return result;
  }, [allLabels, storedColorMap]);

  useEffect(() => {
    localStorage.setItem('taskboard_label_colors', JSON.stringify(labelColorMap));
  }, [labelColorMap]);

  return {
    allTasks, setAllTasks,
    columns, setColumns,
    error,
    filter, setFilter,
    loading,
    refresh,
    filteredTasks,
    allLabels,
    labelColorMap,
    customLabels,
    saveCustomLabels,
    storedColorMap, setStoredColorMap,
    archivedCount, setArchivedCount,
  };
}

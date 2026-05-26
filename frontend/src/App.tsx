import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import type { Task, Column, FilterState } from './types/task';
import { LABEL_COLORS } from './types/task';
import { fetchTasks, updateTask, deleteTask, createTask, reorderTasks } from './api/taskApi';
import { fetchColumns, createColumn, archiveColumn, reorderColumns, fetchArchivedColumns, updateColumnColor, renameColumn, clearColumnTasks } from './api/columnApi';
import { LabelColorContext } from './context/LabelColorContext';
import { SearchBar } from './components/SearchBar';
import { Board } from './components/Board';
import { TaskCreateModal } from './components/TaskCreateModal';
import { TaskEditModal } from './components/TaskEditModal';
import { LabelManageModal } from './components/LabelManageModal';
import { ArchivedColumnsModal } from './components/ArchivedColumnsModal';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { StatsPanel } from './components/StatsPanel';
import { FocusScore } from './components/FocusScore';
import { CelebrationBanner } from './components/CelebrationBanner';
import { NightOverlay } from './components/NightOverlay';
import { getCompletionCount, incrementCompletionCount, resetCompletionCount, getCelebrationLevel, triggerCelebration } from './utils/celebration';
import type { CelebrationLevel } from './utils/celebration';
import styles from './App.module.css';

type ThemeKey =
  | 'rose' | 'blossom' | 'honey' | 'sunset' | 'sky'
  | 'fog' | 'periwinkle' | 'wisteria' | 'sage' | 'seafoam';

const THEMES: { key: ThemeKey; color: string; label: string }[] = [
  { key: 'rose',       color: '#e49aab', label: 'ローズ' },
  { key: 'blossom',    color: '#d898b0', label: 'ブロッサム' },
  { key: 'honey',      color: '#f5b994', label: 'ハニー' },
  { key: 'sunset',     color: '#ee9c6a', label: 'サンセット' },
  { key: 'sky',        color: '#7bbce0', label: 'スカイ' },
  { key: 'fog',        color: '#8aa8b8', label: 'フォグ' },
  { key: 'periwinkle', color: '#7a92f8', label: 'ペリウィンクル' },
  { key: 'wisteria',   color: '#a0a8f0', label: 'ウィステリア' },
  { key: 'sage',       color: '#5aaa96', label: 'セージ' },
  { key: 'seafoam',    color: '#88c8b8', label: 'シーフォーム' },
];

function App() {
  const [allTasks, setAllTasks] = useState<Task[]>([]);
  const [columns, setColumns]   = useState<Column[]>([]);
  const [error, setError]       = useState<string | null>(null);

  const [filter, setFilter] = useState<FilterState>({ q: '', labels: [], deadline: null });

  const [lightTheme, setLightTheme] = useState<ThemeKey>(
    () => (localStorage.getItem('taskboard_theme') as ThemeKey) ?? 'rose'
  );
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem('taskboard_dark') === 'true'
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsRef = useRef<HTMLDivElement>(null);

  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [selectionMode, setSelectionMode] = useState(false);
  const [bulkDragSourceId, setBulkDragSourceId] = useState<number | null>(null);
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);

  const [celebrationLevel, setCelebrationLevel] = useState<CelebrationLevel | null>(null);
  const [completionCount, setCompletionCount] = useState(() => getCompletionCount());
  const [celebrationEnabled, setCelebrationEnabled] = useState(
    () => localStorage.getItem('taskboard_celebration_enabled') !== 'false'
  );
  const [resetDays, setResetDays] = useState(
    () => parseInt(localStorage.getItem('taskboard_reset_days') ?? '0', 10)
  );

  // refで最新値を常時参照（stale closure回避）
  const celebrationEnabledRef = useRef(celebrationEnabled);
  const celebrationLevelRef   = useRef<CelebrationLevel | null>(null);
  celebrationEnabledRef.current = celebrationEnabled;
  celebrationLevelRef.current   = celebrationLevel;

  const [addingColumnId, setAddingColumnId] = useState<number | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [isLabelManageOpen, setIsLabelManageOpen] = useState(false);
  const [isArchivedOpen, setIsArchivedOpen] = useState(false);
  const [archivedCount, setArchivedCount] = useState(0);

  const [storedColorMap, setStoredColorMap] = useState<Record<string, number>>(() => {
    try { return JSON.parse(localStorage.getItem('taskboard_label_colors') ?? '{}'); }
    catch { return {}; }
  });

  const [isAddingColumn, setIsAddingColumn] = useState(false);
  const [newColumnName, setNewColumnName]   = useState('');
  const columnInputRef = useRef<HTMLInputElement>(null);

  // ===== テーマ適用 =====
  useEffect(() => {
    const effectiveTheme = darkMode ? 'midnight' : lightTheme;
    document.documentElement.setAttribute('data-theme', effectiveTheme);
    localStorage.setItem('taskboard_theme', lightTheme);
    localStorage.setItem('taskboard_dark', String(darkMode));
  }, [lightTheme, darkMode]);

  // 累計タスク自動リセット（起動時チェック）
  useEffect(() => {
    const resetDateStr = localStorage.getItem('taskboard_reset_date');
    if (!resetDateStr) return;
    const today = new Date().toISOString().slice(0, 10);
    if (today < resetDateStr) return;
    resetCompletionCount();
    setCompletionCount(0);
    const days = parseInt(localStorage.getItem('taskboard_reset_days') ?? '0', 10);
    if (days > 0) {
      const next = new Date();
      next.setDate(next.getDate() + days);
      localStorage.setItem('taskboard_reset_date', next.toISOString().slice(0, 10));
    }
  }, []);

  // 設定ドロップダウンを外クリックで閉じる
  useEffect(() => {
    if (!settingsOpen) return;
    const handler = (e: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setSettingsOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [settingsOpen]);

  // ===== データ読み込み =====
  const [refreshKey, setRefreshKey] = useState(0);
  const [hasLoaded, setHasLoaded]   = useState(false);
  const loading = !hasLoaded;
  const refresh = useCallback(() => setRefreshKey((k) => k + 1), []);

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

  // カスタムラベル管理
  const [customLabels, setCustomLabels] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('taskboard_custom_labels');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });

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

  // ===== 完了演出 =====
  const fireCelebration = useCallback((newColumnId: number, count = 1) => {
    const col = columns.find((c) => c.id === newColumnId);
    if (!col?.name.includes('完了')) return;
    let lastLevel: CelebrationLevel = 1;
    let lastCount = 0;
    for (let i = 0; i < count; i++) {
      lastCount = incrementCompletionCount();
      lastLevel = getCelebrationLevel(lastCount);
    }
    setCompletionCount(lastCount);

    // 演出OFF時はカウントのみ記録
    if (!celebrationEnabledRef.current) return;
    // 上位演出表示中は同レベル以下をスキップ（51/52が夜空に見える問題の修正）
    const activeLevel = celebrationLevelRef.current;
    if (activeLevel !== null && lastLevel <= activeLevel) return;

    triggerCelebration(lastLevel);
    if (lastLevel >= 2) setCelebrationLevel(lastLevel);
  }, [columns]);

  // ===== ドラッグ&ドロップ =====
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

      setAllTasks([...others, ...sourceCol, ...newTargetCol]);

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
    [allTasks, refresh, fireCelebration]
  );

  // ===== タスク登録・更新 =====
  const handleAddTask = (columnId: number) => {
    setAddingColumnId(columnId);
    setIsCreateModalOpen(true);
  };

  const handleEdit = (task: Task) => setEditingTask(task);

  const handleCreated = useCallback(() => {
    setFilter((prev) => ({ ...prev, deadline: null }));
    refresh();
  }, [refresh]);

  const handleUpdated = () => refresh();
  const handleEditClose = () => setEditingTask(null);

  // ===== タスク削除 =====
  const handleDelete = useCallback(async (id: number) => {
    setAllTasks((prev) => prev.filter((t) => t.id !== id));
    try {
      await deleteTask(id);
    } catch {
      refresh();
      alert('削除に失敗しました。もう一度お試しください。');
    }
  }, [refresh]);

  // ===== タスク複製 (B-02) =====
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

  // ===== バックアップ (A-04) =====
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
  }, [allTasks, columns]);

  // ===== カラム追加 =====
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

  // ===== カラム並び替え =====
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
  }, [columns, refresh]);

  // ===== カラムアーカイブ =====
  const handleDeleteColumn = useCallback(async (columnId: number) => {
    setColumns((prev) => prev.filter((c) => c.id !== columnId));
    try {
      await archiveColumn(columnId);
      setArchivedCount((n) => n + 1);
    } catch {
      refresh();
      alert('アーカイブに失敗しました。');
    }
  }, [refresh]);

  // ===== 複数選択 =====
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
  }, [selectedIds, refresh]);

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
  }, [selectedIds, allTasks, refresh, fireCelebration]);

  // ===== カラムカラー変更 =====
  const handleColumnColorChange = useCallback(async (columnId: number, color: string) => {
    setColumns((prev) => prev.map((c) => c.id === columnId ? { ...c, accentColor: color } : c));
    try {
      await updateColumnColor(columnId, color);
    } catch {
      refresh();
    }
  }, [refresh]);

  // ===== カードタイトルのインライン編集 =====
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
  }, [allTasks, refresh]);

  // ===== カラム名変更 =====
  const handleRenameColumn = useCallback(async (columnId: number, name: string) => {
    setColumns((prev) => prev.map((c) => c.id === columnId ? { ...c, name } : c));
    try {
      await renameColumn(columnId, name);
    } catch {
      refresh();
    }
  }, [refresh]);

  // ===== カラム内タスク一括削除 =====
  const handleClearColumn = useCallback(async (columnId: number) => {
    setAllTasks((prev) => prev.filter((t) => t.columnId !== columnId));
    try {
      await clearColumnTasks(columnId);
    } catch {
      refresh();
    }
  }, [refresh]);

  // ===== 演出設定 =====
  const handleToggleCelebration = useCallback(() => {
    const next = !celebrationEnabledRef.current;
    setCelebrationEnabled(next);
    localStorage.setItem('taskboard_celebration_enabled', String(next));
  }, []);

  const handleCelebrationReset = useCallback(() => {
    resetCompletionCount();
    setCompletionCount(0);
  }, []);

  const handleSetResetDays = useCallback((days: number) => {
    setResetDays(days);
    localStorage.setItem('taskboard_reset_days', String(days));
    if (days > 0) {
      const next = new Date();
      next.setDate(next.getDate() + days);
      localStorage.setItem('taskboard_reset_date', next.toISOString().slice(0, 10));
    } else {
      localStorage.removeItem('taskboard_reset_date');
    }
  }, []);

  return (
    <LabelColorContext.Provider value={labelColorMap}>
    <div className={styles.app}>
      <header className={styles.header}>
        <h1 className={styles.logo}>TaskBoard</h1>
        <span className={styles.headerSpacer} />
        <FocusScore />
      </header>

      <SearchBar
        filter={filter}
        onFilterChange={setFilter}
        totalCount={allTasks.length}
        filteredCount={filteredTasks.length}
        allLabels={allLabels}
        onLabelManage={() => setIsLabelManageOpen(true)}
        rightContent={
          <>
            {/* 📑 リスト追加 */}
            {isAddingColumn ? (
              <div className={styles.barAddColumnForm}>
                <input
                  ref={columnInputRef}
                  type="text"
                  className={styles.barAddColumnInput}
                  value={newColumnName}
                  onChange={(e) => setNewColumnName(e.target.value)}
                  onKeyDown={handleColumnInputKeyDown}
                  placeholder="リスト名を入力..."
                />
                <button className={styles.barAddColumnConfirm} onClick={handleConfirmAddColumn}>追加</button>
                <button className={styles.barAddColumnCancel} onClick={handleCancelAddColumn}>✕</button>
              </div>
            ) : (
              <button className={styles.barActionBtn} onClick={handleOpenAddColumn} title="リストを追加">
                📑
              </button>
            )}

            {/* 🌙 ダークモードトグル */}
            <button
              className={`${styles.barActionBtn} ${darkMode ? styles.barActionBtnActive : ''}`}
              onClick={() => setDarkMode((v) => !v)}
              title={darkMode ? 'ライトモードに戻す' : 'ダークモード'}
            >
              🌙
            </button>

            {/* ⚙️ 設定ドロップダウン */}
            <div className={styles.barSettingsWrap} ref={settingsRef}>
              <button
                className={`${styles.barActionBtn} ${settingsOpen ? styles.barActionBtnActive : ''}`}
                onClick={() => setSettingsOpen((v) => !v)}
                title="設定"
              >
                ⚙️
              </button>
              {settingsOpen && (
                <div className={styles.settingsDropdown}>
                  {/* テーマピッカー */}
                  <div className={styles.themeSection}>
                    <span className={styles.themeSectionLabel}>テーマ</span>
                    <div className={styles.themeGrid}>
                      {THEMES.map((t) => (
                        <button
                          key={t.key}
                          className={`${styles.themeDot} ${lightTheme === t.key && !darkMode ? styles.themeDotActive : ''}`}
                          style={{ background: t.color }}
                          title={t.label}
                          onClick={() => { setLightTheme(t.key); if (darkMode) setDarkMode(false); }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className={styles.settingsDivider} />

                  <button className={styles.settingsItem} onClick={handleExportJson}>
                    <span className={styles.settingsItemIcon}>💾</span>
                    バックアップ
                  </button>
                  <button
                    className={styles.settingsItem}
                    onClick={() => { setIsArchivedOpen(true); setSettingsOpen(false); }}
                  >
                    <span className={styles.settingsItemIcon}>📦</span>
                    リストのアーカイブ
                    {archivedCount > 0 && (
                      <span className={styles.settingsBadge}>{archivedCount}</span>
                    )}
                  </button>

                  <div className={styles.settingsDivider} />

                  {/* 演出設定 */}
                  <div className={styles.celebSection}>
                    <p className={styles.celebSectionLabel}>🎆 演出設定</p>
                    <div className={styles.celebRow}>
                      <span className={styles.celebRowLabel}>演出</span>
                      <button
                        className={`${styles.celebToggle} ${celebrationEnabled ? styles.celebToggleOn : ''}`}
                        onClick={handleToggleCelebration}
                      >
                        {celebrationEnabled ? 'ON' : 'OFF'}
                      </button>
                    </div>
                    <div className={styles.celebRow}>
                      <span className={styles.celebRowLabel}>累計 {completionCount}件</span>
                      <button className={styles.celebResetBtn} onClick={handleCelebrationReset}>
                        リセット
                      </button>
                    </div>
                    <div className={styles.celebRow}>
                      <span className={styles.celebRowLabel}>自動リセット</span>
                      <select
                        className={styles.celebResetSelect}
                        value={resetDays}
                        onChange={(e) => handleSetResetDays(Number(e.target.value))}
                      >
                        <option value={0}>なし</option>
                        <option value={7}>7日後</option>
                        <option value={14}>14日後</option>
                        <option value={30}>30日後</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </>
        }
      />

      <StatsPanel tasks={allTasks} columns={columns} completionCount={completionCount} />

      {/* 一括操作バー（1件以上選択時に表示） */}
      {selectedIds.length > 0 && (
        <div className={styles.selectionBar}>
          <span className={styles.selectionInfo}>{selectedIds.length}件選択中</span>
          <span className={styles.selectionHint}>選択中のタスクをドラッグして別リストへ移動できます</span>
          <div className={styles.selectionActions}>
            <button className={styles.selectionDeleteBtn} onClick={() => setShowBulkDeleteConfirm(true)}>
              まとめて削除
            </button>
            <button className={styles.selectionClearBtn} onClick={() => { setSelectedIds([]); setSelectionMode(false); }}>
              選択解除
            </button>
          </div>
        </div>
      )}

      <Board
        columns={columns}
        tasks={filteredTasks}
        loading={loading}
        error={error}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onDuplicate={handleDuplicate}
        onAddTask={handleAddTask}
        onDrop={handleDrop}
        onDeleteColumn={handleDeleteColumn}
        onColumnReorder={handleColumnReorder}
        onColumnColorChange={handleColumnColorChange}
        onRenameColumn={handleRenameColumn}
        onClearColumn={handleClearColumn}
        onInlineEditTask={handleInlineEditTask}
        selectedIds={selectedIds}
        onSelectTask={handleSelectTask}
        onBulkDrop={handleBulkMove}
        selectionMode={selectionMode}
        onToggleSelectionMode={handleToggleSelectionMode}
        bulkDragSourceId={bulkDragSourceId}
        onBulkDragStart={handleBulkDragStart}
        onBulkDragEnd={handleBulkDragEnd}
      />

      {isCreateModalOpen && addingColumnId !== null && (
        <TaskCreateModal
          onClose={() => setIsCreateModalOpen(false)}
          onCreated={handleCreated}
          initialColumnId={addingColumnId}
          allLabels={allLabels}
        />
      )}

      {isLabelManageOpen && (
        <LabelManageModal
          allLabels={allLabels}
          allTasks={allTasks}
          onClose={() => setIsLabelManageOpen(false)}
          onUpdated={() => { refresh(); }}
          onAddLabel={(label) => {
            if (!allLabels.includes(label)) saveCustomLabels([...customLabels, label]);
          }}
          onDeleteCustomLabel={(label) => {
            saveCustomLabels(customLabels.filter((l) => l !== label));
            const newMap = { ...storedColorMap };
            delete newMap[label];
            setStoredColorMap(newMap);
          }}
        />
      )}

      {isArchivedOpen && (
        <ArchivedColumnsModal
          onClose={() => setIsArchivedOpen(false)}
          onRestored={() => { refresh(); }}
        />
      )}

      {showBulkDeleteConfirm && (
        <DeleteConfirmModal
          taskTitle=""
          message={`選択中の ${selectedIds.length} 件のタスクを削除します。この操作は元に戻せません。`}
          onConfirm={() => { setShowBulkDeleteConfirm(false); handleBulkDelete(); }}
          onCancel={() => setShowBulkDeleteConfirm(false)}
        />
      )}

      {editingTask && (
        <TaskEditModal
          task={editingTask}
          columns={columns}
          onClose={handleEditClose}
          onUpdated={handleUpdated}
          allLabels={allLabels}
        />
      )}

      {celebrationLevel === 2 && (
        <CelebrationBanner
          count={completionCount}
          onClose={() => setCelebrationLevel(null)}
        />
      )}
      {celebrationLevel === 3 && (
        <NightOverlay
          count={completionCount}
          onClose={() => setCelebrationLevel(null)}
        />
      )}
    </div>
    </LabelColorContext.Provider>
  );
}

export default App;

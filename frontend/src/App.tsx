import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import type { Task, Column, FilterState } from './types/task';
import { LABEL_COLORS } from './types/task';
import { fetchTasks, updateTask, deleteTask, createTask, reorderTasks } from './api/taskApi';
import { fetchColumns, createColumn, archiveColumn, reorderColumns, fetchArchivedColumns, updateColumnColor } from './api/columnApi';
import { LabelColorContext } from './context/LabelColorContext';
import { SearchBar } from './components/SearchBar';
import { Board } from './components/Board';
import { TaskCreateModal } from './components/TaskCreateModal';
import { TaskEditModal } from './components/TaskEditModal';
import { LabelManageModal } from './components/LabelManageModal';
import { ArchivedColumnsModal } from './components/ArchivedColumnsModal';
import { StatsPanel } from './components/StatsPanel';
import styles from './App.module.css';

type ThemeKey =
  | 'lavender' | 'midnight' | 'sakura' | 'forest'
  | 'ocean' | 'sunset' | 'mint' | 'sky' | 'coral' | 'ebony';

const THEMES: { key: ThemeKey; color: string; label: string }[] = [
  { key: 'lavender', color: '#7c3aed', label: 'ラベンダー' },
  { key: 'midnight', color: '#4c1d95', label: 'ミッドナイト' },
  { key: 'sakura',   color: '#db2777', label: 'さくら' },
  { key: 'forest',   color: '#15803d', label: 'フォレスト' },
  { key: 'ocean',    color: '#1d4ed8', label: 'オーシャン' },
  { key: 'sunset',   color: '#c2410c', label: 'サンセット' },
  { key: 'mint',     color: '#0d9488', label: 'ミント' },
  { key: 'sky',      color: '#0369a1', label: 'スカイ' },
  { key: 'coral',    color: '#e11d48', label: 'コーラル' },
  { key: 'ebony',    color: '#374151', label: 'エボニー' },
];

function App() {
  const [allTasks, setAllTasks] = useState<Task[]>([]);
  const [columns, setColumns]   = useState<Column[]>([]);
  const [error, setError]       = useState<string | null>(null);

  const [filter, setFilter] = useState<FilterState>({ q: '', labels: [], deadline: null });

  const [theme, setTheme]     = useState<ThemeKey>(() => (localStorage.getItem('taskboard_theme') as ThemeKey) ?? 'lavender');
  const [compact, setCompact] = useState(() => localStorage.getItem('taskboard_compact') === 'true');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsRef = useRef<HTMLDivElement>(null);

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

  // ===== テーマ / コンパクト =====
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('taskboard_theme', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-compact', String(compact));
    localStorage.setItem('taskboard_compact', String(compact));
  }, [compact]);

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
  const [refreshKey, setRefreshKey]         = useState(0);
  const [lastFetchedKey, setLastFetchedKey] = useState(-1);
  const loading = refreshKey !== lastFetchedKey;
  const refresh = useCallback(() => setRefreshKey((k) => k + 1), []);

  useEffect(() => {
    const key = refreshKey;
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
          setLastFetchedKey(key);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError('タスクの取得に失敗しました。バックエンドが起動しているか確認してください。');
          setLastFetchedKey(key);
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

  // ===== ドラッグ&ドロップ =====
  const handleDrop = useCallback(
    async (taskId: number, newColumnId: number, toIndex: number) => {
      const task = allTasks.find((t) => t.id === taskId);
      if (!task) return;

      const isSameColumn = task.columnId === newColumnId;
      let newOrder: Task[] = [];

      setAllTasks((prev) => {
        const without = prev.filter((t) => t.id !== taskId);
        const targetCol = without.filter((t) => t.columnId === newColumnId);
        const others    = without.filter((t) => t.columnId !== newColumnId);

        let insertIndex = toIndex;
        if (isSameColumn) {
          const origIdx = prev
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
        newOrder = newTargetCol;
        return [...others, ...newTargetCol];
      });

      // カラム間移動は致命的エラー（失敗したらロールバック）
      if (!isSameColumn) {
        try {
          await updateTask(taskId, {
            title: task.title,
            description: task.description ?? undefined,
            priority: task.priority,
            columnId: newColumnId,
            dueDate: task.dueDate ?? undefined,
          });
        } catch {
          refresh();
          alert('移動に失敗しました。もう一度お試しください。');
          return;
        }
      }

      // 並び替え順の保存は非致命的（失敗しても表示は維持）
      reorderTasks(newOrder.map((t, i) => ({ id: t.id, position: i + 1 }))).catch(() => {});
    },
    [allTasks, refresh]
  );

  // ===== タスク登録・更新 =====
  const handleAddTask = (columnId: number) => {
    setAddingColumnId(columnId);
    setIsCreateModalOpen(true);
  };

  const handleEdit = (task: Task) => setEditingTask(task);

  const handleCreated = useCallback(() => {
    // フィルター中に追加したタスクが見えなくなるのを防ぐ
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
      alert('カラムの追加に失敗しました。');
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
      alert('カラムの並び替えに失敗しました。');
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

  // ===== カラムカラー変更 (D-03) =====
  const handleColumnColorChange = useCallback(async (columnId: number, color: string) => {
    setColumns((prev) => prev.map((c) => c.id === columnId ? { ...c, accentColor: color } : c));
    try {
      await updateColumnColor(columnId, color);
    } catch {
      refresh();
    }
  }, [refresh]);

  return (
    <LabelColorContext.Provider value={labelColorMap}>
    <div className={styles.app} data-compact={compact}>
      <header className={styles.header}>
        <h1 className={styles.logo}>TaskBoard</h1>

        <div className={styles.headerSpacer} />

        {/* テーマピッカー */}
        <div className={styles.themePicker}>
          {THEMES.map((t) => (
            <button
              key={t.key}
              className={`${styles.themeDot} ${theme === t.key ? styles.themeDotActive : ''}`}
              style={{ background: t.color }}
              title={t.label}
              onClick={() => setTheme(t.key)}
            />
          ))}
        </div>

        {/* コンパクトモード */}
        <button
          className={`${styles.headerIconBtn} ${compact ? styles.headerIconBtnActive : ''}`}
          onClick={() => setCompact((v) => !v)}
          title="コンパクトモード"
        >
          ⊟
        </button>

        {/* 設定ドロップダウン */}
        <div className={styles.settingsWrap} ref={settingsRef}>
          <button
            className={`${styles.settingsBtn} ${settingsOpen ? styles.settingsBtnActive : ''}`}
            onClick={() => setSettingsOpen((v) => !v)}
            title="設定"
          >
            ⚙️
          </button>
          {settingsOpen && (
            <div className={styles.settingsDropdown}>
              <button className={styles.settingsItem} onClick={handleExportJson}>
                <span className={styles.settingsItemIcon}>💾</span>
                バックアップ
              </button>
              <button
                className={styles.settingsItem}
                onClick={() => { setIsArchivedOpen(true); setSettingsOpen(false); }}
              >
                <span className={styles.settingsItemIcon}>📦</span>
                アーカイブ済みカラム
                {archivedCount > 0 && (
                  <span className={styles.settingsBadge}>{archivedCount}</span>
                )}
              </button>
              <button
                className={styles.settingsItem}
                onClick={() => { setIsLabelManageOpen(true); setSettingsOpen(false); }}
              >
                <span className={styles.settingsItemIcon}>🏷️</span>
                ラベル管理
              </button>
            </div>
          )}
        </div>

        {/* カラム追加 */}
        {isAddingColumn ? (
          <div className={styles.addColumnForm}>
            <input
              ref={columnInputRef}
              type="text"
              className={styles.addColumnInput}
              value={newColumnName}
              onChange={(e) => setNewColumnName(e.target.value)}
              onKeyDown={handleColumnInputKeyDown}
              placeholder="リスト名を入力..."
            />
            <button className={styles.addColumnConfirm} onClick={handleConfirmAddColumn}>追加</button>
            <button className={styles.addColumnCancel} onClick={handleCancelAddColumn}>キャンセル</button>
          </div>
        ) : (
          <button className={styles.addColumnBtn} onClick={handleOpenAddColumn} title="リストを追加">
            📑
          </button>
        )}
      </header>

      <SearchBar
        filter={filter}
        onFilterChange={setFilter}
        totalCount={allTasks.length}
        filteredCount={filteredTasks.length}
        allLabels={allLabels}
        onLabelManage={() => setIsLabelManageOpen(true)}
      />

      <StatsPanel tasks={allTasks} columns={columns} />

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

      {editingTask && (
        <TaskEditModal
          task={editingTask}
          columns={columns}
          onClose={handleEditClose}
          onUpdated={handleUpdated}
          allLabels={allLabels}
        />
      )}
    </div>
    </LabelColorContext.Provider>
  );
}

export default App;

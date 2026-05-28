import { useState, useCallback } from 'react';
import { useTheme, THEMES } from './hooks/useTheme';
import { useTaskData } from './hooks/useTaskData';
import { useCelebration } from './hooks/useCelebration';
import { useTaskActions } from './hooks/useTaskActions';
import { useColumnActions } from './hooks/useColumnActions';
import { updateTask, reorderTasks } from './api/taskApi';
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
import { EffectSettingsModal } from './components/EffectSettingsModal';
import styles from './App.module.css';

function App() {
  const {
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
  } = useTaskData();

  const { lightTheme, setLightTheme, darkMode, setDarkMode, settingsOpen, setSettingsOpen, settingsRef } = useTheme();

  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [selectionMode, setSelectionMode] = useState(false);
  const [bulkDragSourceId, setBulkDragSourceId] = useState<number | null>(null);
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);

  const {
    celebrationLevel, setCelebrationLevel,
    completionCount,
    celebrationEnabled,
    resetDays,
    fireCelebration,
    handleToggleCelebration,
    handleCelebrationReset,
    handleSetResetDays,
  } = useCelebration({ columns });

  const {
    addingColumnId,
    isCreateModalOpen, setIsCreateModalOpen,
    editingTask,
    handleAddTask, handleEdit, handleEditClose,
    handleCreated, handleUpdated,
    handleDelete, handleDuplicate, handleInlineEditTask,
  } = useTaskActions({ allTasks, setAllTasks, refresh, setFilter });

  const {
    isAddingColumn,
    newColumnName, setNewColumnName,
    columnInputRef,
    handleOpenAddColumn, handleCancelAddColumn,
    handleConfirmAddColumn, handleColumnInputKeyDown,
    handleExportJson,
    handleColumnReorder, handleDeleteColumn,
    handleColumnColorChange, handleRenameColumn, handleClearColumn,
  } = useColumnActions({ columns, setColumns, allTasks, setAllTasks, refresh, setArchivedCount, setSettingsOpen });

  const [isLabelManageOpen, setIsLabelManageOpen] = useState(false);
  const [isArchivedOpen, setIsArchivedOpen] = useState(false);
  const [isEffectSettingsOpen, setIsEffectSettingsOpen] = useState(false);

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

                  <button
                    className={styles.settingsItem}
                    onClick={() => { setIsEffectSettingsOpen(true); setSettingsOpen(false); }}
                  >
                    <span className={styles.settingsItemIcon}>✨</span>
                    達成エフェクト
                  </button>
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

      {isEffectSettingsOpen && (
        <EffectSettingsModal
          enabled={celebrationEnabled}
          completionCount={completionCount}
          resetDays={resetDays}
          onToggle={handleToggleCelebration}
          onReset={handleCelebrationReset}
          onSetResetDays={handleSetResetDays}
          onClose={() => setIsEffectSettingsOpen(false)}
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

import { useState, useEffect, useCallback, useRef } from 'react';
import type { Column } from '../types/task';
import {
  getCompletionCount,
  incrementCompletionCount,
  resetCompletionCount,
  getCelebrationLevel,
  triggerCelebration,
} from '../utils/celebration';
import type { CelebrationLevel } from '../utils/celebration';

export function useCelebration({ columns }: { columns: Column[] }) {
  const [celebrationLevel, setCelebrationLevel] = useState<CelebrationLevel | null>(null);
  const [completionCount, setCompletionCount] = useState(() => {
    // 起動時に自動リセット判定
    const resetDateStr = localStorage.getItem('taskboard_reset_date');
    if (resetDateStr) {
      const today = new Date().toISOString().slice(0, 10);
      if (today >= resetDateStr) {
        resetCompletionCount();
        const days = parseInt(localStorage.getItem('taskboard_reset_days') ?? '0', 10);
        if (days > 0) {
          const next = new Date();
          next.setDate(next.getDate() + days);
          localStorage.setItem('taskboard_reset_date', next.toISOString().slice(0, 10));
        }
        return 0;
      }
    }
    return getCompletionCount();
  });
  const [celebrationEnabled, setCelebrationEnabled] = useState(
    () => localStorage.getItem('taskboard_celebration_enabled') !== 'false'
  );
  const [resetDays, setResetDays] = useState(
    () => parseInt(localStorage.getItem('taskboard_reset_days') ?? '0', 10)
  );

  // refで最新値を常時参照（stale closure回避、useEffectで同期）
  const celebrationEnabledRef = useRef(celebrationEnabled);
  const celebrationLevelRef   = useRef<CelebrationLevel | null>(null);
  useEffect(() => { celebrationEnabledRef.current = celebrationEnabled; }, [celebrationEnabled]);
  useEffect(() => { celebrationLevelRef.current   = celebrationLevel;   }, [celebrationLevel]);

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

  return {
    celebrationLevel, setCelebrationLevel,
    completionCount,
    celebrationEnabled,
    resetDays,
    fireCelebration,
    handleToggleCelebration,
    handleCelebrationReset,
    handleSetResetDays,
  };
}

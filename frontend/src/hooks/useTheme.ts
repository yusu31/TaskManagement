import { useState, useEffect, useRef } from 'react';

export type ThemeKey =
  | 'rose' | 'blossom' | 'honey' | 'sunset' | 'sky'
  | 'fog' | 'periwinkle' | 'wisteria' | 'sage' | 'seafoam';

export const THEMES: { key: ThemeKey; color: string; label: string }[] = [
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

export function useTheme() {
  const [lightTheme, setLightTheme] = useState<ThemeKey>(
    () => (localStorage.getItem('taskboard_theme') as ThemeKey) ?? 'rose'
  );
  const [darkMode, setDarkMode] = useState(
    () => localStorage.getItem('taskboard_dark') === 'true'
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const effectiveTheme = darkMode ? 'midnight' : lightTheme;
    document.documentElement.setAttribute('data-theme', effectiveTheme);
    localStorage.setItem('taskboard_theme', lightTheme);
    localStorage.setItem('taskboard_dark', String(darkMode));
  }, [lightTheme, darkMode]);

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

  return {
    lightTheme,
    setLightTheme,
    darkMode,
    setDarkMode,
    settingsOpen,
    setSettingsOpen,
    settingsRef,
  };
}

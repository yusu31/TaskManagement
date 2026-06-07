import { useState, useEffect } from 'react';
import { fetchWeather, calcFocusScore, getLocation, getCityName } from '../api/weatherApi';
import type { WeatherData } from '../api/weatherApi';
import styles from './FocusScore.module.css';

type Level = 'great' | 'good' | 'normal' | 'low' | 'bad';

function getLevel(score: number): Level {
  if (score >= 85) return 'great';
  if (score >= 70) return 'good';
  if (score >= 55) return 'normal';
  if (score >= 40) return 'low';
  return 'bad';
}

const LEVEL_CONFIG: Record<Level, { icon: string; label: string; desc: string }> = {
  great:  { icon: '🤩', label: '絶好調',    desc: '最高の集中力！今日はバリバリこなそう' },
  good:   { icon: '😆', label: '好調',       desc: '集中できそう。ペース上げていこう' },
  normal: { icon: '🙂', label: 'ふつう',     desc: '適度に休憩を入れながらコツコツと' },
  low:    { icon: '😰', label: 'やや重め',   desc: '無理しすぎず。難しいタスクは後回しも◎' },
  bad:    { icon: '😵', label: '低気圧注意', desc: 'ゆっくりペースで。軽いタスクから始めよう' },
};

export function FocusScore() {
  const [weather, setWeather]                   = useState<WeatherData | null>(null);
  const [score, setScore]                       = useState<number | null>(null);
  const [cityName, setCityName]                 = useState('');
  const [isRealLocation, setIsRealLocation]     = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [loading, setLoading]                   = useState(true);
  const [error, setError]                       = useState(false);
  const [expanded, setExpanded]                 = useState(false);
  const [reloadKey, setReloadKey]               = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const loc = await getLocation();
        const [data, city] = await Promise.all([
          fetchWeather(loc.lat, loc.lon),
          getCityName(loc.lat, loc.lon),
        ]);
        if (cancelled) return;
        setWeather(data);
        setScore(calcFocusScore(data.temperature, data.humidity, data.pressure));
        setCityName(city);
        setIsRealLocation(loc.isReal);
        setPermissionDenied(loc.permissionDenied);
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [reloadKey]);

  const handleRetry = (e: React.MouseEvent) => {
    e.stopPropagation();
    setLoading(true);
    setReloadKey((k) => k + 1);
  };

  if (loading) {
    return (
      <div className={styles.widget}>
        <span className={styles.loadingDot} />
        <span className={styles.loadingText}>気象データ取得中...</span>
      </div>
    );
  }

  if (error || score === null || weather === null) {
    return null;
  }

  const level = getLevel(score);
  const cfg   = LEVEL_CONFIG[level];

  return (
    <div
      className={`${styles.widget} ${styles[level]}`}
      onClick={() => setExpanded((v) => !v)}
      title="クリックで詳細を表示"
    >
      <span className={styles.icon}>{cfg.icon}</span>

      <div className={styles.main}>
        <div className={styles.labelRow}>
          <span className={styles.label}>今日の集中力予測</span>
          {isRealLocation && cityName && (
            <span className={styles.city}>📍 {cityName}</span>
          )}
          {!isRealLocation && (
            window.isSecureContext ? (
              <button
                className={styles.locationBtn}
                onClick={handleRetry}
                title="現在地を取得する"
              >
                📍 現在地を使用する
              </button>
            ) : (
              <span className={styles.locationBtn} style={{ cursor: 'default', opacity: 0.6 }}>
                📍 東京（デフォルト）
              </span>
            )
          )}
        </div>
        <div className={styles.barWrap}>
          <div className={styles.bar} style={{ width: `${score}%` }} />
        </div>
      </div>

      <div className={styles.scoreWrap}>
        <span className={styles.score}>{score}</span>
        <span className={styles.pct}>%</span>
      </div>

      <span className={styles.levelLabel}>{cfg.label}</span>

      {expanded && (
        <div className={styles.detail} onClick={(e) => e.stopPropagation()}>
          <p className={styles.detailDesc}>{cfg.desc}</p>
          <div className={styles.metrics}>
            <span>🌡️ {weather.temperature.toFixed(1)}°C</span>
            <span>💧 {weather.humidity}%</span>
            <span>🌀 {weather.pressure.toFixed(0)} hPa</span>
          </div>
          {permissionDenied && (
            <p className={styles.permissionNote}>
              ブラウザのアドレスバー横 🔒 → 位置情報を「許可」にしてから再取得してください
            </p>
          )}
        </div>
      )}
    </div>
  );
}

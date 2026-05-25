export interface WeatherData {
  temperature: number;
  humidity: number;
  pressure: number;
  weatherCode: number;
}

export async function fetchWeather(lat: number, lon: number): Promise<WeatherData> {
  const url =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,relative_humidity_2m,surface_pressure,weather_code` +
    `&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('weather fetch failed');
  const data = await res.json();
  return {
    temperature: data.current.temperature_2m,
    humidity:    data.current.relative_humidity_2m,
    pressure:    data.current.surface_pressure,
    weatherCode: data.current.weather_code,
  };
}

export function calcFocusScore(temperature: number, humidity: number, pressure: number): number {
  // 気圧スコア（低気圧は集中力を大きく落とす）
  let pressureScore: number;
  if (pressure >= 1020) {
    pressureScore = 100;
  } else if (pressure >= 1013) {
    pressureScore = 90 + ((pressure - 1013) / 7) * 10;
  } else if (pressure >= 1000) {
    pressureScore = 60 + ((pressure - 1000) / 13) * 30;
  } else {
    pressureScore = Math.max(20, 60 - (1000 - pressure) * 3);
  }

  // 気温スコア（22°C前後が最適）
  const diff = Math.abs(temperature - 22);
  let tempScore: number;
  if (diff <= 2)       tempScore = 100;
  else if (diff <= 5)  tempScore = 100 - (diff - 2) * 12;
  else if (diff <= 10) tempScore = 64  - (diff - 5) * 8;
  else                 tempScore = Math.max(20, 24 - (diff - 10) * 2);

  // 湿度スコア（40〜60%が最適）
  let humScore: number;
  if (humidity >= 40 && humidity <= 60) {
    humScore = 100;
  } else if (humidity >= 30 && humidity < 40) {
    humScore = 70 + (humidity - 30) * 3;
  } else if (humidity > 60 && humidity <= 70) {
    humScore = 100 - (humidity - 60) * 3;
  } else if (humidity >= 20 && humidity < 30) {
    humScore = 50 + (humidity - 20) * 2;
  } else if (humidity > 70 && humidity <= 80) {
    humScore = 70 - (humidity - 70) * 2;
  } else {
    humScore = Math.max(20, humidity < 20 ? humidity * 2 : 50 - (humidity - 80) * 2);
  }

  return Math.round(pressureScore * 0.5 + tempScore * 0.25 + humScore * 0.25);
}

export async function getCityName(lat: number, lon: number): Promise<string> {
  try {
    const url =
      `https://api.bigdatacloud.net/data/reverse-geocode-client` +
      `?latitude=${lat}&longitude=${lon}&localityLanguage=ja`;
    const res = await fetch(url);
    if (!res.ok) return '';
    const data = await res.json();
    return (data.city || data.locality || data.principalSubdivision || '') as string;
  } catch {
    return '';
  }
}

export interface LocationResult {
  lat: number;
  lon: number;
  isReal: boolean;
  permissionDenied: boolean;
}

const TOKYO = { lat: 35.69, lon: 139.69 };

export function getLocation(): Promise<LocationResult> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve({ ...TOKYO, isReal: false, permissionDenied: false });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({
        lat: pos.coords.latitude,
        lon: pos.coords.longitude,
        isReal: true,
        permissionDenied: false,
      }),
      (err) => resolve({
        ...TOKYO,
        isReal: false,
        permissionDenied: err.code === 1, // PERMISSION_DENIED
      }),
      { timeout: 5000 },
    );
  });
}

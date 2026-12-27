import { WeatherCity, WeatherSnapshot } from '../types/startpage';

const WEATHER_CACHE_KEY = 'limedock_weather_cache_v1';
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

export interface WeatherCodeMeta {
  label: string;
  kind: 'clear' | 'partly-cloudy' | 'cloudy' | 'fog' | 'rain' | 'snow' | 'storm';
}

export function describeWeatherCode(code: number): WeatherCodeMeta {
  if (code === 0) return { label: '晴朗', kind: 'clear' };
  if (code === 1 || code === 2) return { label: '多云间晴', kind: 'partly-cloudy' };
  if (code === 3) return { label: '阴天', kind: 'cloudy' };
  if (code === 45 || code === 48) return { label: '薄雾', kind: 'fog' };
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    return { label: code >= 63 || code >= 81 ? '中到大雨' : '小雨', kind: 'rain' };
  }
  if ([71, 73, 75, 77, 85, 86].includes(code)) {
    return { label: '降雪', kind: 'snow' };
  }
  if ([95, 96, 99].includes(code)) {
    return { label: '雷阵雨', kind: 'storm' };
  }
  return { label: '多云', kind: 'partly-cloudy' };
}

export function createFallbackWeather(city: WeatherCity): WeatherSnapshot {
  const today = new Date();
  const formatDay = (offset: number) => {
    const d = new Date(today);
    d.setDate(today.getDate() + offset);
    return d.toISOString().slice(0, 10);
  };
  return {
    cityName: city.name,
    temperature: 18,
    apparentTemperature: 17,
    humidity: 58,
    windSpeed: 11,
    weatherCode: 1,
    isDay: today.getHours() >= 6 && today.getHours() < 19,
    daily: [
      { date: formatDay(0), weatherCode: 1, tempMax: 21, tempMin: 13 },
      { date: formatDay(1), weatherCode: 0, tempMax: 23, tempMin: 14 },
      { date: formatDay(2), weatherCode: 3, tempMax: 19, tempMin: 12 },
    ],
    fetchedAt: Date.now(),
    isFallback: true,
  };
}

export function loadCachedWeather(cityName: string): WeatherSnapshot | null {
  try {
    const raw = localStorage.getItem(WEATHER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WeatherSnapshot;
    if (
      parsed &&
      parsed.cityName === cityName &&
      !parsed.isFallback &&
      Date.now() - parsed.fetchedAt < CACHE_TTL_MS
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function saveCachedWeather(snapshot: WeatherSnapshot) {
  try {
    localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(snapshot));
  } catch {
    // ignore quota errors for ephemeral cache
  }
}

export async function fetchLiveWeather(
  city: WeatherCity,
  forceRefresh = false
): Promise<WeatherSnapshot> {
  if (!forceRefresh) {
    const cached = loadCachedWeather(city.name);
    if (cached) return cached;
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 7000);

  try {
    const url =
      `https://api.open-meteo.com/v1/forecast` +
      `?latitude=${encodeURIComponent(city.latitude)}` +
      `&longitude=${encodeURIComponent(city.longitude)}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min` +
      `&timezone=auto&forecast_days=3`;

    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    const current = data.current;
    const daily = data.daily;
    if (!current || !daily) throw new Error('Incomplete weather payload');

    const snapshot: WeatherSnapshot = {
      cityName: city.name,
      temperature: Math.round(current.temperature_2m),
      apparentTemperature: Math.round(current.apparent_temperature),
      humidity: Math.round(current.relative_humidity_2m),
      windSpeed: Math.round(current.wind_speed_10m),
      weatherCode: Number(current.weather_code ?? 1),
      isDay: Number(current.is_day ?? 1) === 1,
      daily: (daily.time as string[]).slice(0, 3).map((dateStr, idx) => ({
        date: dateStr,
        weatherCode: Number(daily.weather_code?.[idx] ?? 1),
        tempMax: Math.round(daily.temperature_2m_max?.[idx] ?? 20),
        tempMin: Math.round(daily.temperature_2m_min?.[idx] ?? 12),
      })),
      fetchedAt: Date.now(),
      isFallback: false,
    };

    saveCachedWeather(snapshot);
    return snapshot;
  } catch {
    return createFallbackWeather(city);
  } finally {
    window.clearTimeout(timeout);
  }
}

export async function searchWeatherCities(query: string): Promise<WeatherCity[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 6000);

  try {
    const url =
      `https://geocoding-api.open-meteo.com/v1/search` +
      `?name=${encodeURIComponent(trimmed)}&count=6&language=zh&format=json`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return [];
    const data = await res.json();
    if (!Array.isArray(data.results)) return [];

    return data.results.map((item: Record<string, unknown>) => ({
      name: String(item.name ?? ''),
      country: String(item.country ?? ''),
      admin1: item.admin1 ? String(item.admin1) : undefined,
      latitude: Number(item.latitude ?? 0),
      longitude: Number(item.longitude ?? 0),
    }));
  } catch {
    return [];
  } finally {
    window.clearTimeout(timeout);
  }
}

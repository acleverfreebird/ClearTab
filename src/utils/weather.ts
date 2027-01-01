import { WeatherCity, WeatherSnapshot } from '../types/startpage';

const WEATHER_CACHE_KEY = 'limedock_weather_cache_v1';
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

const RAIN_CODES = new Set([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82]);
const HEAVY_RAIN_CODES = new Set([55, 63, 65, 67, 81, 82]);
const SNOW_CODES = new Set([71, 73, 75, 77, 85, 86]);
const STORM_CODES = new Set([95, 96, 99]);

export interface WeatherCodeMeta {
  label: string;
  kind: 'clear' | 'partly-cloudy' | 'cloudy' | 'fog' | 'rain' | 'snow' | 'storm';
}

export function describeWeatherCode(code: number): WeatherCodeMeta {
  if (code === 0) return { label: '晴朗', kind: 'clear' };
  if (code === 1 || code === 2) return { label: '多云间晴', kind: 'partly-cloudy' };
  if (code === 3) return { label: '阴天', kind: 'cloudy' };
  if (code === 45 || code === 48) return { label: '薄雾', kind: 'fog' };
  if (RAIN_CODES.has(code)) {
    return { label: HEAVY_RAIN_CODES.has(code) ? '中到大雨' : '小雨', kind: 'rain' };
  }
  if (SNOW_CODES.has(code)) return { label: '降雪', kind: 'snow' };
  if (STORM_CODES.has(code)) return { label: '雷阵雨', kind: 'storm' };
  return { label: '多云', kind: 'partly-cloudy' };
}

function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createFallbackWeather(city: WeatherCity): WeatherSnapshot {
  const today = new Date();
  const formatOffset = (offset: number) => {
    const d = new Date(today);
    d.setDate(today.getDate() + offset);
    return formatLocalDate(d);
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
      { date: formatOffset(0), weatherCode: 1, tempMax: 21, tempMin: 13 },
      { date: formatOffset(1), weatherCode: 0, tempMax: 23, tempMin: 14 },
      { date: formatOffset(2), weatherCode: 3, tempMax: 19, tempMin: 12 },
    ],
    fetchedAt: Date.now(),
    isFallback: true,
  };
}

function buildCacheKeyCity(city: WeatherCity): string {
  return `${city.name}@${city.latitude.toFixed(2)},${city.longitude.toFixed(2)}`;
}

export function loadCachedWeather(city: WeatherCity): WeatherSnapshot | null {
  try {
    const raw = localStorage.getItem(WEATHER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WeatherSnapshot & { cacheKey?: string };
    const matchesCity =
      parsed.cacheKey === buildCacheKeyCity(city) ||
      (!parsed.cacheKey && parsed.cityName === city.name);

    if (
      parsed &&
      matchesCity &&
      !parsed.isFallback &&
      Array.isArray(parsed.daily) &&
      typeof parsed.temperature === 'number' &&
      Date.now() - parsed.fetchedAt < CACHE_TTL_MS
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function saveCachedWeather(city: WeatherCity, snapshot: WeatherSnapshot) {
  try {
    localStorage.setItem(
      WEATHER_CACHE_KEY,
      JSON.stringify({ ...snapshot, cacheKey: buildCacheKeyCity(city) })
    );
  } catch {
    // ignore quota errors for ephemeral cache
  }
}

async function fetchJsonWithTimeout(url: string, timeoutMs: number): Promise<unknown> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    window.clearTimeout(timeout);
  }
}

function toFiniteRounded(value: unknown, fallback: number): number {
  const num = Number(value);
  return Number.isFinite(num) ? Math.round(num) : fallback;
}

export async function fetchLiveWeather(
  city: WeatherCity,
  forceRefresh = false
): Promise<WeatherSnapshot> {
  if (!forceRefresh) {
    const cached = loadCachedWeather(city);
    if (cached) return cached;
  }

  try {
    const url =
      `https://api.open-meteo.com/v1/forecast` +
      `?latitude=${encodeURIComponent(city.latitude)}` +
      `&longitude=${encodeURIComponent(city.longitude)}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min` +
      `&timezone=auto&forecast_days=3`;

    const data = (await fetchJsonWithTimeout(url, 7000)) as {
      current?: Record<string, unknown>;
      daily?: {
        time?: string[];
        weather_code?: unknown[];
        temperature_2m_max?: unknown[];
        temperature_2m_min?: unknown[];
      };
    };

    const current = data.current;
    const daily = data.daily;
    if (!current || !daily || !Array.isArray(daily.time)) {
      throw new Error('Incomplete weather payload');
    }

    const snapshot: WeatherSnapshot = {
      cityName: city.name,
      temperature: toFiniteRounded(current.temperature_2m, 18),
      apparentTemperature: toFiniteRounded(current.apparent_temperature, 17),
      humidity: toFiniteRounded(current.relative_humidity_2m, 55),
      windSpeed: toFiniteRounded(current.wind_speed_10m, 8),
      weatherCode: Number.isFinite(Number(current.weather_code))
        ? Number(current.weather_code)
        : 1,
      isDay: Number(current.is_day ?? 1) === 1,
      daily: daily.time.slice(0, 3).map((dateStr, idx) => ({
        date: String(dateStr),
        weatherCode: Number.isFinite(Number(daily.weather_code?.[idx]))
          ? Number(daily.weather_code?.[idx])
          : 1,
        tempMax: toFiniteRounded(daily.temperature_2m_max?.[idx], 20),
        tempMin: toFiniteRounded(daily.temperature_2m_min?.[idx], 12),
      })),
      fetchedAt: Date.now(),
      isFallback: false,
    };

    saveCachedWeather(city, snapshot);
    return snapshot;
  } catch {
    return createFallbackWeather(city);
  }
}

export async function searchWeatherCities(query: string): Promise<WeatherCity[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  try {
    const url =
      `https://geocoding-api.open-meteo.com/v1/search` +
      `?name=${encodeURIComponent(trimmed)}&count=6&language=zh&format=json`;
    const data = (await fetchJsonWithTimeout(url, 6000)) as { results?: unknown };
    if (!Array.isArray(data.results)) return [];

    return data.results
      .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
      .map((item) => ({
        name: String(item.name ?? ''),
        country: String(item.country ?? ''),
        admin1: item.admin1 ? String(item.admin1) : undefined,
        latitude: Number(item.latitude ?? 0),
        longitude: Number(item.longitude ?? 0),
      }))
      .filter((city) => city.name && Number.isFinite(city.latitude) && Number.isFinite(city.longitude));
  } catch {
    return [];
  }
}

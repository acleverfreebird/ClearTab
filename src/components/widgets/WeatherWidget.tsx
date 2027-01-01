import { MapPin, RefreshCw, Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { FormEvent, ReactNode, useState } from 'react';
import { PRESET_CITIES } from '../../data/defaults';
import { WeatherCity, WeatherSnapshot } from '../../types/startpage';
import { TRANSITION_FAST } from '../../utils/motion';
import { describeWeatherCode, searchWeatherCities } from '../../utils/weather';
import { WeatherIcon } from '../WeatherIcon';
import { WidgetCard } from './WidgetCard';

interface WeatherWidgetProps {
  weatherCity: WeatherCity;
  weather: WeatherSnapshot | null;
  weatherLoading: boolean;
  reorderBar?: ReactNode;
  onSelectCity: (city: WeatherCity) => void;
  onRefreshWeather: () => void;
}

const WEEKDAYS_SHORT = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

function formatForecastDay(dateStr: string, index: number): string {
  if (index === 0) return '今天';
  if (index === 1) return '明天';
  const parsed = new Date(`${dateStr}T00:00:00`);
  return WEEKDAYS_SHORT[parsed.getDay()] ?? dateStr.slice(5);
}

export function WeatherWidget({
  weatherCity,
  weather,
  weatherLoading,
  reorderBar,
  onSelectCity,
  onRefreshWeather,
}: WeatherWidgetProps) {
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [cityQuery, setCityQuery] = useState('');
  const [cityResults, setCityResults] = useState<WeatherCity[]>([]);
  const [searchingCity, setSearchingCity] = useState(false);

  const meta = weather ? describeWeatherCode(weather.weatherCode) : null;

  const handleCitySearch = async (event: FormEvent) => {
    event.preventDefault();
    if (!cityQuery.trim()) return;
    setSearchingCity(true);
    const results = await searchWeatherCities(cityQuery);
    setCityResults(results);
    setSearchingCity(false);
  };

  return (
    <WidgetCard>
      <div className="mb-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setCityPickerOpen((prev) => !prev)}
          className="flex items-center gap-1.5 rounded-lg py-0.5 text-sm font-medium text-white/95 transition-colors hover:text-lime-300 cursor-pointer"
        >
          <MapPin className="h-3.5 w-3.5 text-lime-300" />
          <span>{weatherCity.name}</span>
          <span className="text-xs font-normal text-white/50">切换</span>
        </button>

        {reorderBar ?? (
          <button
            type="button"
            onClick={onRefreshWeather}
            aria-label="刷新实时天气"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-white/60 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${weatherLoading ? 'animate-spin' : ''}`} />
          </button>
        )}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {cityPickerOpen ? (
          <motion.div
            key="city-picker"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={TRANSITION_FAST}
            className="flex flex-1 flex-col"
          >
            <form onSubmit={handleCitySearch} className="mb-2.5 flex items-center gap-1.5">
              <input
                type="text"
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                placeholder="搜索城市名，如 广州 / London"
                className="h-8 flex-1 rounded-lg border border-white/15 bg-white/8 px-2.5 text-xs text-white placeholder:text-white/45 focus:border-lime-300 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="搜索城市"
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-lime-400 text-slate-950 hover:bg-lime-300 cursor-pointer"
              >
                <Search className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setCityPickerOpen(false)}
                aria-label="关闭城市选择"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-white/65 hover:bg-white/10 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </form>

            {searchingCity ? (
              <p className="py-4 text-center text-xs text-white/55">正在检索城市…</p>
            ) : cityResults.length > 0 ? (
              <div className="minimal-scroll max-h-40 space-y-1 overflow-y-auto">
                {cityResults.map((c) => (
                  <button
                    key={`${c.name}-${c.latitude}-${c.longitude}`}
                    type="button"
                    onClick={() => {
                      onSelectCity(c);
                      setCityPickerOpen(false);
                      setCityQuery('');
                      setCityResults([]);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs text-white/90 hover:bg-white/10 cursor-pointer"
                  >
                    <span>{c.name}</span>
                    <span className="text-white/45">
                      {[c.admin1, c.country].filter(Boolean).join(' · ')}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div>
                <p className="mb-2 text-xs text-white/50">常用城市</p>
                <div className="grid grid-cols-4 gap-1.5">
                  {PRESET_CITIES.map((city) => (
                    <button
                      key={city.name}
                      type="button"
                      onClick={() => {
                        onSelectCity(city);
                        setCityPickerOpen(false);
                      }}
                      className={`rounded-lg py-1.5 text-xs transition-colors cursor-pointer ${
                        city.name === weatherCity.name
                          ? 'bg-lime-400 font-medium text-slate-950'
                          : 'bg-white/8 text-white/85 hover:bg-white/15'
                      }`}
                    >
                      {city.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        ) : weather ? (
          <motion.div
            key={`weather-${weather.cityName}-${weather.fetchedAt}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex flex-1 flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-baseline gap-2.5">
                <span className="font-display text-4xl font-light tabular-nums tracking-tight">
                  {weather.temperature}°
                </span>
                <span className="text-sm text-white/80">{meta?.label}</span>
              </div>
              <WeatherIcon
                code={weather.weatherCode}
                isDay={weather.isDay}
                className="h-9 w-9 text-lime-200/90"
              />
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-white/60 tabular-nums">
              <span>体感 {weather.apparentTemperature}°</span>
              <span aria-hidden="true">·</span>
              <span>湿度 {weather.humidity}%</span>
              <span aria-hidden="true">·</span>
              <span>风速 {weather.windSpeed} km/h</span>
              {weather.isFallback && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-300/90">参考数据</span>
                </>
              )}
            </div>

            <div className="mt-4 space-y-1.5 border-t border-white/10 pt-3">
              {weather.daily.map((day, i) => (
                <div
                  key={day.date}
                  className="flex items-center justify-between text-xs text-white/80"
                >
                  <span className="w-10 text-white/65">{formatForecastDay(day.date, i)}</span>
                  <div className="flex items-center gap-1.5 text-white/75">
                    <WeatherIcon code={day.weatherCode} className="h-3.5 w-3.5" />
                    <span>{describeWeatherCode(day.weatherCode).label}</span>
                  </div>
                  <span className="font-mono-num text-white/90">
                    {day.tempMin}° / {day.tempMax}°
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        ) : (
          <div className="flex flex-1 items-center justify-center py-10 text-xs text-white/55">
            正在获取实时气象数据…
          </div>
        )}
      </AnimatePresence>
    </WidgetCard>
  );
}

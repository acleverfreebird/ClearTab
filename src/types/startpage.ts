export type ViewMode = 'focus' | 'grid';

export type DrawerTheme = 'light' | 'dark';

export type WallpaperSourceType = 'preset' | 'gradient' | 'upload' | 'url';

export interface WallpaperConfig {
  type: WallpaperSourceType;
  value: string;
  blur: number; // 0 - 24 px
  dim: number; // 0 - 75 (%)
  vignette: boolean;
}

export interface WallpaperPreset {
  id: string;
  name: string;
  subtitle: string;
  src: string;
  fallbackGradient: string;
}

export interface GradientPreset {
  id: string;
  name: string;
  css: string;
}

export interface SearchEngine {
  id: string;
  name: string;
  urlTemplate: string; // uses {q} placeholder
  placeholder: string;
  shortLabel: string;
  accent: string;
  isCustom?: boolean;
}

export interface BookmarkGroup {
  id: string;
  name: string;
}

export type BookmarkIconMode = 'favicon' | 'monogram' | 'icon';

export interface BookmarkItem {
  id: string;
  groupId: string;
  title: string;
  url: string;
  iconMode: BookmarkIconMode;
  iconKey?: string;
  color: string;
}

export type WidgetType = 'weather' | 'todo-notes' | 'pomodoro' | 'calendar' | 'quote';

export type WidgetLayoutMode = 'grid' | 'free';

export interface WidgetPosition {
  x: number;
  y: number;
}

export interface WidgetConfig {
  id: WidgetType;
  title: string;
  description: string;
  enabled: boolean;
  colSpan?: 1 | 2;
  position?: WidgetPosition;
}

export interface TodoItem {
  id: string;
  text: string;
  done: boolean;
  createdAt: number;
}

export interface WeatherCity {
  name: string;
  country: string;
  admin1?: string;
  latitude: number;
  longitude: number;
}

export interface DailyForecast {
  date: string;
  weatherCode: number;
  tempMax: number;
  tempMin: number;
}

export interface WeatherSnapshot {
  cityName: string;
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  windSpeed: number;
  weatherCode: number;
  isDay: boolean;
  daily: DailyForecast[];
  fetchedAt: number;
  isFallback?: boolean;
}

export type ClockFontFamily =
  | 'default'
  | 'minecraft'
  | 'rounded'
  | 'serif'
  | 'mono'
  | 'cyber'
  | 'poster';

export type ClockFontWeight = 'light' | 'normal' | 'medium' | 'bold';

export interface ClockSettings {
  use24Hour: boolean;
  showSeconds: boolean;
  showDate: boolean;
  fontFamily: ClockFontFamily;
  fontWeight: ClockFontWeight;
}

export interface QuoteItem {
  text: string;
  author: string;
}

export type AmbientEffect = 'none' | 'snow' | 'lantern' | 'sakura';

export interface StartpageState {
  version: number;
  defaultViewMode: ViewMode;
  drawerTheme: DrawerTheme;
  gridColumns: 4 | 5 | 6;
  showFocusWeather: boolean;
  showFocusQuote: boolean;
  showFocusDock: boolean;
  dockBookmarkIds: string[];
  dockShowShuffle: boolean;
  dockShowWallpaper: boolean;
  blurOnSearchFocus: boolean;
  enableSearchHistory: boolean;
  autoClearSearch: boolean;
  tabSwitchesEngine: boolean;
  searchHistory: string[];
  ambientEffect: AmbientEffect;
  clock: ClockSettings;
  wallpaper: WallpaperConfig;
  engines: SearchEngine[];
  activeEngineId: string;
  bookmarkGroups: BookmarkGroup[];
  activeGroupId: string;
  bookmarks: BookmarkItem[];
  widgets: WidgetConfig[];
  widgetLayoutMode: WidgetLayoutMode;
  widgetDragEnabled: boolean;
  todos: TodoItem[];
  noteContent: string;
  weatherCity: WeatherCity;
  customQuote: string;
}

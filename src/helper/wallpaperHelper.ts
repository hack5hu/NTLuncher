import NativeAppList from '@/specs/NativeAppList';

const AppList = NativeAppList;

export const OLAUNCHER_WALLPAPER_GIST_URL =
  'https://raw.githubusercontent.com/hack5hu/NTLuncher/dev/wallpapers.json';

export const BING_WALLPAPER_API_URL =
  'https://www.bing.com/HPImageArchive.aspx?format=js&idx=0&n=1&mkt=en-US';

export const DEFAULT_DARK_WALLPAPER_URL =
  'https://images.unsplash.com/photo-1512551980832-13df02babc9e';

export const DEFAULT_LIGHT_WALLPAPER_URL =
  'https://images.unsplash.com/photo-1515549832467-8783363e19b6';

export interface WallpaperEntry {
  name?: string;
  light?: string;
  dark?: string;
}

export interface WallpaperFeedData {
  events?: Record<string, WallpaperEntry>;
  [key: string]: WallpaperEntry | Record<string, WallpaperEntry> | undefined;
}

const hasNonEmptyUrl = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

const isWallpaperEntry = (value: unknown): value is WallpaperEntry =>
  Boolean(value) &&
  typeof value === 'object' &&
  (hasNonEmptyUrl((value as WallpaperEntry).light) ||
    hasNonEmptyUrl((value as WallpaperEntry).dark));

export const getTodayDateKey = (date: Date = new Date()): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const getFixedEventKey = (date: Date = new Date()): string => {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${month}-${day}`;
};

export const getOlauncherDayKey = (date: Date = new Date()): string =>
  `${date.getMonth()}_${date.getDate() - 1}`;

export const resolveWallpaperEntry = (
  data: WallpaperFeedData | null | undefined,
  date: Date = new Date(),
): WallpaperEntry | null => {
  if (!data || typeof data !== 'object') return null;

  const events =
    data.events && typeof data.events === 'object' ? data.events : undefined;

  const exactEvent = events?.[getTodayDateKey(date)];
  if (isWallpaperEntry(exactEvent)) return exactEvent;

  const fixedEvent = events?.[getFixedEventKey(date)];
  if (isWallpaperEntry(fixedEvent)) return fixedEvent;

  const oneIndexedKey = `${date.getMonth() + 1}_${date.getDate()}`;
  const dayIndex = date.getDate() - 1;
  const candidate =
    data[oneIndexedKey] ??
    data[getOlauncherDayKey(date)] ??
    data[`0_${dayIndex}`];

  if (isWallpaperEntry(candidate)) return candidate;

  for (const [key, value] of Object.entries(data)) {
    if (key !== 'events' && isWallpaperEntry(value)) {
      return value;
    }
  }
  return null;
};

export const pickWallpaperFromGistData = (
  data: WallpaperFeedData | null | undefined,
  isDark: boolean,
  date: Date = new Date(),
): string | null => {
  const entry = resolveWallpaperEntry(data, date);
  if (!entry) return null;

  const url = isDark
    ? hasNonEmptyUrl(entry.dark)
      ? entry.dark
      : entry.light
    : hasNonEmptyUrl(entry.light)
      ? entry.light
      : entry.dark;

  return hasNonEmptyUrl(url) ? url : null;
};

const FETCH_TIMEOUT_MS = 6000;
let cachedGistData: WallpaperFeedData | null = null;

export const resetWallpaperCache = () => {
  cachedGistData = null;
};

const fetchWithTimeout = async (url: string): Promise<Response> => {
  if (typeof AbortController === 'undefined') {
    return fetch(url);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, {signal: controller.signal});
  } finally {
    clearTimeout(timer);
  }
};

const getGistData = async (): Promise<WallpaperFeedData | null> => {
  if (cachedGistData) return cachedGistData;
  const response = await fetchWithTimeout(OLAUNCHER_WALLPAPER_GIST_URL);
  if (!response.ok) return null;
  const data = (await response.json()) as WallpaperFeedData;
  if (data && typeof data === 'object' && Object.keys(data).length > 0) {
    cachedGistData = data;
    return data;
  }
  return null;
};

export const fetchBingWallpaper = async (): Promise<string | null> => {
  try {
    const response = await fetchWithTimeout(BING_WALLPAPER_API_URL);
    if (!response.ok) return null;
    const data = await response.json();
    if (data?.images && data.images.length > 0 && data.images[0]?.url) {
      return `https://www.bing.com${data.images[0].url}`;
    }
  } catch (error) {
    console.warn('Error fetching Bing wallpaper:', error);
  }
  return null;
};

export const fetchDailyWallpaper = async (
  isDark: boolean,
  date: Date = new Date(),
): Promise<string | null> => {
  try {
    const data = await getGistData();
    const gistUrl = pickWallpaperFromGistData(data, isDark, date);
    if (gistUrl) return gistUrl;
  } catch (error) {
    console.warn('Error fetching Olauncher daily wallpaper:', error);
  }

  return isDark ? DEFAULT_DARK_WALLPAPER_URL : DEFAULT_LIGHT_WALLPAPER_URL;
};

export const fetchRandomDailyWallpaper = async (
  isDark: boolean,
  currentUrl?: string,
): Promise<string | null> => {
  try {
    const data = await getGistData();
    const entries = Object.entries(data || {})
      .filter(([key, value]) => key !== 'events' && isWallpaperEntry(value))
      .map(([, value]) => value as WallpaperEntry);
    if (entries.length > 0) {
      const candidates = entries
        .map(e => (isDark ? e.dark || e.light : e.light || e.dark))
        .filter((u): u is string => typeof u === 'string' && u.length > 0);
      const filtered =
        candidates.length > 1 && currentUrl
          ? candidates.filter(u => u !== currentUrl)
          : candidates;
      if (filtered.length > 0) {
        const idx = Math.floor(Math.random() * filtered.length);
        return filtered[idx];
      }
    }
  } catch (error) {
    console.warn('Error fetching random wallpaper:', error);
  }
  return fetchDailyWallpaper(isDark);
};

export const updateSystemWallpaper = async (
  url: string,
  setLockScreen: boolean = false,
): Promise<boolean> => {
  if (!url || !AppList?.setWallpaper) return false;
  try {
    await AppList.setWallpaper(url, setLockScreen);
    return true;
  } catch (error) {
    console.warn('Error setting system wallpaper:', error);
    return false;
  }
};

export const buildWallpaperStatePatch = (
  url: string,
  isDark: boolean,
  date: Date = new Date(),
): Record<string, boolean | number | string> => ({
  wallpaperUrl: url,
  dailyNewWallpaper: true,
  lastWallpaperDate: getTodayDateKey(date),
  lastWallpaperTheme: isDark ? 'dark' : 'light',
});

export const refreshAndApplyWallpaper = async (
  isDark: boolean,
  currentUrl: string,
  setSettingState: (patch: Record<string, boolean | number | string>) => void,
  setLockScreen: boolean = false,
): Promise<void> => {
  const url = await fetchRandomDailyWallpaper(isDark, currentUrl);
  if (!url) throw new Error('Unable to fetch wallpaper');
  setSettingState(buildWallpaperStatePatch(url, isDark));
  await updateSystemWallpaper(url, setLockScreen);
};

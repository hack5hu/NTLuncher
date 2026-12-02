import {useCallback, useEffect, useRef} from 'react';
import {AppState} from 'react-native';
import useAppStore from '../Store/AppStore';
import {isDarkTheme} from '../theme';
import {
  buildWallpaperStatePatch,
  fetchDailyWallpaper,
  getTodayDateKey,
  updateSystemWallpaper,
} from '../helper/wallpaperHelper';

export const useDailyWallpaperSync = () => {
  const settingState = useAppStore(state => state.settingState);
  const isSyncingRef = useRef(false);

  const syncDailyWallpaper = useCallback(async () => {
    if (!settingState.dailyNewWallpaper || isSyncingRef.current) return;

    const today = getTodayDateKey();
    const isDark = isDarkTheme(settingState.themeMode);
    const themeKey = isDark ? 'dark' : 'light';

    const alreadySyncedToday =
      settingState.lastWallpaperDate === today &&
      settingState.lastWallpaperTheme === themeKey &&
      Boolean(settingState.wallpaperUrl);

    if (alreadySyncedToday) return;

    isSyncingRef.current = true;
    try {
      const url = await fetchDailyWallpaper(isDark);
      if (url) {
        useAppStore
          .getState()
          .setSettingState(buildWallpaperStatePatch(url, isDark));
        if (url !== settingState.wallpaperUrl) {
          await updateSystemWallpaper(url);
        }
      }
    } finally {
      isSyncingRef.current = false;
    }
  }, [
    settingState.dailyNewWallpaper,
    settingState.lastWallpaperDate,
    settingState.lastWallpaperTheme,
    settingState.themeMode,
    settingState.wallpaperUrl,
  ]);

  useEffect(() => {
    syncDailyWallpaper();
    const sub = AppState.addEventListener('change', nextState => {
      if (nextState === 'active') {
        syncDailyWallpaper();
      }
    });
    return () => sub.remove();
  }, [syncDailyWallpaper]);
};

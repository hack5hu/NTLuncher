import {useCallback, useEffect, useRef} from 'react';
import {AppState} from 'react-native';
import {WallpaperThemeKey} from '@/Constants/ConstantVar';
import useAppStore from '@/Store/AppStore';
import {isDarkThemeMode} from '@/theme';
import {
  fetchDailyWallpaper,
  getTodayDateKey,
  updateSystemWallpaper,
} from '@/helper/wallpaperHelper';

export const useDailyWallpaperSync = () => {
  const {settingState} = useAppStore();
  const isSyncingRef = useRef(false);

  const syncDailyWallpaper = useCallback(async () => {
    if (!settingState.dailyNewWallpaper || isSyncingRef.current) return;

    const today = getTodayDateKey();
    const isDark = isDarkThemeMode(settingState.themeMode);
    const themeKey = isDark ? WallpaperThemeKey.DARK : WallpaperThemeKey.LIGHT;

    const alreadySyncedToday =
      settingState.lastWallpaperDate === today &&
      settingState.lastWallpaperTheme === themeKey &&
      Boolean(settingState.wallpaperUrl);

    if (alreadySyncedToday) return;

    isSyncingRef.current = true;
    try {
      const url = await fetchDailyWallpaper(isDark);
      if (!url) return;
      useAppStore.getState().setSettingState({
        wallpaperUrl: url,
        lastWallpaperDate: today,
        lastWallpaperTheme: themeKey,
      });
      if (url !== settingState.wallpaperUrl) {
        await updateSystemWallpaper(
          url,
          Boolean(settingState.setLockScreenWallpaper),
        );
      }
    } finally {
      isSyncingRef.current = false;
    }
  }, [
    settingState.dailyNewWallpaper,
    settingState.setLockScreenWallpaper,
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


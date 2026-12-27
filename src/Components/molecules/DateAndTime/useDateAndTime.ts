import {useState, useEffect, useCallback} from 'react';
import {DeviceEventEmitter, AppState as RNAppState} from 'react-native';
import NativeAppList from '@/specs/NativeAppList';
import useAppStore from '@/Store/AppStore';
import {useThemeColors} from '@/theme';

const AppList = NativeAppList;

const parseScreenTimeLimitMs = (limit: unknown): number | null => {
  const value = String(limit ?? '').trim().toLowerCase();
  if (!value || value === 'off') return null;
  if (value.endsWith('m')) {
    const mins = parseInt(value, 10);
    return Number.isFinite(mins) && mins > 0 ? mins * 60 * 1000 : null;
  }
  if (value.endsWith('h')) {
    const hours = parseInt(value, 10);
    return Number.isFinite(hours) && hours > 0 ? hours * 60 * 60 * 1000 : null;
  }
  return null;
};

export const useDateAndTime = (
  onClockFallback?: () => void,
  onCalendarFallback?: () => void,
) => {
  const [currentTime, setCurrentTime] = useState('');
  const [currentDate, setCurrentDate] = useState('');
  const [batteryLevel, setBatteryLevel] = useState<number | null>(null);
  const [isCharging, setIsCharging] = useState<boolean>(false);
  const [screenTime, setScreenTime] = useState<string>('');
  const [screenTimeMs, setScreenTimeMs] = useState<number>(0);
  const [hasUsagePermission, setHasUsagePermission] = useState<boolean>(true);
  const screenTimeEnabled = useAppStore(state => state.settingState?.screenTime);
  const clock24Hour = useAppStore(state => state.settingState?.clock24Hour);
  const screenTimeLimit = useAppStore(
    state => state.settingState?.screenTimeLimit,
  );
  const clockApp = useAppStore(state => state.settingState?.clockApp);
  const calendarApp = useAppStore(state => state.settingState?.calendarApp);
  const screenTimeApp = useAppStore(state => state.settingState?.screenTimeApp);

  const showScreenTime = Boolean(screenTimeEnabled);
  const use24Hour = clock24Hour !== false;

  const fetchScreenTime = useCallback(async () => {
    if (!showScreenTime || !AppList?.getScreenTime) return;
    try {
      const resultJson = await AppList.getScreenTime();
      const data = JSON.parse(resultJson);
      setHasUsagePermission(data.hasPermission);
      if (data.hasPermission && data.formattedTime) {
        setScreenTime(data.formattedTime);
        setScreenTimeMs(Number(data.totalTimeInForeground) || 0);
      } else {
        setScreenTime('');
        setScreenTimeMs(0);
      }
    } catch (e) {
      console.log('Error fetching screen time:', e);
    }
  }, [showScreenTime]);

  const fetchBatteryLevel = useCallback(async () => {
    try {
      if (typeof AppList?.getBatteryLevel !== 'function') return;
      const level = await AppList.getBatteryLevel();
      if (typeof level === 'number' && level >= 0 && level <= 100) {
        setBatteryLevel(prev => (prev === level ? prev : level));
      }
      if (typeof AppList?.isBatteryCharging === 'function') {
        const charging = await AppList.isBatteryCharging();
        setIsCharging(Boolean(charging));
      }
    } catch {
      // ignore native battery errors
    }
  }, []);

  useEffect(() => {
    let minuteTimeout: ReturnType<typeof setTimeout> | null = null;
    let minuteInterval: ReturnType<typeof setInterval> | null = null;
    let screenTimeInterval: ReturnType<typeof setInterval> | null = null;

    const updateTime = () => {
      const now = new Date();
      const nextTime = now
        .toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          hour12: !use24Hour,
        })
        .replace(/\b(am|pm)\b/gi, match => match.toUpperCase());
      const options: Intl.DateTimeFormatOptions = {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      };
      const nextDate = now.toLocaleDateString('en-US', options);

      setCurrentTime(prev => (prev === nextTime ? prev : nextTime));
      setCurrentDate(prev => (prev === nextDate ? prev : nextDate));
    };

    const stopTimers = () => {
      if (minuteTimeout) {
        clearTimeout(minuteTimeout);
        minuteTimeout = null;
      }
      if (minuteInterval) {
        clearInterval(minuteInterval);
        minuteInterval = null;
      }
      if (screenTimeInterval) {
        clearInterval(screenTimeInterval);
        screenTimeInterval = null;
      }
    };

    const startTimers = () => {
      stopTimers();
      updateTime();
      fetchBatteryLevel();
      if (showScreenTime) {
        fetchScreenTime();
        screenTimeInterval = setInterval(fetchScreenTime, 60000);
      }

      // Align to the exact next minute boundary instead of polling every 1s
      const now = new Date();
      const msToNextMinute =
        (60 - now.getSeconds()) * 1000 - now.getMilliseconds() + 50;
      minuteTimeout = setTimeout(() => {
        updateTime();
        minuteInterval = setInterval(updateTime, 60000);
      }, msToNextMinute);
    };

    if (RNAppState.currentState === 'active') {
      startTimers();
    } else {
      updateTime();
    }

    const subscription = RNAppState.addEventListener('change', nextState => {
      if (nextState === 'active') {
        startTimers();
      } else {
        stopTimers();
      }
    });

    const batterySub = DeviceEventEmitter.addListener(
      'onBatteryStateChanged',
      (event?: {level?: number; isCharging?: boolean}) => {
        if (
          typeof event?.level === 'number' &&
          event.level >= 0 &&
          event.level <= 100
        ) {
          setBatteryLevel(prev => (prev === event.level ? prev : event.level!));
        }
        if (typeof event?.isCharging === 'boolean') {
          setIsCharging(event.isCharging);
        }
      },
    );

    return () => {
      stopTimers();
      subscription.remove();
      batterySub.remove();
    };
  }, [fetchBatteryLevel, fetchScreenTime, showScreenTime, use24Hour]);

  const openScreenTime = useCallback(() => {
    const customApp = String(screenTimeApp || '');
    if (customApp) {
      AppList?.launchApp?.(customApp);
      return;
    }
    AppList?.openDigitalWellbeingOrUsageSettings();
  }, [screenTimeApp]);

  const launchApp = useCallback((packageName: string) => {
    AppList?.launchApp?.(packageName);
  }, []);

  const openClock = useCallback(async () => {
    const customClock = String(clockApp || '');
    if (customClock) {
      AppList?.launchApp?.(customClock);
      return;
    }
    try {
      if (AppList?.openClock) {
        const opened = await Promise.resolve(AppList?.openClock());
        if (opened === false) {
          onClockFallback?.();
        }
      } else {
        AppList?.launchApp?.('com.google.android.deskclock');
      }
    } catch {
      onClockFallback?.();
    }
  }, [clockApp, onClockFallback]);

  const openCalendar = useCallback(async () => {
    const customCalendar = String(calendarApp || '');
    if (customCalendar) {
      AppList?.launchApp?.(customCalendar);
      return;
    }
    try {
      if (AppList?.openCalendar) {
        const opened = await Promise.resolve(AppList?.openCalendar());
        if (opened === false) {
          onCalendarFallback?.();
        }
      } else {
        AppList?.launchApp?.('com.google.android.calendar');
      }
    } catch {
      onCalendarFallback?.();
    }
  }, [calendarApp, onCalendarFallback]);

  const colors = useThemeColors();
  const textColor = colors.textOnWallpaper;
  const limitMs = parseScreenTimeLimitMs(screenTimeLimit);
  const screenTimeLimitLabel =
    limitMs !== null ? String(screenTimeLimit) : '';
  const isOverLimit = limitMs !== null && screenTimeMs >= limitMs;
  const isNearLimit =
    limitMs !== null && !isOverLimit && screenTimeMs >= limitMs * 0.8;
  const screenTimeColor = isOverLimit
    ? colors.dangerText
    : isNearLimit
      ? colors.warningText
      : textColor;

  return {
    currentTime,
    currentDate,
    batteryLevel,
    isCharging,
    screenTime,
    screenTimeLimitLabel,
    isOverLimit,
    screenTimeColor,
    showScreenTime,
    hasUsagePermission,
    textColor,
    launchApp,
    openClock,
    openCalendar,
    openScreenTime,
  };
};


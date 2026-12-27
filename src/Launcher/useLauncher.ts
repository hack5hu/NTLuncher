import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  AppState,
  Keyboard,
  NativeEventEmitter,
} from 'react-native';
import NativeAppList from '@/specs/NativeAppList';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {SettingKey} from '@/Constants/ConstantVar';
import useAppStore from '@/Store/AppStore';
import {AppItemProps} from '@/Type';
import {syncInstalledApps} from '@/helper/appListSyncHelper';
import {authenticateHiddenApps} from '@/helper/gestureHelper';
import {
  getAlignmentStyle,
  resolveHorizontalAlignment,
} from '@/helper/getAlignmentStyle';
import {responsiveHeight} from '@/theme';
import {useDailyWallpaperSync} from './useDailyWallpaperSync';
import {useLauncherGestures} from './useLauncherGestures';

const AppList = NativeAppList;

export const useLauncher = () => {
  const insets = useSafeAreaInsets();
  const {homeApps, setHomeApp, settingState, isAppListVisible, setAppListVisible} =
    useAppStore();

  const [isLauncherAppModalVisible, setIsLauncherAppModalVisible] = useState(false);
  const [isSettingsModalVisible, setSettingsModalVisible] = useState(false);
  const [replaceAppIndex, setReplaceAppIndex] = useState<number | null>(null);
  const [gesturePickKey, setGesturePickKey] = useState<string | null>(null);
  const [directPickKey, setDirectPickKey] = useState<string | null>(null);
  const [openHiddenOnLaunch, setOpenHiddenOnLaunch] = useState(false);

  const isUnlockingHiddenRef = useRef(false);
  const lastTapRef = useRef(0);
  const isModalOpenRef = useRef(false);
  isModalOpenRef.current = isLauncherAppModalVisible || isSettingsModalVisible;

  useDailyWallpaperSync();

  useEffect(() => {
    if ((useAppStore.getState().apps || []).length === 0) syncInstalledApps();
    if (!AppList?.addListener) return;
    const emitter = new NativeEventEmitter(AppList);
    const pkgSub = emitter.addListener(
      'onPackageChanged',
      (event?: {action?: string; packageName?: string}) =>
        syncInstalledApps(event?.action === 'added' ? event.packageName : undefined),
    );
    const homeSub = emitter.addListener('onHomeButtonPressed', () => {
      Keyboard.dismiss();
      setIsLauncherAppModalVisible(false);
      setAppListVisible(false);
      setSettingsModalVisible(false);
      setReplaceAppIndex(null);
      setGesturePickKey(null);
      setDirectPickKey(null);
      setOpenHiddenOnLaunch(false);
    });
    return () => {
      pkgSub.remove();
      homeSub.remove();
    };
  }, [setAppListVisible]);

  useEffect(() => {
    setAppListVisible(isLauncherAppModalVisible);
  }, [isLauncherAppModalVisible, setAppListVisible]);

  useEffect(() => {
    const syncDefaultLauncher = async () => {
      try {
        if (typeof AppList?.isDefaultLauncher === 'function') {
          const isDefault = await AppList.isDefaultLauncher();
          useAppStore
            .getState()
            .setSettingState({[SettingKey.IS_DEFAULT_LAUNCHER]: Boolean(isDefault)});
        }
      } catch {
        // ignore native check errors
      }
    };
    syncDefaultLauncher();
    const appStateSub = AppState.addEventListener('change', nextState => {
      if (nextState === 'active') {
        syncDefaultLauncher();
      }
    });
    return () => appStateSub.remove();
  }, []);

  useEffect(() => {
    if (!settingState.notificationDots) {
      useAppStore.getState().setNotificationPackages([]);
      return;
    }
    const syncNotifications = async () => {
      try {
        if (typeof AppList?.getActiveNotificationPackages !== 'function') return;
        const json = await AppList.getActiveNotificationPackages();
        const parsed = JSON.parse(json || '[]');
        if (Array.isArray(parsed)) {
          useAppStore.getState().setNotificationPackages(parsed);
        }
      } catch {
        // ignore parse/native errors
      }
    };
    syncNotifications();
    const eventSub = AppList?.addListener
      ? new NativeEventEmitter(AppList).addListener(
          'onNotificationsChanged',
          (json?: unknown) => {
            try {
              const parsed = JSON.parse(typeof json === 'string' ? json : '[]');
              if (Array.isArray(parsed)) {
                useAppStore.getState().setNotificationPackages(parsed);
              }
            } catch {
              // ignore parse errors
            }
          },
        )
      : null;
    const appStateSub = AppState.addEventListener('change', nextState => {
      if (nextState === 'active') {
        syncNotifications();
      }
    });
    return () => {
      eventSub?.remove();
      appStateSub.remove();
    };
  }, [settingState.notificationDots]);

  useEffect(() => {
    AppList?.setPortraitLock?.(settingState.lockPortrait !== false);
  }, [settingState.lockPortrait]);

  const handleHomeBackgroundPress = useCallback(() => {
    if (!settingState.doubleTapToLock) return;
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      lastTapRef.current = 0;
      AppList?.lockScreen?.();
    } else {
      lastTapRef.current = now;
    }
  }, [settingState.doubleTapToLock]);

  const launchApp = useCallback((item: AppItemProps) => {
    if (!item?.packageName) return;
    Keyboard.dismiss();
    if (item.isNew) useAppStore.getState().clearNewAppFlag(item.packageName);
    if (item.isWorkApp && AppList?.launchAppForProfile) {
      AppList.launchAppForProfile(item.packageName, true);
    } else {
      AppList?.launchApp(item.packageName);
    }
  }, []);

  const toggleModal = useCallback(
    (open: boolean) => {
      Keyboard.dismiss();
      setIsLauncherAppModalVisible(open);
      setAppListVisible(open);
    },
    [setAppListVisible],
  );

  const unlockHiddenFromHome = useCallback(async () => {
    if (isUnlockingHiddenRef.current || isModalOpenRef.current) return;
    isUnlockingHiddenRef.current = true;
    try {
      const verified = await authenticateHiddenApps();
      if (verified) {
        setOpenHiddenOnLaunch(true);
        toggleModal(true);
      }
    } finally {
      isUnlockingHiddenRef.current = false;
    }
  }, [toggleModal]);

  const panResponder = useLauncherGestures({
    settingState,
    isModalOpenRef,
    toggleModal,
    launchApp,
    unlockHiddenFromHome,
  });

  const selectAppForHome = useCallback(
    (index: number) => {
      if (settingState.lockHomeApps) {
        const target = homeApps[index];
        if (target?.packageName) {
          if (target.isWorkApp && AppList?.openAppSettingsForProfile) {
            AppList.openAppSettingsForProfile(target.packageName, true);
          } else {
            AppList?.openAppSettings?.(target.packageName);
          }
        }
        return;
      }
      setReplaceAppIndex(index);
      toggleModal(true);
    },
    [homeApps, settingState.lockHomeApps, toggleModal],
  );

  const replaceAppHome = useCallback(
    (item: AppItemProps) => {
      if (replaceAppIndex === null) return;
      const updatedApps = [...homeApps];
      updatedApps[replaceAppIndex] = {...item};
      setHomeApp(updatedApps);
      setReplaceAppIndex(null);
      toggleModal(false);
    },
    [homeApps, replaceAppIndex, setHomeApp, toggleModal],
  );

  const openSettings = useCallback(() => setSettingsModalVisible(true), []);
  const closeSettings = useCallback(() => setSettingsModalVisible(false), []);
  const openDefaultLauncherSettings = useCallback(
    () => AppList?.openDefaultLauncherSettings?.(),
    [],
  );

  const openGestureAppPicker = useCallback(
    (key: string) => {
      setGesturePickKey(key);
      setSettingsModalVisible(false);
      toggleModal(true);
    },
    [toggleModal],
  );

  const openDirectAppPicker = useCallback(
    (key: SettingKey.CALENDAR_APP | SettingKey.CLOCK_APP | SettingKey.SCREEN_TIME_APP) => {
      setDirectPickKey(key);
      toggleModal(true);
    },
    [toggleModal],
  );

  const handleModalAppSelect = useCallback(
    (item: AppItemProps) => {
      if (gesturePickKey && item?.packageName) {
        useAppStore
          .getState()
          .setSettingState({[gesturePickKey]: item.packageName});
        setGesturePickKey(null);
        toggleModal(false);
        setSettingsModalVisible(true);
        return;
      }
      if (directPickKey && item?.packageName) {
        useAppStore
          .getState()
          .setSettingState({[directPickKey]: item.packageName});
        setDirectPickKey(null);
        toggleModal(false);
        return;
      }
      if (replaceAppIndex !== null) return replaceAppHome(item);
      launchApp(item);
      toggleModal(false);
    },
    [
      gesturePickKey,
      directPickKey,
      replaceAppIndex,
      replaceAppHome,
      launchApp,
      toggleModal,
    ],
  );

  const handleCloseAppModal = useCallback(() => {
    toggleModal(false);
    setOpenHiddenOnLaunch(false);
    setReplaceAppIndex(null);
    setDirectPickKey(null);
    if (gesturePickKey) {
      setGesturePickKey(null);
      setSettingsModalVisible(true);
    }
  }, [gesturePickKey, toggleModal]);

  const alignmentStyle = useMemo(
    () =>
      getAlignmentStyle(
        settingState.appAlignmentHorizontal,
        settingState.appAlignmentVertical,
        insets,
      ),
    [settingState.appAlignmentHorizontal, settingState.appAlignmentVertical, insets],
  );

  const visibleHomeApps = useMemo(
    () => homeApps.slice(0, Number(settingState?.appsOnHomeScreen) || 6),
    [homeApps, settingState.appsOnHomeScreen],
  );

  const dismissDefaultLauncherPrompt = useCallback(() => {
    useAppStore.getState().setSettingState({hideDefaultLauncherPrompt: true});
  }, []);

  const dateTimeAlignment = useMemo(
    () => ({
      alignSelf: resolveHorizontalAlignment(settingState.appAlignmentHorizontal).alignSelf,
      top: settingState.statusBarOnTop
        ? (insets.top || responsiveHeight(28)) + responsiveHeight(8)
        : insets.top + responsiveHeight(16),
    }),
    [
      settingState.appAlignmentHorizontal,
      settingState.statusBarOnTop,
      insets.top,
    ],
  );

  return {
    insets, homeApps, visibleHomeApps, settingState, isAppListVisible,
    isLauncherAppModalVisible, isSettingsModalVisible, replaceAppIndex,
    gesturePickKey, directPickKey, openHiddenOnLaunch, panResponder, alignmentStyle,
    dateTimeAlignment, launchApp, toggleModal, selectAppForHome,
    replaceAppHome, openSettings, closeSettings, openDefaultLauncherSettings, openGestureAppPicker,
    openDirectAppPicker, handleModalAppSelect, handleCloseAppModal, handleHomeBackgroundPress,
    dismissDefaultLauncherPrompt,
    setSettingsModalVisible, setIsLauncherAppModalVisible,
  };
};

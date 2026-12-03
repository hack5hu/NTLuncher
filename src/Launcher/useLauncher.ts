import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Keyboard, NativeEventEmitter, NativeModules} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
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

const {AppList} = NativeModules;

export const useLauncher = () => {
  const insets = useSafeAreaInsets();
  const {homeApps, setHomeApp, settingState, isAppListVisible, setAppListVisible} =
    useAppStore();

  const [isLauncherAppModalVisible, setIsLauncherAppModalVisible] = useState(false);
  const [isSettingsModalVisible, setSettingsModalVisible] = useState(false);
  const [replaceAppIndex, setReplaceAppIndex] = useState<number | null>(null);
  const [gesturePickKey, setGesturePickKey] = useState<string | null>(null);
  const [openHiddenOnLaunch, setOpenHiddenOnLaunch] = useState(false);

  const isUnlockingHiddenRef = useRef(false);
  const lastTapRef = useRef(0);
  const isModalOpenRef = useRef(false);
  isModalOpenRef.current = isLauncherAppModalVisible || isSettingsModalVisible;

  useDailyWallpaperSync();

  useEffect(() => {
    if ((useAppStore.getState().apps || []).length === 0) syncInstalledApps();
    if (!AppList?.addListener) return;
    const sub = new NativeEventEmitter(AppList).addListener(
      'onPackageChanged',
      (event?: {action?: string; packageName?: string}) =>
        syncInstalledApps(event?.action === 'added' ? event.packageName : undefined),
    );
    return () => sub.remove();
  }, []);

  useEffect(() => {
    setAppListVisible(isLauncherAppModalVisible);
  }, [isLauncherAppModalVisible, setAppListVisible]);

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
    if (item.isNew) useAppStore.getState().clearNewAppFlag(item.packageName);
    AppList.launchApp(item.packageName);
  }, []);

  const toggleModal = useCallback(
    (open: boolean) => {
      setIsLauncherAppModalVisible(open);
      setAppListVisible(open);
      if (open) Keyboard.dismiss();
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
      if (settingState.lockHomeApps) return;
      setReplaceAppIndex(index);
      toggleModal(true);
    },
    [settingState.lockHomeApps, toggleModal],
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

  const openGestureAppPicker = useCallback(
    (key: string) => {
      setGesturePickKey(key);
      setSettingsModalVisible(false);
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
      if (replaceAppIndex !== null) return replaceAppHome(item);
      launchApp(item);
    },
    [gesturePickKey, replaceAppIndex, replaceAppHome, launchApp, toggleModal],
  );

  const handleCloseAppModal = useCallback(() => {
    toggleModal(false);
    setOpenHiddenOnLaunch(false);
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

  const dateTimeAlignment = useMemo(
    () => ({
      alignSelf: resolveHorizontalAlignment(settingState.appAlignmentHorizontal).alignSelf,
      top: insets.top ? insets.top + responsiveHeight(8) : responsiveHeight(36),
    }),
    [settingState.appAlignmentHorizontal, insets.top],
  );

  return {
    insets, homeApps, visibleHomeApps, settingState, isAppListVisible,
    isLauncherAppModalVisible, isSettingsModalVisible, replaceAppIndex,
    gesturePickKey, openHiddenOnLaunch, panResponder, alignmentStyle,
    dateTimeAlignment, launchApp, toggleModal, selectAppForHome,
    replaceAppHome, openSettings, closeSettings, openGestureAppPicker,
    handleModalAppSelect, handleCloseAppModal, handleHomeBackgroundPress,
    setSettingsModalVisible, setIsLauncherAppModalVisible,
  };
};

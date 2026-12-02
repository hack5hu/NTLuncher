import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Keyboard, NativeModules} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import useAppStore from '../Store/AppStore';
import {AppItemProps} from '../Type';
import {
  getAlignmentStyle,
  resolveHorizontalAlignment,
} from '../helper/getAlignmentStyle';
import {useDailyWallpaperSync} from './useDailyWallpaperSync';
import {useLauncherGestures} from './useLauncherGestures';

const {AppList} = NativeModules;

export const useLauncher = () => {
  const insets = useSafeAreaInsets();
  const {
    homeApps,
    setHomeApp,
    settingState,
    isAppListVisible,
    setAppListVisible,
  } = useAppStore();

  const [isLauncherAppModalVisible, setIsLauncherAppModalVisible] =
    useState(false);
  const [isSettingsModalVisible, setSettingsModalVisible] = useState(false);
  const [replaceAppIndex, setReplaceAppIndex] = useState<number | null>(null);
  const [gesturePickKey, setGesturePickKey] = useState<string | null>(null);
  const [openHiddenOnLaunch, setOpenHiddenOnLaunch] = useState<boolean>(false);
  const isUnlockingHiddenHomeRef = useRef<boolean>(false);
  const lastTapRef = useRef<number>(0);

  useDailyWallpaperSync();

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

  const isModalOpenRef = useRef(false);
  isModalOpenRef.current = isLauncherAppModalVisible || isSettingsModalVisible;

  const unlockHiddenFromHome = useCallback(async () => {
    if (isUnlockingHiddenHomeRef.current || isModalOpenRef.current) return;
    isUnlockingHiddenHomeRef.current = true;
    try {
      const authFn = AppList?.authenticateUser;
      const verified = authFn
        ? await authFn('Hidden Apps', 'Unlock to view hidden apps')
        : true;
      if (verified) {
        setOpenHiddenOnLaunch(true);
        toggleModal(true);
      }
    } catch {
      // Ignore canceled auth
    } finally {
      isUnlockingHiddenHomeRef.current = false;
    }
  }, [toggleModal]);

  const panResponder = useLauncherGestures({
    isModalOpenRef,
    settingState,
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
        useAppStore.getState().setSettingState({[gesturePickKey]: item.packageName});
        setGesturePickKey(null);
        toggleModal(false);
        setSettingsModalVisible(true);
        return;
      }
      if (replaceAppIndex !== null) {
        replaceAppHome(item);
        return;
      }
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
    () => getAlignmentStyle(settingState.appAlignmentHorizontal, settingState.appAlignmentVertical, insets),
    [settingState.appAlignmentHorizontal, settingState.appAlignmentVertical, insets],
  );

  const visibleHomeApps = useMemo(() => {
    const count = Number(settingState?.appsOnHomeScreen) || 6;
    return homeApps.slice(0, count);
  }, [homeApps, settingState.appsOnHomeScreen]);

  const dateTimeAlignment = useMemo(
    () => ({
      alignSelf: resolveHorizontalAlignment(settingState.appAlignmentHorizontal).alignSelf,
      top: insets.top ? insets.top + 8 : 36,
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

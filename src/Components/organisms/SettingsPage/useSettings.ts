import NativeAppList from '@/specs/NativeAppList';
import {updateSystemWallpaper} from '@/helper/wallpaperHelper';
import {useState, useEffect, useCallback, useRef} from 'react';
import {Alert, AppState} from 'react-native';
import useAppStore from '@/Store/AppStore';
import {AppLanguage, translate} from '@/localization';
import {
  SettingKey,
  SCREEN_TIME_LIMIT_OPTIONS,
  TEXT_SIZE_RANGE,
  APPS_ON_HOME_RANGE,
  ThemeMode,
  DateTimeVisibility,
  AppAlignmentHorizontal,
  AppAlignmentVertical,
} from '@/Constants/ConstantVar';

export const useSettings = (visible: boolean) => {
  const {settingState, setSettingState} = useAppStore();
  const [activePickerKey, setActivePickerKey] = useState<SettingKey | null>(null);
  const [iconPacks, setIconPacks] = useState<string[]>(['Default']);
  const pendingNotifEnableRef = useRef(false);

  const syncDefaultLauncherStatus = useCallback(async () => {
    try {
      if (typeof NativeAppList?.isDefaultLauncher === 'function') {
        const isDefault = await NativeAppList.isDefaultLauncher();
        setSettingState({[SettingKey.IS_DEFAULT_LAUNCHER]: Boolean(isDefault)});
      }
    } catch {
      // ignore native check errors
    }
  }, [setSettingState]);

  useEffect(() => {
    const fetchPacks = async () => {
      try {
        const packsJson = await NativeAppList?.getIconPacks?.();
        const packs = packsJson ? JSON.parse(packsJson) : [];
        setIconPacks(['Default', ...packs.map((p: {label: string}) => p.label)]);
      } catch (e) {
        console.log('Error fetching icon packs', e);
      }
    };
    if (visible) {
      fetchPacks();
      syncDefaultLauncherStatus();
    }
  }, [visible, syncDefaultLauncherStatus]);

  const syncNotificationAccessStatus = useCallback(async () => {
    try {
      if (typeof NativeAppList?.isNotificationAccessGranted !== 'function') {
        return;
      }
      const granted = await NativeAppList.isNotificationAccessGranted();
      if (granted && pendingNotifEnableRef.current) {
        pendingNotifEnableRef.current = false;
        setSettingState({[SettingKey.NOTIFICATION_DOTS]: true});
      } else if (!granted && useAppStore.getState().settingState.notificationDots) {
        setSettingState({[SettingKey.NOTIFICATION_DOTS]: false});
      }
    } catch {
      // ignore native check errors
    }
  }, [setSettingState]);

  useEffect(() => {
    if (!visible) return;
    const sub = AppState.addEventListener('change', nextState => {
      if (nextState === 'active') {
        syncDefaultLauncherStatus();
        syncNotificationAccessStatus();
      }
    });
    return () => sub.remove();
  }, [visible, syncDefaultLauncherStatus, syncNotificationAccessStatus]);

  const getPickerValues = useCallback(
    (key: SettingKey): (string | number)[] => {
      switch (key) {
        case SettingKey.APPS_ON_HOME_SCREEN:
          return APPS_ON_HOME_RANGE.VALUES;
        case SettingKey.TEXT_SIZE:
          return TEXT_SIZE_RANGE.VALUES;
        case SettingKey.SHOW_DATE_TIME:
          return Object.values(DateTimeVisibility);
        case SettingKey.THEME_MODE:
          return Object.values(ThemeMode);
        case SettingKey.LANGUAGE:
          return Object.values(AppLanguage);
        case SettingKey.APP_ALIGNMENT_HORIZONTAL:
        case SettingKey.MODAL_ALIGNMENT_HORIZONTAL:
          return Object.values(AppAlignmentHorizontal);
        case SettingKey.APP_ALIGNMENT_VERTICAL:
          return Object.values(AppAlignmentVertical);
        case SettingKey.ICON_PACK:
          return iconPacks;
        case SettingKey.SCREEN_TIME_LIMIT:
          return [...SCREEN_TIME_LIMIT_OPTIONS];
        default:
          return [];
      }
    },
    [iconPacks],
  );

  const handleChange = useCallback(
    (key: SettingKey, value: boolean | string | number) => {
      if (key === SettingKey.IS_DEFAULT_LAUNCHER) {
        NativeAppList?.openDefaultLauncherSettings?.();
        return;
      }
      if (key === SettingKey.DOUBLE_TAP_TO_LOCK && value === true) {
        const lang = useAppStore.getState().settingState.language as AppLanguage;
        Alert.alert(
          translate(lang, 'accessibilityPermissionTitle'),
          translate(lang, 'accessibilityPermissionDesc'),
          [
            {text: translate(lang, 'notNow'), style: 'cancel'},
            {
              text: translate(lang, 'accept'),
              onPress: () => {
                setSettingState({[SettingKey.DOUBLE_TAP_TO_LOCK]: true});
                NativeAppList?.lockScreen?.();
              },
            },
          ],
        );
        return;
      }
      if (key === SettingKey.NOTIFICATION_DOTS) {
        if (value === true) {
          if (typeof NativeAppList?.isNotificationAccessGranted === 'function') {
            NativeAppList.isNotificationAccessGranted()
              .then((granted: boolean) => {
                if (granted) {
                  setSettingState({[SettingKey.NOTIFICATION_DOTS]: true});
                } else {
                  pendingNotifEnableRef.current = true;
                  NativeAppList?.openNotificationAccessSettings?.();
                }
              })
              .catch(() => {
                pendingNotifEnableRef.current = true;
                NativeAppList?.openNotificationAccessSettings?.();
              });
            return;
          }
        } else {
          pendingNotifEnableRef.current = false;
        }
      }
      if (key === SettingKey.SET_LOCK_SCREEN_WALLPAPER && value === true && settingState.wallpaperUrl) {
        updateSystemWallpaper(String(settingState.wallpaperUrl), true);
      }
      if (key === SettingKey.DAILY_NEW_WALLPAPER && value === true) {
        setSettingState({[key]: value, lastWallpaperDate: ''});
      } else {
        setSettingState({[key]: value});
      }
      setActivePickerKey(null);
    },
    [settingState.wallpaperUrl, setSettingState],
  );

  return {
    settingState,
    setSettingState,
    activePickerKey,
    setActivePickerKey,
    getPickerValues,
    handleChange,
  };
};

import {Alert} from 'react-native';
import NativeAppList from '@/specs/NativeAppList';
import {SettingKey, SettingOptionType} from '@/Constants/ConstantVar';
import useAppStore from '@/Store/AppStore';
import {refreshAndApplyWallpaper} from '@/helper/wallpaperHelper';
import {checkForAppUpdate} from '@/helper/updateHelper';
import {AppLanguage, LocaleKey, translate} from '@/localization';
import {isDarkThemeMode} from '@/theme';

export interface SettingOption {
  titleKey: LocaleKey;
  subtitleKey?: LocaleKey;
  key: SettingKey;
  type: SettingOptionType;
  actionLabelKey?: LocaleKey;
  onPressAction?: () => void | Promise<unknown>;
}

export interface SettingsSection {
  titleKey: LocaleKey;
  options: SettingOption[];
}

const SWIPE_GESTURE_OPTIONS: Array<{titleKey: LocaleKey; key: SettingKey}> = [
  {titleKey: 'swipeUp', key: SettingKey.SWIPE_UP},
  {titleKey: 'swipeDown', key: SettingKey.SWIPE_DOWN},
  {titleKey: 'swipeLeft', key: SettingKey.SWIPE_LEFT},
  {titleKey: 'swipeRight', key: SettingKey.SWIPE_RIGHT},
];

const refreshWallpaperNow = async () => {
  const {settingState, setSettingState} = useAppStore.getState();
  await refreshAndApplyWallpaper(
    isDarkThemeMode(settingState.themeMode),
    String(settingState.wallpaperUrl || ''),
    setSettingState,
    Boolean(settingState.setLockScreenWallpaper),
  );
};

const requestUsagePermissionIfNeeded = async () => {
  try {
    const res = await NativeAppList?.getScreenTime?.();
    const parsed = res ? JSON.parse(res) : null;
    if (!parsed?.hasPermission) {
      NativeAppList?.openDigitalWellbeingOrUsageSettings?.();
    }
  } catch {
    NativeAppList?.openDigitalWellbeingOrUsageSettings?.();
  }
};

export const getSettingsSections = (): SettingsSection[] => [
  {
    titleKey: 'sectionLauncher',
    options: [
      {
        titleKey: 'setDefaultLauncher',
        subtitleKey: 'setDefaultLauncherSub',
        key: SettingKey.IS_DEFAULT_LAUNCHER,
        type: SettingOptionType.TOGGLE,
      },
      {
        titleKey: 'lockPortrait',
        subtitleKey: 'lockPortraitSub',
        key: SettingKey.LOCK_PORTRAIT,
        type: SettingOptionType.TOGGLE,
      },
      {
        titleKey: 'language',
        key: SettingKey.LANGUAGE,
        type: SettingOptionType.PICKER,
      },
      {
        titleKey: 'checkForUpdates',
        subtitleKey: 'checkForUpdatesSub',
        key: SettingKey.CHECK_UPDATES,
        type: SettingOptionType.ACTION,
        actionLabelKey: 'check',
        onPressAction: () => checkForAppUpdate(),
      },
    ],
  },
  {
    titleKey: 'sectionHomeScreen',
    options: [
      {titleKey: 'appsOnHome', key: SettingKey.APPS_ON_HOME_SCREEN, type: SettingOptionType.PICKER},
      {titleKey: 'appAlignH', key: SettingKey.APP_ALIGNMENT_HORIZONTAL, type: SettingOptionType.PICKER},
      {titleKey: 'appAlignV', key: SettingKey.APP_ALIGNMENT_VERTICAL, type: SettingOptionType.PICKER},
      {
        titleKey: 'lockHomeApps',
        subtitleKey: 'lockHomeAppsSub',
        key: SettingKey.LOCK_HOME_APPS,
        type: SettingOptionType.TOGGLE,
      },
      {
        titleKey: 'notificationDots',
        subtitleKey: 'notificationDotsSub',
        key: SettingKey.NOTIFICATION_DOTS,
        type: SettingOptionType.TOGGLE,
      },
    ],
  },
  {
    titleKey: 'sectionClockWellbeing',
    options: [
      {titleKey: 'showDateTime', key: SettingKey.SHOW_DATE_TIME, type: SettingOptionType.PICKER},
      {titleKey: 'clock24Hour', key: SettingKey.CLOCK_24_HOUR, type: SettingOptionType.TOGGLE},
      {
        titleKey: 'screenTime',
        subtitleKey: 'screenTimeSub',
        key: SettingKey.SCREEN_TIME,
        type: SettingOptionType.TOGGLE,
        onPressAction: requestUsagePermissionIfNeeded,
      },
      {
        titleKey: 'screenTimeLimit',
        subtitleKey: 'screenTimeLimitSub',
        key: SettingKey.SCREEN_TIME_LIMIT,
        type: SettingOptionType.PICKER,
      },
    ],
  },
  {
    titleKey: 'sectionDrawerSearch',
    options: [
      {titleKey: 'autoShowKeyboard', key: SettingKey.AUTO_SHOW_KEYBOARD, type: SettingOptionType.TOGGLE},
      {titleKey: 'autoLaunchSearch', key: SettingKey.AUTO_LAUNCH_SEARCH, type: SettingOptionType.TOGGLE},
      {titleKey: 'drawerAlignH', key: SettingKey.MODAL_ALIGNMENT_HORIZONTAL, type: SettingOptionType.PICKER},
      {titleKey: 'textSize', key: SettingKey.TEXT_SIZE, type: SettingOptionType.PICKER},
      {
        titleKey: 'iconPack',
        subtitleKey: 'iconPackSub',
        key: SettingKey.ICON_PACK,
        type: SettingOptionType.PICKER,
      },
    ],
  },
  {
    titleKey: 'sectionWallpaperTheme',
    options: [
      {titleKey: 'themeMode', key: SettingKey.THEME_MODE, type: SettingOptionType.PICKER},
      {titleKey: 'dailyWallpaper', key: SettingKey.DAILY_NEW_WALLPAPER, type: SettingOptionType.TOGGLE},
      {titleKey: 'setLockScreenWallpaper', key: SettingKey.SET_LOCK_SCREEN_WALLPAPER, type: SettingOptionType.TOGGLE},
      {titleKey: 'dimWallpaper', key: SettingKey.DIM_WALLPAPER, type: SettingOptionType.TOGGLE},
      {
        titleKey: 'changeWallpaperNow',
        key: SettingKey.WALLPAPER_URL,
        type: SettingOptionType.ACTION,
        actionLabelKey: 'refresh',
        onPressAction: refreshWallpaperNow,
      },
      {titleKey: 'statusBarOnTop', key: SettingKey.STATUS_BAR_ON_TOP, type: SettingOptionType.TOGGLE},
    ],
  },
  {
    titleKey: 'sectionGestures',
    options: [
      {
        titleKey: 'doubleTapLock',
        subtitleKey: 'doubleTapLockSub',
        key: SettingKey.DOUBLE_TAP_TO_LOCK,
        type: SettingOptionType.TOGGLE,
        onPressAction: () => {
          const lang = useAppStore.getState().settingState.language as AppLanguage;
          Alert.alert(
            translate(lang, 'accessibilityPermissionTitle'),
            translate(lang, 'accessibilityPermissionDesc'),
            [
              {text: translate(lang, 'notNow'), style: 'cancel'},
              {
                text: translate(lang, 'accept'),
                onPress: () => {
                  NativeAppList?.lockScreen?.();
                },
              },
            ],
          );
        },
      },
      ...SWIPE_GESTURE_OPTIONS.map(opt => ({
        ...opt,
        type: SettingOptionType.SELECTOR,
      })),
      {titleKey: 'swipeLeftEnabled', key: SettingKey.SWIPE_LEFT_ENABLED, type: SettingOptionType.TOGGLE},
      {titleKey: 'swipeRightEnabled', key: SettingKey.SWIPE_RIGHT_ENABLED, type: SettingOptionType.TOGGLE},
    ],
  },
];

import {AppLanguage} from '@/localization/types';

export const TEXT_SIZE_RANGE = {
  MIN: 12,
  MAX: 24,
  VALUES: Array.from({length: 11}, (_, i) => i + 12),
} as const;

export const APPS_ON_HOME_RANGE = {
  MIN: 1,
  MAX: 8,
  VALUES: Array.from({length: 8}, (_, i) => i + 1),
} as const;

export enum ToggleOption {
  YES = 'Yes',
  NO = 'No',
}

export enum ThemeMode {
  LIGHT = 'Light',
  DARK = 'Dark',
  AMOLED = 'Amoled',
}

export enum DateTimeVisibility {
  ON = 'On',
  DATE_ONLY = 'DateOnly',
  OFF = 'Off',
}

export enum WallpaperThemeKey {
  DARK = 'dark',
  LIGHT = 'light',
}

export enum AppAlignmentHorizontal {
  LEFT = 'Left',
  CENTER = 'Center',
  RIGHT = 'Right',
}

export enum AppAlignmentVertical {
  TOP = 'Top',
  CENTER = 'Center',
  BOTTOM = 'Bottom',
}

export enum SettingOptionType {
  TOGGLE = 'toggle',
  TEXT = 'text',
  NUMBER = 'number',
  PICKER = 'picker',
  SELECTOR = 'selector',
  ACTION = 'action',
}

export enum GestureActionTarget {
  APP_DRAWER = 'AppDrawer',
  NOTIFICATIONS = 'Notifications',
  ANDROID_SETTINGS = 'com.android.settings',
  PLAY_STORE = 'com.android.vending',
}

export enum ActionStatus {
  REFRESHING = 'Refreshing...',
  UPDATED = 'Updated',
  FAILED = 'Failed',
}

export const SCREEN_TIME_LIMIT_OPTIONS = [
  'Off',
  '30m',
  '1h',
  '2h',
  '3h',
  '4h',
  '5h',
  '6h',
] as const;

export enum SettingKey {
  IS_DEFAULT_LAUNCHER = 'isDefaultLauncher',
  CHECK_UPDATES = 'checkUpdates',
  APPS_ON_HOME_SCREEN = 'appsOnHomeScreen',
  SHOW_DATE_TIME = 'showDateTime',
  APP_ALIGNMENT_HORIZONTAL = 'appAlignmentHorizontal',
  APP_ALIGNMENT_VERTICAL = 'appAlignmentVertical',
  MODAL_ALIGNMENT_HORIZONTAL = 'modalAlignmentHorizontal',
  SCREEN_TIME = 'screenTime',
  SCREEN_TIME_LIMIT = 'screenTimeLimit',
  AUTO_SHOW_KEYBOARD = 'autoShowKeyboard',
  AUTO_LAUNCH_SEARCH = 'autoLaunchSearch',
  DAILY_NEW_WALLPAPER = 'dailyNewWallpaper',
  SET_LOCK_SCREEN_WALLPAPER = 'setLockScreenWallpaper',
  STATUS_BAR_ON_TOP = 'statusBarOnTop',
  THEME_MODE = 'themeMode',
  LANGUAGE = 'language',
  TEXT_SIZE = 'textSize',
  SWIPE_UP = 'swipeUp',
  SWIPE_DOWN = 'swipeDown',
  SWIPE_LEFT = 'swipeLeft',
  SWIPE_RIGHT = 'swipeRight',
  SWIPE_LEFT_ENABLED = 'swipeLeftEnabled',
  SWIPE_RIGHT_ENABLED = 'swipeRightEnabled',
  ICON_PACK = 'iconPack',
  WALLPAPER_URL = 'wallpaperUrl',
  LAST_WALLPAPER_DATE = 'lastWallpaperDate',
  LAST_WALLPAPER_THEME = 'lastWallpaperTheme',
  CLOCK_24_HOUR = 'clock24Hour',
  CLOCK_APP = 'clockApp',
  CALENDAR_APP = 'calendarApp',
  SCREEN_TIME_APP = 'screenTimeApp',
  HIDE_DEFAULT_LAUNCHER_PROMPT = 'hideDefaultLauncherPrompt',
  LOCK_HOME_APPS = 'lockHomeApps',
  NOTIFICATION_DOTS = 'notificationDots',
  DOUBLE_TAP_TO_LOCK = 'doubleTapToLock',
  LOCK_PORTRAIT = 'lockPortrait',
  DIM_WALLPAPER = 'dimWallpaper',
}

export const DEFAULT_SETTINGS: Record<SettingKey, boolean | number | string> = {
  [SettingKey.IS_DEFAULT_LAUNCHER]: false,
  [SettingKey.HIDE_DEFAULT_LAUNCHER_PROMPT]: false,
  [SettingKey.CHECK_UPDATES]: '',
  [SettingKey.APPS_ON_HOME_SCREEN]: 8,
  [SettingKey.SHOW_DATE_TIME]: DateTimeVisibility.ON,
  [SettingKey.APP_ALIGNMENT_HORIZONTAL]: AppAlignmentHorizontal.RIGHT,
  [SettingKey.APP_ALIGNMENT_VERTICAL]: AppAlignmentVertical.CENTER,
  [SettingKey.MODAL_ALIGNMENT_HORIZONTAL]: AppAlignmentHorizontal.LEFT,
  [SettingKey.SCREEN_TIME]: false,
  [SettingKey.SCREEN_TIME_LIMIT]: 'Off',
  [SettingKey.AUTO_SHOW_KEYBOARD]: true,
  [SettingKey.AUTO_LAUNCH_SEARCH]: true,
  [SettingKey.DAILY_NEW_WALLPAPER]: true,
  [SettingKey.SET_LOCK_SCREEN_WALLPAPER]: false,
  [SettingKey.STATUS_BAR_ON_TOP]: true,
  [SettingKey.THEME_MODE]: ThemeMode.LIGHT,
  [SettingKey.LANGUAGE]: AppLanguage.EN,
  [SettingKey.TEXT_SIZE]: 16,
  [SettingKey.SWIPE_UP]: GestureActionTarget.APP_DRAWER,
  [SettingKey.SWIPE_DOWN]: GestureActionTarget.NOTIFICATIONS,
  [SettingKey.SWIPE_LEFT]: GestureActionTarget.ANDROID_SETTINGS,
  [SettingKey.SWIPE_RIGHT]: GestureActionTarget.PLAY_STORE,
  [SettingKey.SWIPE_LEFT_ENABLED]: true,
  [SettingKey.SWIPE_RIGHT_ENABLED]: true,
  [SettingKey.ICON_PACK]: 'Default',
  [SettingKey.WALLPAPER_URL]: '',
  [SettingKey.LAST_WALLPAPER_DATE]: '',
  [SettingKey.LAST_WALLPAPER_THEME]: '',
  [SettingKey.CLOCK_24_HOUR]: true,
  [SettingKey.CLOCK_APP]: '',
  [SettingKey.CALENDAR_APP]: '',
  [SettingKey.SCREEN_TIME_APP]: '',
  [SettingKey.LOCK_HOME_APPS]: false,
  [SettingKey.NOTIFICATION_DOTS]: false,
  [SettingKey.DOUBLE_TAP_TO_LOCK]: false,
  [SettingKey.LOCK_PORTRAIT]: true,
  [SettingKey.DIM_WALLPAPER]: true,
};

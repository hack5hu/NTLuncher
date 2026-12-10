export enum AppLanguage {
  EN = 'en',
  HI = 'hi',
  BN = 'bn',
  TE = 'te',
  MR = 'mr',
  TA = 'ta',
  GU = 'gu',
  KN = 'kn',
  ML = 'ml',
  PA = 'pa',
  ES = 'es',
  FR = 'fr',
  DE = 'de',
  PT = 'pt',
  RU = 'ru',
  AR = 'ar',
  JA = 'ja',
  KO = 'ko',
  ZH = 'zh',
  ID = 'id',
}

export interface LanguageOption {
  code: AppLanguage;
  label: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  {code: AppLanguage.EN, label: 'English'},
  {code: AppLanguage.HI, label: 'हिन्दी (Hindi)'},
  {code: AppLanguage.BN, label: 'বাংলা (Bengali)'},
  {code: AppLanguage.TE, label: 'తెలుగు (Telugu)'},
  {code: AppLanguage.MR, label: 'मराठी (Marathi)'},
  {code: AppLanguage.TA, label: 'தமிழ் (Tamil)'},
  {code: AppLanguage.GU, label: 'ગુજરાતી (Gujarati)'},
  {code: AppLanguage.KN, label: 'ಕನ್ನಡ (Kannada)'},
  {code: AppLanguage.ML, label: 'മലയാളം (Malayalam)'},
  {code: AppLanguage.PA, label: 'ਪੰਜਾਬੀ (Punjabi)'},
  {code: AppLanguage.ES, label: 'Español (Spanish)'},
  {code: AppLanguage.FR, label: 'Français (French)'},
  {code: AppLanguage.DE, label: 'Deutsch (German)'},
  {code: AppLanguage.PT, label: 'Português (Portuguese)'},
  {code: AppLanguage.RU, label: 'Русский (Russian)'},
  {code: AppLanguage.AR, label: 'العربية (Arabic)'},
  {code: AppLanguage.JA, label: '日本語 (Japanese)'},
  {code: AppLanguage.KO, label: '한국어 (Korean)'},
  {code: AppLanguage.ZH, label: '中文 (Chinese)'},
  {code: AppLanguage.ID, label: 'Bahasa Indonesia (Indonesian)'},
];

export interface LocaleStrings {
  workAppPrefix: string;
  duplicatePrefix: string;
  searchAppsPlaceholder: string;
  clearSearchLabel: string;
  backToAllApps: string;
  noHiddenApps: string;
  noMatchingApps: string;
  searchOnWeb: string;
  calculating: string;
  grantScreenTimePermission: string;
  rename: string;
  info: string;
  hide: string;
  unhide: string;
  delete: string;
  done: string;
  cancel: string;
  renamePlaceholder: string;
  settings: string;
  reset: string;
  close: string;
  selectAnApp: string;
  refresh: string;
  run: string;
  refreshing: string;
  updated: string;
  failed: string;
  textSample: string;
  sectionLauncher: string;
  sectionHomeScreen: string;
  sectionClockWellbeing: string;
  sectionDrawerSearch: string;
  sectionWallpaperTheme: string;
  sectionGestures: string;
  setDefaultLauncher: string;
  setDefaultLauncherSub: string;
  lockPortrait: string;
  lockPortraitSub: string;
  appsOnHome: string;
  appAlignH: string;
  appAlignV: string;
  lockHomeApps: string;
  lockHomeAppsSub: string;
  notificationDots: string;
  notificationDotsSub: string;
  showDateTime: string;
  clock24Hour: string;
  screenTime: string;
  screenTimeSub: string;
  screenTimeLabel: string;
  screenTimeLimit: string;
  screenTimeLimitSub: string;
  screenTimeLimitReached: string;
  autoShowKeyboard: string;
  autoLaunchSearch: string;
  drawerAlignH: string;
  textSize: string;
  iconPack: string;
  iconPackSub: string;
  themeMode: string;
  dailyWallpaper: string;
  setLockScreenWallpaper: string;
  dimWallpaper: string;
  changeWallpaperNow: string;
  statusBarOnTop: string;
  language: string;
  doubleTapLock: string;
  doubleTapLockSub: string;
  swipeUp: string;
  swipeDown: string;
  swipeLeft: string;
  swipeRight: string;
  appDrawer: string;
  notifications: string;
  playStore: string;
  appInfo: string;
  checkForUpdates: string;
  checkForUpdatesSub: string;
  check: string;
  upToDate: string;
  upToDateMsg: string;
  updateAvailable: string;
  updateAvailableMsg: string;
  openRelease: string;
  share: string;
  rate: string;
  privacy: string;
  aboutTagline: string;
  accessibilityPermissionTitle: string;
  accessibilityPermissionDesc: string;
  notNow: string;
  accept: string;
  cannotUninstallSystemApp: string;
  swipeLeftEnabled: string;
  swipeRightEnabled: string;
}

export type LocaleKey = keyof LocaleStrings;


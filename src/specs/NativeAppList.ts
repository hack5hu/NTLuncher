import type {TurboModule} from 'react-native';
import {NativeModules, TurboModuleRegistry} from 'react-native';

export interface PrivateSpaceStatus {
  supported: boolean;
  hasPrivateSpace: boolean;
  isLocked: boolean;
}

export interface Spec extends TurboModule {
  isNotificationAccessGranted(): Promise<boolean>;
  openNotificationAccessSettings(): void;
  getActiveNotificationPackages(): Promise<string>;
  addListener(eventName: string): void;
  removeListeners(count: number): void;
  getPrivateSpaceStatus(): Promise<PrivateSpaceStatus>;
  togglePrivateSpaceLock(): Promise<boolean>;
  getInstalledApps(): Promise<string>;
  getAppIcon(packageName: string): Promise<string>;
  launchApp(packageName: string | null): void;
  launchAppForProfile(packageName: string | null, isWorkApp: boolean): void;
  openAppSettings(packageName: string | null): void;
  openAppSettingsForProfile(packageName: string | null, isWorkApp: boolean): void;
  uninstallApp(packageName: string | null): void;
  expandNotifications(): void;
  getBatteryLevel(): Promise<number>;
  isBatteryCharging(): Promise<boolean>;
  isDefaultLauncher(): Promise<boolean>;
  openDefaultLauncherSettings(): void;
  getScreenTime(): Promise<string>;
  openDigitalWellbeingOrUsageSettings(): void;
  setWallpaper(imageUrl: string | null, setLockScreen: boolean): Promise<boolean>;
  getIconPacks(): Promise<string>;
  openClock(): Promise<boolean>;
  openCalendar(): Promise<boolean>;
  lockScreen(): Promise<boolean>;
  openAccessibilitySettings(): void;
  setPortraitLock(locked: boolean): void;
  authenticateUser(title: string, subtitle: string): Promise<boolean>;
}

export default TurboModuleRegistry.get<Spec>('AppList') ??
  (NativeModules.AppList as Spec | null);

import {StoreApi} from 'zustand';
import {
  APPS_ON_HOME_RANGE,
  DEFAULT_SETTINGS,
  SettingKey,
} from '@/Constants/ConstantVar';
import {AppItemProps} from '@/Type';
import {
  clearNewAppFlag,
  setApps,
  setHomeApp,
  setSettingState,
  toggleHideApp,
} from './StoreActions';

export interface AppState {
  apps: AppItemProps[];
  homeApps: AppItemProps[];
  settingState: Record<SettingKey, boolean | number | string>;
  isAppListVisible: boolean;
  notificationPackages: string[];
}

const createInitialHomeApps = (): AppItemProps[] =>
  Array.from({length: APPS_ON_HOME_RANGE.MAX}, (_, index) => ({
    label: 'App',
    packageName: '',
    index,
  }));

export const initialState: AppState = {
  apps: [],
  homeApps: createInitialHomeApps(),
  isAppListVisible: false,
  notificationPackages: [],
  settingState: {...DEFAULT_SETTINGS},
};

export const actions = (set: StoreApi<AppState>['setState']) => ({
  setApps: (newApps: AppItemProps[]) =>
    set(state => setApps(newApps)(state)),

  setHomeApp: (updatedApps: AppItemProps[]) =>
    set(state => setHomeApp(updatedApps)(state)),

  toggleHideApp: (packageName: string, isWorkApp?: boolean) =>
    set(state => toggleHideApp(packageName, isWorkApp)(state)),

  setAppListVisible: (visible: boolean) =>
    set(state => ({...state, isAppListVisible: visible})),

  setSettingState: (
    updatedSettings: Partial<Record<SettingKey, boolean | number | string>>,
  ) => set(state => setSettingState(updatedSettings)(state)),

  clearNewAppFlag: (packageName: string) =>
    set(state => clearNewAppFlag(packageName)(state)),

  setNotificationPackages: (packages: string[]) =>
    set(state => ({...state, notificationPackages: packages})),
});

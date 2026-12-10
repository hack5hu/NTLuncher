import {useCallback, useMemo, useState} from 'react';
import {Keyboard, Platform, ToastAndroid} from 'react-native';
import NativeAppList from '@/specs/NativeAppList';
import {AppLanguage, translate} from '@/localization';
import useAppStore from '@/Store/AppStore';
import {AppItemProps} from '@/Type';
import {getAppKey} from './useAppQuery';

const applyRenameToList = (
  list: AppItemProps[],
  target: AppItemProps,
  customLabel: string,
  isRenamed: boolean,
): AppItemProps[] =>
  list.map(entry =>
    entry.packageName === target.packageName &&
    Boolean(entry.isWorkApp) === Boolean(target.isWorkApp) &&
    entry.label === target.label
      ? {...entry, customLabel, isRenamed}
      : entry,
  );

export const useAppActions = () => {
  const {apps, homeApps, setApps, setHomeApp, toggleHideApp} = useAppStore();
  const [selectedAppKey, setSelectedAppKey] = useState<string | null>(null);
  const [rename, setRename] = useState<string>('');
  const [isRenaming, setIsRenaming] = useState<boolean>(false);

  const handleRename = useCallback(
    (item: AppItemProps) => {
      if (!item?.packageName) return;
      const trimmed = rename.trim();
      const shouldReset = trimmed.length === 0;
      const customLabel = shouldReset ? '' : trimmed;
      const isRenamed = !shouldReset;

      setApps(applyRenameToList(apps || [], item, customLabel, isRenamed));
      if (Array.isArray(homeApps)) {
        setHomeApp(applyRenameToList(homeApps, item, customLabel, isRenamed));
      }

      setSelectedAppKey(null);
      setRename('');
      setIsRenaming(false);
    },
    [apps, homeApps, rename, setApps, setHomeApp],
  );

  const handleInfo = useCallback((item: AppItemProps) => {
    if (!item?.packageName) return;
    Keyboard.dismiss();
    try {
      if (item.isWorkApp && NativeAppList?.openAppSettingsForProfile) {
        NativeAppList.openAppSettingsForProfile(item.packageName, true);
      } else {
        NativeAppList?.openAppSettings?.(item.packageName);
      }
    } catch (error) {
      console.error('Error opening app settings:', error);
    } finally {
      setSelectedAppKey(null);
    }
  }, []);

  const handleDelete = useCallback(async (item: AppItemProps) => {
    if (!item?.packageName) return;
    if (item.isSystemApp || item.isWorkApp) {
      if (Platform.OS === 'android') {
        const lang = useAppStore.getState().settingState.language as AppLanguage;
        ToastAndroid.show(
          translate(lang, 'cannotUninstallSystemApp'),
          ToastAndroid.SHORT,
        );
      }
      handleInfo(item);
      return;
    }
    Keyboard.dismiss();
    try {
      NativeAppList?.uninstallApp?.(item.packageName);
    } catch (error) {
      console.error('Error uninstalling app:', error);
    } finally {
      setSelectedAppKey(null);
    }
  }, [handleInfo]);

  const handleToggleHide = useCallback(
    (item: AppItemProps) => {
      if (!item?.packageName) return;
      toggleHideApp(item.packageName, Boolean(item.isWorkApp));
      setSelectedAppKey(null);
      setIsRenaming(false);
      setRename('');
    },
    [toggleHideApp],
  );

  const renameCallFn = useCallback((item: AppItemProps) => {
    setIsRenaming(true);
    setRename(item.customLabel || item.label || '');
  }, []);

  const selectAppActions = useCallback((item: AppItemProps) => {
    setIsRenaming(false);
    setRename('');
    setSelectedAppKey(getAppKey(item));
  }, []);

  const closeActions = useCallback(() => {
    setRename('');
    setIsRenaming(false);
    setSelectedAppKey(null);
  }, []);

  return useMemo(
    () => ({
      selectedAppKey,
      setSelectedAppKey,
      selectAppActions,
      closeActions,
      rename,
      setRename,
      isRenaming,
      setIsRenaming,
      handleRename,
      handleInfo,
      handleDelete,
      handleToggleHide,
      renameCallFn,
    }),
    [
      selectedAppKey,
      selectAppActions,
      closeActions,
      rename,
      isRenaming,
      handleRename,
      handleInfo,
      handleDelete,
      handleToggleHide,
      renameCallFn,
    ],
  );
};

import {useCallback, useMemo} from 'react';
import useAppStore from '@/Store/AppStore';
import {AppItemProps} from '@/Type';
import {syncInstalledApps} from '@/helper/appListSyncHelper';

export const getAppKey = (item: AppItemProps): string =>
  `${item.packageName}::${Boolean(item.isWorkApp)}::${item.index}::${item.label}`;

export const useAppQuery = (searchQuery: string, showHiddenApps: boolean) => {
  const {apps} = useAppStore();

  const fetchInstalledApps = useCallback(async () => {
    await syncInstalledApps();
  }, []);

  const filteredApps = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return (apps || [])
      .filter((app: AppItemProps) => {
        if (!showHiddenApps && app.isHidden) return false;
        if (showHiddenApps && !app.isHidden) return false;
        if (!query) return true;
        const appName = (app.customLabel || app.label || '').toLowerCase();
        return appName.includes(query);
      })
      .sort((a: AppItemProps, b: AppItemProps) =>
        (a.customLabel || a.label || '')
          .toLowerCase()
          .localeCompare((b.customLabel || b.label || '').toLowerCase()),
      );
  }, [apps, searchQuery, showHiddenApps]);

  return {filteredApps, fetchInstalledApps};
};

import {useCallback, useMemo} from 'react';
import useAppStore from '@/Store/AppStore';
import {AppItemProps} from '@/Type';
import {syncInstalledApps} from '@/helper/appListSyncHelper';

const normalizeForSearch = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[-_+,.'\s]/g, '');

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
        const rawName = (app.customLabel || app.label || '').toLowerCase();
        if (rawName.includes(query)) return true;
        const normalizedQuery = normalizeForSearch(query);
        return normalizedQuery.length > 0 && normalizeForSearch(rawName).includes(normalizedQuery);
      })
      .sort((a: AppItemProps, b: AppItemProps) =>
        (a.customLabel || a.label || '')
          .toLowerCase()
          .localeCompare((b.customLabel || b.label || '').toLowerCase()),
      );
  }, [apps, searchQuery, showHiddenApps]);

  return {filteredApps, fetchInstalledApps};
};

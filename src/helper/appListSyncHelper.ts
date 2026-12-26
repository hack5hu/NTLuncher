import NativeAppList from '@/specs/NativeAppList';
import useAppStore from '@/Store/AppStore';
import {AppItemProps} from '@/Type';

const AppList = NativeAppList;

export const syncInstalledApps = async (
  newlyAddedPackage?: string,
): Promise<void> => {
  try {
    const installedApps = await AppList?.getInstalledApps?.();
    let parsedApps: AppItemProps[] = [];
    if (Array.isArray(installedApps)) {
      parsedApps = installedApps;
    } else if (typeof installedApps === 'string' && installedApps.trim()) {
      parsedApps = JSON.parse(installedApps);
    }

    if (!Array.isArray(parsedApps)) return;

    const {apps: currentApps = [], setApps} = useAppStore.getState();
    const hasExistingCatalog = currentApps.length > 0;
    const existingByKey = new Map<string, AppItemProps>();
    for (const app of currentApps) {
      existingByKey.set(`${app.packageName}::${Boolean(app.isWorkApp)}`, app);
    }

    const updatedApps: AppItemProps[] = parsedApps.map(newApp => {
      const existingApp = existingByKey.get(
        `${newApp.packageName}::${Boolean(newApp.isWorkApp)}`,
      );
      const isNewlyDetected =
        Boolean(newlyAddedPackage && newApp.packageName === newlyAddedPackage) ||
        (hasExistingCatalog && !existingApp);

      return {
        ...newApp,
        customLabel: existingApp?.customLabel || '',
        isRenamed: existingApp?.isRenamed || false,
        isHidden: existingApp?.isHidden || false,
        isNew: isNewlyDetected || Boolean(existingApp?.isNew),
      };
    });

    setApps(updatedApps);
  } catch (error) {
    console.error('Error fetching apps:', error);
  }
};


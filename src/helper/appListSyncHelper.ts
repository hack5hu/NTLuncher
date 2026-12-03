import {NativeModules} from 'react-native';
import useAppStore from '@/Store/AppStore';
import {AppItemProps} from '@/Type';

const {AppList} = NativeModules;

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

    const updatedApps: AppItemProps[] = parsedApps.map(newApp => {
      const existingApp = currentApps.find(
        app =>
          app.packageName === newApp.packageName &&
          Boolean(app.isWorkApp) === Boolean(newApp.isWorkApp),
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


import AsyncStorage from '@react-native-async-storage/async-storage';
import {Platform, Share} from 'react-native';

const STORAGE_KEY = '@ntluncher_js_crash_logs';
const MAX_LOGS = 20;

export interface JsCrashEntry {
  timestamp: string;
  source: 'JS_GLOBAL' | 'ERROR_BOUNDARY';
  isFatal: boolean;
  name: string;
  message: string;
  stack?: string;
  componentStack?: string;
  platform: string;
  osVersion: string | number;
}

type ErrorUtilsGlobal = {
  ErrorUtils?: {
    getGlobalHandler?: () => (error: Error, isFatal?: boolean) => void;
    setGlobalHandler?: (
      handler: (error: Error, isFatal?: boolean) => void,
    ) => void;
  };
};

let installed = false;

export const getCrashLogs = async (): Promise<JsCrashEntry[]> => {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const recordJsCrash = async (
  error: Error,
  source: JsCrashEntry['source'],
  isFatal: boolean,
  componentStack?: string,
): Promise<void> => {
  try {
    const entry: JsCrashEntry = {
      timestamp: new Date().toISOString(),
      source,
      isFatal,
      name: error?.name || 'Error',
      message: error?.message || String(error),
      stack: error?.stack,
      componentStack,
      platform: Platform.OS,
      osVersion: Platform.Version,
    };
    const existing = await getCrashLogs();
    const updated = [entry, ...existing].slice(0, MAX_LOGS);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Avoid throwing inside crash handler
  }
};

export const formatCrashLogs = (logs: JsCrashEntry[]): string => {
  if (logs.length === 0) {
    return 'No JS crash logs recorded.';
  }
  return logs
    .map(
      (entry, index) =>
        [
          `=== Crash #${index + 1} ===`,
          `Time:      ${entry.timestamp}`,
          `Source:    ${entry.source} (fatal=${entry.isFatal})`,
          `Platform:  ${entry.platform} ${entry.osVersion}`,
          `Error:     ${entry.name}: ${entry.message}`,
          entry.stack ? `Stack:\n${entry.stack}` : '',
          entry.componentStack ? `Component Stack:\n${entry.componentStack}` : '',
        ]
          .filter(Boolean)
          .join('\n'),
    )
    .join('\n\n');
};

export const shareCrashLogs = async (): Promise<void> => {
  const logs = await getCrashLogs();
  const message = formatCrashLogs(logs);
  await Share.share({
    title: 'NTLuncher Crash Logs',
    message,
  });
};

export const clearCrashLogs = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
};

export const installJsCrashHandler = (): void => {
  if (installed) return;
  installed = true;
  const errorUtils = (globalThis as ErrorUtilsGlobal).ErrorUtils;
  if (!errorUtils?.setGlobalHandler) return;
  const previousHandler = errorUtils.getGlobalHandler?.();
  errorUtils.setGlobalHandler((error: Error, isFatal?: boolean) => {
    recordJsCrash(error, 'JS_GLOBAL', Boolean(isFatal)).catch(() => {});
    if (previousHandler) {
      previousHandler(error, isFatal);
    }
  });
};

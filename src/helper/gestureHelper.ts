import NativeAppList from '@/specs/NativeAppList';
import {NativeModules} from 'react-native';

export const PINCH_SPREAD_THRESHOLD = 40;

export interface TouchPoint {
  pageX: number;
  pageY: number;
}

export const getTwoFingerDistance = (
  touches: ReadonlyArray<TouchPoint>,
): number => {
  if (touches.length < 2) return 0;
  return Math.hypot(
    touches[0].pageX - touches[1].pageX,
    touches[0].pageY - touches[1].pageY,
  );
};

export const authenticateHiddenApps = async (): Promise<boolean> => {
  try {
    const authFn = NativeAppList?.authenticateUser;
    if (!authFn) return true;
    return Boolean(await authFn('Hidden Apps', 'Unlock to view hidden apps'));
  } catch {
    return false;
  }
};


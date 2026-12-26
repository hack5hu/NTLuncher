import {useRef} from 'react';
import {
  GestureResponderEvent,
  PanResponder,
  PanResponderGestureState,
} from 'react-native';
import NativeAppList from '@/specs/NativeAppList';
import {AppItemProps} from '@/Type';
import {GestureActionTarget, SettingKey} from '@/Constants/ConstantVar';
import {
  getTwoFingerDistance,
  PINCH_SPREAD_THRESHOLD,
} from '@/helper/gestureHelper';

const AppList = NativeAppList;

interface LauncherGesturesParams {
  settingState: Record<SettingKey, boolean | number | string>;
  isModalOpenRef: React.RefObject<boolean>;
  toggleModal: (open: boolean) => void;
  launchApp: (item: AppItemProps) => void;
  unlockHiddenFromHome: () => void;
}

const handleSwipeDirection = (
  dx: number,
  dy: number,
  settingState: Record<SettingKey, boolean | number | string>,
  toggleModal: (open: boolean) => void,
  launchApp: (item: AppItemProps) => void,
) => {
  const launchPkg = (pkg: string, label = 'Custom App', index = 0) =>
    launchApp({label, packageName: pkg, index});

  if (Math.abs(dy) > Math.abs(dx)) {
    if (dy < -40) {
      const target = String(
        settingState.swipeUp || GestureActionTarget.APP_DRAWER,
      );
      return target === GestureActionTarget.APP_DRAWER
        ? toggleModal(true)
        : launchPkg(target);
    }
    if (dy > 40) {
      const target = String(
        settingState.swipeDown || GestureActionTarget.NOTIFICATIONS,
      );
      return target === GestureActionTarget.NOTIFICATIONS
        ? AppList?.expandNotifications()
        : launchPkg(target);
    }
    return;
  }

  if (dx < -28) {
    if (settingState.swipeLeftEnabled === false) return;
    return launchPkg(
      String(settingState.swipeLeft || GestureActionTarget.ANDROID_SETTINGS),
      'Quick App Left',
      1,
    );
  }
  if (dx > 28) {
    if (settingState.swipeRightEnabled === false) return;
    return launchPkg(
      String(settingState.swipeRight || GestureActionTarget.PLAY_STORE),
      'Quick App Right',
      2,
    );
  }
};

export const useLauncherGestures = ({
  settingState,
  isModalOpenRef,
  toggleModal,
  launchApp,
  unlockHiddenFromHome,
}: LauncherGesturesParams) => {
  const pinchDistRef = useRef<number | null>(null);
  const latestRef = useRef({
    settingState,
    toggleModal,
    launchApp,
    unlockHiddenFromHome,
  });
  latestRef.current = {
    settingState,
    toggleModal,
    launchApp,
    unlockHiddenFromHome,
  };

  return useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: evt =>
        !isModalOpenRef.current && evt.nativeEvent.touches.length === 2,
      onStartShouldSetPanResponderCapture: evt =>
        !isModalOpenRef.current && evt.nativeEvent.touches.length === 2,
      onMoveShouldSetPanResponder: (evt, g) => {
        if (isModalOpenRef.current) return false;
        if (evt.nativeEvent.touches.length === 2) return true;
        return Math.abs(g.dy) > 15 || Math.abs(g.dx) > 18;
      },
      onMoveShouldSetPanResponderCapture: (evt, g) => {
        if (isModalOpenRef.current) return false;
        if (evt.nativeEvent.touches.length === 2) return true;
        return Math.abs(g.dy) > 15 || Math.abs(g.dx) > 18;
      },
      onPanResponderGrant: evt => {
        pinchDistRef.current =
          evt.nativeEvent.touches.length === 2
            ? getTwoFingerDistance(evt.nativeEvent.touches)
            : null;
      },
      onPanResponderMove: evt => {
        const touches = evt.nativeEvent.touches;
        if (touches.length !== 2) return;
        const dist = getTwoFingerDistance(touches);
        if (pinchDistRef.current === null) {
          pinchDistRef.current = dist;
        } else if (dist - pinchDistRef.current > PINCH_SPREAD_THRESHOLD) {
          pinchDistRef.current = null;
          latestRef.current.unlockHiddenFromHome();
        }
      },
      onPanResponderRelease: (
        evt: GestureResponderEvent,
        gesture: PanResponderGestureState,
      ) => {
        if (pinchDistRef.current !== null || evt.nativeEvent.touches.length >= 2) {
          pinchDistRef.current = null;
          return;
        }
        const {
          settingState: currentSettings,
          toggleModal: toggle,
          launchApp: launch,
        } = latestRef.current;
        handleSwipeDirection(
          gesture.dx,
          gesture.dy,
          currentSettings,
          toggle,
          launch,
        );
      },
    }),
  ).current;
};


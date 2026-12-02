import {useRef} from 'react';
import {
  GestureResponderEvent,
  NativeModules,
  PanResponder,
  PanResponderGestureState,
} from 'react-native';
import {AppItemProps} from '../Type';
import {
  getTwoFingerDistance,
  PINCH_SPREAD_THRESHOLD,
} from '../helper/gestureHelper';

const {AppList} = NativeModules;

interface LauncherGesturesParams {
  isModalOpenRef: React.RefObject<boolean>;
  settingState: Record<string, boolean | number | string>;
  toggleModal: (open: boolean) => void;
  launchApp: (item: AppItemProps) => void;
  unlockHiddenFromHome: () => void;
}

export const useLauncherGestures = ({
  isModalOpenRef,
  settingState,
  toggleModal,
  launchApp,
  unlockHiddenFromHome,
}: LauncherGesturesParams) => {
  const homePinchDistRef = useRef<number | null>(null);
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
      onMoveShouldSetPanResponder: (evt, gesture) => {
        if (isModalOpenRef.current) return false;
        if (evt.nativeEvent.touches.length === 2) return true;
        const {dx, dy} = gesture;
        return Math.abs(dy) > 15 || Math.abs(dx) > 30;
      },
      onMoveShouldSetPanResponderCapture: evt =>
        !isModalOpenRef.current && evt.nativeEvent.touches.length === 2,
      onPanResponderGrant: evt => {
        const touches = evt.nativeEvent.touches;
        homePinchDistRef.current =
          touches.length === 2 ? getTwoFingerDistance(touches) : null;
      },
      onPanResponderMove: evt => {
        const touches = evt.nativeEvent.touches;
        if (touches.length !== 2) return;
        const dist = getTwoFingerDistance(touches);
        if (homePinchDistRef.current === null) {
          homePinchDistRef.current = dist;
        } else if (dist - homePinchDistRef.current > PINCH_SPREAD_THRESHOLD) {
          homePinchDistRef.current = null;
          latestRef.current.unlockHiddenFromHome();
        }
      },
      onPanResponderRelease: (
        evt: GestureResponderEvent,
        gesture: PanResponderGestureState,
      ) => {
        if (homePinchDistRef.current !== null || evt.nativeEvent.touches.length >= 2) {
          homePinchDistRef.current = null;
          return;
        }
        const {dx, dy} = gesture;
        const {settingState: s, toggleModal: openDrawer, launchApp: run} =
          latestRef.current;

        if (dy < -40 && Math.abs(dy) > Math.abs(dx)) {
          if (s.swipeUp === 'AppDrawer' || !s.swipeUp) return openDrawer(true);
          return run({label: 'Custom App', packageName: String(s.swipeUp), index: 0});
        }
        if (dy > 40 && Math.abs(dy) > Math.abs(dx)) {
          if (s.swipeDown === 'Notifications' || !s.swipeDown) {
            return AppList.expandNotifications();
          }
          return run({label: 'Custom App', packageName: String(s.swipeDown), index: 0});
        }
        if (dx < -50 && Math.abs(dx) > Math.abs(dy)) {
          const pkg = s.swipeLeft || 'com.android.settings';
          return run({label: 'Quick App Left', packageName: String(pkg), index: 1});
        }
        if (dx > 50 && Math.abs(dx) > Math.abs(dy)) {
          const pkg = s.swipeRight || 'com.android.vending';
          return run({label: 'Quick App Right', packageName: String(pkg), index: 2});
        }
      },
    }),
  ).current;
};


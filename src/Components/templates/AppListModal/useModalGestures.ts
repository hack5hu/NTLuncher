import {useCallback, useMemo, useRef} from 'react';
import {Animated, Dimensions, PanResponder} from 'react-native';
import {
  getTwoFingerDistance,
  PINCH_SPREAD_THRESHOLD,
} from '../../../helper/gestureHelper';

const {height} = Dimensions.get('window');

interface ModalGesturesParams {
  fromSettingsModal: boolean;
  showHiddenApps: boolean;
  translateY: Animated.Value;
  scrollOffsetRef: React.RefObject<number>;
  handleClose: () => void;
  unlockHiddenApps: () => void;
}

export const useModalGestures = ({
  fromSettingsModal,
  showHiddenApps,
  translateY,
  scrollOffsetRef,
  handleClose,
  unlockHiddenApps,
}: ModalGesturesParams) => {
  const initialPinchDistRef = useRef<number | null>(null);

  const onSwipeRelease = useCallback(
    (_: unknown, gesture: {dy: number; vy: number}) => {
      if (gesture.dy > 130 || gesture.vy > 0.65) {
        handleClose();
      } else {
        Animated.spring(translateY, {
          toValue: 0,
          damping: 24,
          stiffness: 350,
          useNativeDriver: true,
        }).start();
      }
    },
    [handleClose, translateY],
  );

  const dragHandlePanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !fromSettingsModal,
        onMoveShouldSetPanResponder: () => !fromSettingsModal,
        onStartShouldSetPanResponderCapture: () => !fromSettingsModal,
        onMoveShouldSetPanResponderCapture: () => !fromSettingsModal,
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_, gesture) => {
          if (gesture.dy > 0) translateY.setValue(gesture.dy);
        },
        onPanResponderRelease: onSwipeRelease,
      }),
    [fromSettingsModal, onSwipeRelease, translateY],
  );

  const listPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: evt =>
          !fromSettingsModal &&
          !showHiddenApps &&
          evt.nativeEvent.touches.length === 2,
        onStartShouldSetPanResponderCapture: evt =>
          !fromSettingsModal &&
          !showHiddenApps &&
          evt.nativeEvent.touches.length === 2,
        onMoveShouldSetPanResponder: (evt, g) => {
          if (fromSettingsModal) return false;
          if (!showHiddenApps && evt.nativeEvent.touches.length === 2) {
            return true;
          }
          return (
            scrollOffsetRef.current <= 2 &&
            g.dy > 12 &&
            Math.abs(g.dy) > Math.abs(g.dx) * 1.2
          );
        },
        onMoveShouldSetPanResponderCapture: (evt, g) => {
          if (fromSettingsModal) return false;
          if (!showHiddenApps && evt.nativeEvent.touches.length === 2) {
            return true;
          }
          return (
            scrollOffsetRef.current <= 2 &&
            g.dy > 12 &&
            Math.abs(g.dy) > Math.abs(g.dx) * 1.2
          );
        },
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: evt => {
          initialPinchDistRef.current =
            evt.nativeEvent.touches.length === 2
              ? getTwoFingerDistance(evt.nativeEvent.touches)
              : null;
        },
        onPanResponderMove: (evt, gesture) => {
          const touches = evt.nativeEvent.touches;
          if (!showHiddenApps && touches.length === 2) {
            const currentDist = getTwoFingerDistance(touches);
            if (initialPinchDistRef.current === null) {
              initialPinchDistRef.current = currentDist;
            } else if (
              currentDist - initialPinchDistRef.current >
              PINCH_SPREAD_THRESHOLD
            ) {
              initialPinchDistRef.current = null;
              unlockHiddenApps();
            }
            return;
          }
          if (gesture.dy > 0) translateY.setValue(gesture.dy);
        },
        onPanResponderRelease: (_, gesture) => {
          initialPinchDistRef.current = null;
          onSwipeRelease(_, gesture);
        },
        onPanResponderTerminate: () => {
          initialPinchDistRef.current = null;
        },
      }),
    [
      fromSettingsModal,
      onSwipeRelease,
      scrollOffsetRef,
      showHiddenApps,
      translateY,
      unlockHiddenApps,
    ],
  );

  return {dragHandlePanResponder, listPanResponder, modalHeight: height};
};


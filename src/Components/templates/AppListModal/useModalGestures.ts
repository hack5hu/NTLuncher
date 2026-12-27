import {useCallback, useMemo, useRef} from 'react';
import {
  Animated,
  GestureResponderEvent,
  PanResponder,
  PanResponderGestureState,
} from 'react-native';
import {
  getTwoFingerDistance,
  PINCH_SPREAD_THRESHOLD,
} from '@/helper/gestureHelper';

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
  const wasPinchingRef = useRef(false);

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

  const shouldStartTwoFinger = useCallback(
    (evt: GestureResponderEvent) =>
      !fromSettingsModal &&
      !showHiddenApps &&
      evt.nativeEvent.touches.length === 2,
    [fromSettingsModal, showHiddenApps],
  );

  const shouldMoveList = useCallback(
    (evt: GestureResponderEvent, g: PanResponderGestureState) => {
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
    [fromSettingsModal, scrollOffsetRef, showHiddenApps],
  );

  const listPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: shouldStartTwoFinger,
        onStartShouldSetPanResponderCapture: shouldStartTwoFinger,
        onMoveShouldSetPanResponder: shouldMoveList,
        onMoveShouldSetPanResponderCapture: shouldMoveList,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: evt => {
          wasPinchingRef.current = evt.nativeEvent.touches.length === 2;
          initialPinchDistRef.current =
            evt.nativeEvent.touches.length === 2
              ? getTwoFingerDistance(evt.nativeEvent.touches)
              : null;
        },
        onPanResponderMove: (evt, gesture) => {
          const touches = evt.nativeEvent.touches;
          if (!showHiddenApps && touches.length === 2) {
            wasPinchingRef.current = true;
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
          if (wasPinchingRef.current) return;
          if (gesture.dy > 0) translateY.setValue(gesture.dy);
        },
        onPanResponderRelease: (evt, gesture) => {
          const wasPinching =
            wasPinchingRef.current ||
            initialPinchDistRef.current !== null ||
            evt.nativeEvent.touches.length >= 2;
          wasPinchingRef.current = false;
          initialPinchDistRef.current = null;
          if (wasPinching) {
            Animated.spring(translateY, {
              toValue: 0,
              damping: 24,
              stiffness: 350,
              useNativeDriver: true,
            }).start();
            return;
          }
          onSwipeRelease(evt, gesture);
        },
        onPanResponderTerminate: () => {
          wasPinchingRef.current = false;
          initialPinchDistRef.current = null;
        },
      }),
    [
      onSwipeRelease,
      shouldMoveList,
      shouldStartTwoFinger,
      showHiddenApps,
      translateY,
      unlockHiddenApps,
    ],
  );

  return {dragHandlePanResponder, listPanResponder};
};


export interface TouchPoint {
  pageX: number;
  pageY: number;
}

export const PINCH_SPREAD_THRESHOLD = 40;

export const getTwoFingerDistance = (
  touches: ReadonlyArray<TouchPoint>,
): number => {
  if (touches.length < 2) return 0;
  const dx = touches[0].pageX - touches[1].pageX;
  const dy = touches[0].pageY - touches[1].pageY;
  return Math.hypot(dx, dy);
};


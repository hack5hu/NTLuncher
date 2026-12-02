import {
  getTwoFingerDistance,
  PINCH_SPREAD_THRESHOLD,
} from './gestureHelper';

describe('gestureHelper', () => {
  it('calculates two-finger Euclidean distance and handles < 2 touches', () => {
    expect(getTwoFingerDistance([])).toBe(0);
    expect(getTwoFingerDistance([{pageX: 10, pageY: 20}])).toBe(0);
    expect(
      getTwoFingerDistance([
        {pageX: 0, pageY: 0},
        {pageX: 3, pageY: 4},
      ]),
    ).toBe(5);
    expect(PINCH_SPREAD_THRESHOLD).toBeGreaterThan(0);
  });
});


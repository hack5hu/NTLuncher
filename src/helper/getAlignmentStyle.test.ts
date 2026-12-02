import {
  getAlignmentStyle,
  resolveHorizontalAlignment,
} from './getAlignmentStyle';

describe('getAlignmentStyle', () => {
  it('resolves horizontal alignment for Left, Center, Right, and fallback', () => {
    expect(resolveHorizontalAlignment('Left').alignItems).toBe('flex-start');
    expect(resolveHorizontalAlignment('Center').alignItems).toBe('center');
    expect(resolveHorizontalAlignment('Right').alignItems).toBe('flex-end');
    expect(resolveHorizontalAlignment(undefined).alignItems).toBe('flex-start');
  });

  it('computes home alignment styles with safe-area insets', () => {
    const insets = {top: 40, bottom: 24, left: 8, right: 12};

    const topLeft = getAlignmentStyle('Left', 'Top', insets);
    expect(topLeft.top).toBe(120);
    expect(topLeft.left).toBe(16);

    const center = getAlignmentStyle('Center', 'Center', insets);
    expect(center.left).toBe(0);
    expect(center.right).toBe(0);

    const bottomRight = getAlignmentStyle('Right', 'Bottom', insets);
    expect(bottomRight.bottom).toBe(40);
    expect(bottomRight.right).toBe(20);
  });
});


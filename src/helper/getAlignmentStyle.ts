export interface Insets {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface HorizontalAlignmentResult {
  alignItems: 'flex-start' | 'center' | 'flex-end';
  alignSelf: 'flex-start' | 'center' | 'flex-end';
  textAlign: 'left' | 'center' | 'right';
}

const ALIGNMENT_MAP: Record<string, HorizontalAlignmentResult> = {
  Left: {alignItems: 'flex-start', alignSelf: 'flex-start', textAlign: 'left'},
  Center: {alignItems: 'center', alignSelf: 'center', textAlign: 'center'},
  Right: {alignItems: 'flex-end', alignSelf: 'flex-end', textAlign: 'right'},
};

export const resolveHorizontalAlignment = (
  horizontal?: unknown,
): HorizontalAlignmentResult =>
  ALIGNMENT_MAP[String(horizontal)] ?? ALIGNMENT_MAP.Left;

export const getAlignmentStyle = (
  horizontal: string,
  vertical: string,
  insets?: Insets,
) => {
  const topInset = insets?.top ?? 36;
  const bottomInset = insets?.bottom ?? 24;
  const leftInset = insets?.left ?? 0;
  const rightInset = insets?.right ?? 0;

  const style: Record<string, unknown> = {
    position: 'absolute',
    borderRadius: 10,
    paddingHorizontal: 0,
  };

  if (vertical === 'Top') {
    style.top = topInset + 80;
  } else if (vertical === 'Center') {
    style.top = '50%';
    style.transform = [{translateY: -160}];
  } else if (vertical === 'Bottom') {
    style.bottom = Math.max(bottomInset + 16, 32);
  }

  if (horizontal === 'Left') {
    style.left = leftInset + 8;
    style.alignItems = 'flex-start';
  } else if (horizontal === 'Center') {
    style.left = 0;
    style.right = 0;
    style.alignItems = 'center';
  } else if (horizontal === 'Right') {
    style.right = rightInset + 8;
    style.alignItems = 'flex-end';
  }

  return style;
};

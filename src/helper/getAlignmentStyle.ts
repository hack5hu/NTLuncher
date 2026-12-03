import {ViewStyle} from 'react-native';
import {
  AppAlignmentHorizontal,
  AppAlignmentVertical,
} from '@/Constants/ConstantVar';

export interface Insets {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface HorizontalAlignment {
  alignItems: ViewStyle['alignItems'];
  alignSelf: ViewStyle['alignSelf'];
  textAlign: 'left' | 'center' | 'right';
}

const HORIZONTAL_MAP: Record<string, HorizontalAlignment> = {
  [AppAlignmentHorizontal.LEFT]: {
    alignItems: 'flex-start',
    alignSelf: 'flex-start',
    textAlign: 'left',
  },
  [AppAlignmentHorizontal.CENTER]: {
    alignItems: 'center',
    alignSelf: 'center',
    textAlign: 'center',
  },
  [AppAlignmentHorizontal.RIGHT]: {
    alignItems: 'flex-end',
    alignSelf: 'flex-end',
    textAlign: 'right',
  },
};

export const resolveHorizontalAlignment = (
  horizontal: unknown,
): HorizontalAlignment =>
  HORIZONTAL_MAP[String(horizontal)] ??
  HORIZONTAL_MAP[AppAlignmentHorizontal.LEFT];

const getVerticalOffsetStyle = (
  vertical: unknown,
  topInset: number,
  bottomInset: number,
): ViewStyle => {
  if (vertical === AppAlignmentVertical.TOP) {
    return {top: topInset + 80};
  }
  if (vertical === AppAlignmentVertical.CENTER) {
    return {top: '50%', transform: [{translateY: -160}]};
  }
  if (vertical === AppAlignmentVertical.BOTTOM) {
    return {bottom: Math.max(bottomInset + 16, 32)};
  }
  return {};
};

const getHorizontalPositionStyle = (
  horizontal: unknown,
  leftInset: number,
  rightInset: number,
): ViewStyle => {
  const key = String(horizontal);
  if (key === AppAlignmentHorizontal.LEFT) {
    return {left: leftInset + 8, alignItems: 'flex-start'};
  }
  if (key === AppAlignmentHorizontal.CENTER) {
    return {left: 0, right: 0, alignItems: 'center'};
  }
  if (key === AppAlignmentHorizontal.RIGHT) {
    return {right: rightInset + 8, alignItems: 'flex-end'};
  }
  return {};
};

export const getAlignmentStyle = (
  horizontal: unknown,
  vertical: unknown,
  insets?: Insets,
): ViewStyle => {
  const topInset = insets?.top ?? 36;
  const bottomInset = insets?.bottom ?? 24;
  const leftInset = insets?.left ?? 0;
  const rightInset = insets?.right ?? 0;

  return {
    position: 'absolute',
    borderRadius: 10,
    paddingHorizontal: 0,
    ...getVerticalOffsetStyle(vertical, topInset, bottomInset),
    ...getHorizontalPositionStyle(horizontal, leftInset, rightInset),
  };
};

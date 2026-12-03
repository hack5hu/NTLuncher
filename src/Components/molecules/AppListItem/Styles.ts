import {StyleSheet} from 'react-native';
import {responsiveHeight, responsiveSize, responsiveWidth} from '@/theme';

export const styles = StyleSheet.create({
  appItem: {
    width: '100%',
    paddingVertical: responsiveHeight(8),
    paddingHorizontal: responsiveWidth(12),
  },
  appLabel: {
    fontSize: responsiveSize(30),
    lineHeight: responsiveSize(44),
    fontWeight: '600',
    includeFontPadding: false,
  },
  rowContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});


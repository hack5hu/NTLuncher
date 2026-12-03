import {StyleSheet} from 'react-native';
import {responsiveHeight, responsiveSize, responsiveWidth} from '@/theme';

export const styles = StyleSheet.create({
  appItem: {
    paddingVertical: responsiveHeight(5),
    paddingHorizontal: responsiveWidth(12),
  },
  appLabel: {
    fontSize: responsiveSize(30),
    lineHeight: responsiveSize(46),
    includeFontPadding: false,
  },
  rowContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});


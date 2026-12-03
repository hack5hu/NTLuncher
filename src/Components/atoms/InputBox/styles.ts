import {StyleSheet} from 'react-native';
import {responsiveHeight, responsiveSize, responsiveWidth} from '@/theme';

export const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: responsiveSize(12),
    marginBottom: responsiveHeight(8),
    paddingHorizontal: responsiveWidth(12),
  },
  inputStyle: {
    flex: 1,
    paddingVertical: responsiveHeight(11),
    fontSize: responsiveSize(16),
  },
  clearButton: {
    paddingHorizontal: responsiveWidth(6),
    paddingVertical: responsiveHeight(6),
    justifyContent: 'center',
    alignItems: 'center',
  },
  clearText: {
    fontSize: responsiveSize(16),
    fontWeight: '600',
  },
});

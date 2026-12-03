import {StyleSheet} from 'react-native';
import {
  LauncherThemes,
  responsiveHeight,
  responsiveSize,
  responsiveWidth,
} from '@/theme';

export const styles = StyleSheet.create({
  container: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: responsiveWidth(10),
    paddingVertical: responsiveHeight(8),
    borderRadius: responsiveSize(14),
    marginVertical: responsiveHeight(6),
    shadowColor: LauncherThemes.Light.shadow,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  input: {
    flex: 1,
    paddingVertical: responsiveHeight(8),
    paddingHorizontal: responsiveWidth(12),
    borderRadius: responsiveSize(10),
    fontSize: responsiveSize(15),
    marginRight: responsiveWidth(8),
  },
  buttonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: responsiveWidth(116),
  },
});

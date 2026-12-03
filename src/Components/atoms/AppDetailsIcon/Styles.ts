import {StyleSheet} from 'react-native';
import {
  LauncherThemes,
  responsiveHeight,
  responsiveSize,
  responsiveWidth,
} from '@/theme';

export const styles = StyleSheet.create({
  containerStyle: {
    flex: 1,
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: responsiveHeight(8),
    paddingHorizontal: responsiveWidth(4),
    backgroundColor: LauncherThemes.Light.transparent,
  },
  imageIcon: {
    width: responsiveSize(22),
    height: responsiveSize(22),
    resizeMode: 'contain',
  },
  label: {
    fontSize: responsiveSize(11),
    fontWeight: '500',
    marginTop: responsiveHeight(5),
    textAlign: 'center',
  },
});

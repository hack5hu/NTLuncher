import {StyleSheet} from 'react-native';
import {responsiveHeight, responsiveSize, responsiveWidth} from '@/theme';

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bottomContainer: {
    justifyContent: 'center',
  },
  dateTimeContainer: {
    position: 'absolute',
    top: responsiveHeight(36),
    zIndex: 10,
    flexDirection: 'row',
    marginHorizontal: responsiveWidth(20),
  },
  hiddenOverlay: {
    opacity: 0,
  },
  visibleOverlay: {
    opacity: 1,
  },
  defaultLauncherBtn: {
    position: 'absolute',
    alignSelf: 'center',
    zIndex: 10,
    paddingHorizontal: responsiveWidth(16),
    paddingVertical: responsiveHeight(8),
    borderRadius: responsiveSize(20),
  },
  defaultLauncherText: {
    fontSize: responsiveSize(13),
    fontWeight: '500',
  },
});


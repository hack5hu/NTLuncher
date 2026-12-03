import {StyleSheet} from 'react-native';
import {responsiveHeight, responsiveWidth} from '@/theme';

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
});


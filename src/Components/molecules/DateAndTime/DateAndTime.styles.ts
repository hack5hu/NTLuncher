import {StyleSheet} from 'react-native';
import {responsiveHeight, responsiveSize} from '@/theme';

export const styles = StyleSheet.create({
  container: {
    alignItems: 'flex-start',
  },
  time: {
    fontSize: responsiveSize(64),
    fontWeight: '300',
    letterSpacing: -2,
  },
  date: {
    fontSize: responsiveSize(18),
    fontWeight: '400',
    marginTop: responsiveHeight(-4),
    opacity: 0.8,
  },
  screenTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: responsiveHeight(6),
  },
  screenTimeText: {
    fontSize: responsiveSize(13),
    fontWeight: '500',
    opacity: 0.75,
  },
});


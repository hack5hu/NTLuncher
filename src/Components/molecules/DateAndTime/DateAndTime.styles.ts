import {StyleSheet} from 'react-native';
import {responsiveHeight, responsiveSize} from '@/theme';

export const styles = StyleSheet.create({
  container: {
    alignItems: 'flex-start',
  },
  time: {
    fontSize: responsiveSize(48),
    fontWeight: '500',
    letterSpacing: -1.5,
  },
  timePeriod: {
    fontSize: responsiveSize(18),
    fontWeight: '500',
    letterSpacing: 0.5,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: responsiveHeight(-2),
  },
  date: {
    fontSize: responsiveSize(18),
    fontWeight: '400',
    opacity: 0.9,
  },
  chargingIcon: {
    width: responsiveSize(15),
    height: responsiveSize(15),
    marginLeft: 3,
    opacity: 0.9,
  },
  screenTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: responsiveHeight(6),
  },
  screenTimeText: {
    fontSize: responsiveSize(13),
    fontWeight: '500',
    opacity: 0.9,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: {width: 0, height: 1},
    textShadowRadius: 4,
  },
  screenTimeTextWarning: {
    fontWeight: '600',
    opacity: 1,
  },
});


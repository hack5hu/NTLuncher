import {StyleSheet} from 'react-native';

export const styles = StyleSheet.create({
  container: {
    alignItems: 'flex-start',
  },
  time: {
    fontSize: 64,
    fontWeight: '300',
    letterSpacing: -2,
  },
  date: {
    fontSize: 18,
    fontWeight: '400',
    marginTop: -4,
    opacity: 0.8,
  },
  screenTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  screenTimeText: {
    fontSize: 13,
    fontWeight: '500',
    opacity: 0.75,
  },
});


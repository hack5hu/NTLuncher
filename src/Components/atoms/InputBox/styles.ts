import {Platform, StyleSheet} from 'react-native';
import {responsiveHeight, responsiveSize, responsiveWidth} from '@/theme';

const MONO_FONT = Platform.OS === 'ios' ? 'Menlo' : 'monospace';

export const styles = StyleSheet.create({
  container: {
    width: '100%',
    marginBottom: responsiveHeight(8),
    paddingHorizontal: responsiveWidth(4),
  },
  wrapper: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
  },
  promptText: {
    fontFamily: MONO_FONT,
    fontSize: responsiveSize(18),
    fontWeight: '700',
    marginRight: responsiveWidth(6),
  },
  cursorBlock: {
    width: responsiveWidth(10),
    height: responsiveSize(20),
    marginLeft: responsiveWidth(3),
  },
  inputContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  inputStyle: {
    fontFamily: MONO_FONT,
    paddingHorizontal: 0,
    paddingVertical: responsiveHeight(8),
    fontSize: responsiveSize(18),
    fontWeight: '500',
  },
  cursorOverlay: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
    alignItems: 'center',
  },
  measureText: {
    fontFamily: MONO_FONT,
    fontSize: responsiveSize(18),
    fontWeight: '500',
    opacity: 0,
  },
  clearButton: {
    paddingHorizontal: responsiveWidth(8),
    paddingVertical: responsiveHeight(6),
    justifyContent: 'center',
    alignItems: 'center',
  },
  clearText: {
    fontFamily: MONO_FONT,
    fontSize: responsiveSize(15),
    fontWeight: '700',
  },
});

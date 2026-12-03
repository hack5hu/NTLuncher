import {StyleSheet} from 'react-native';
import {
  LauncherThemes,
  responsiveHeight,
  responsiveSize,
  responsiveWidth,
} from '@/theme';

export const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  dimOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: LauncherThemes.Light.transparent,
  },
  modalContainer: {
    width: '100%',
    height: '100%',
    backgroundColor: LauncherThemes.Light.transparent,
    paddingHorizontal: responsiveWidth(12),
    flex: 1,
    zIndex: 10,
  },
  dragHandle: {
    width: '100%',
    height: responsiveHeight(48),
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: LauncherThemes.Light.touchTargetTransparent,
  },
  hiddenAppsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: responsiveWidth(4),
    marginBottom: responsiveHeight(8),
  },
  hiddenAppsText: {
    fontSize: responsiveSize(13),
  },
  listWrapper: {
    flex: 1,
  },
  listContent: {
    paddingBottom: responsiveHeight(50),
  },
  emptyState: {
    paddingVertical: responsiveHeight(40),
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyStateText: {
    fontSize: responsiveSize(15),
  },
  webSearchButton: {
    marginTop: responsiveHeight(12),
    paddingVertical: responsiveHeight(8),
    paddingHorizontal: responsiveWidth(16),
    borderRadius: responsiveSize(10),
  },
  webSearchText: {
    fontSize: responsiveSize(14),
    fontWeight: '500',
  },
  textStyle: {
    fontWeight: '600',
    padding: responsiveSize(5),
    alignSelf: 'center',
    textAlign: 'center',
    fontSize: responsiveSize(16),
  },
  blur: {
    ...StyleSheet.absoluteFill,
  },
});

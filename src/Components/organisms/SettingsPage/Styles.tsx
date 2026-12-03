import {StyleSheet} from 'react-native';
import {
  LauncherThemes,
  responsiveHeight,
  responsiveSize,
  responsiveWidth,
} from '@/theme';

export const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: LauncherThemes.Light.transparent,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: responsiveWidth(12),
  },
  modalContent: {
    width: '100%',
    flex: 1,
    backgroundColor: LauncherThemes.Light.transparent,
    paddingTop: responsiveHeight(12),
    paddingBottom: responsiveHeight(16),
    paddingHorizontal: responsiveWidth(8),
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: responsiveHeight(16),
  },
  infoButton: {
    width: responsiveSize(32),
    height: responsiveSize(32),
    borderRadius: responsiveSize(16),
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoButtonText: {
    fontSize: responsiveSize(16),
    fontWeight: '700',
  },
  headerTitle: {
    fontSize: responsiveSize(22),
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  section: {
    marginBottom: responsiveHeight(20),
  },
  sectionTitle: {
    fontSize: responsiveSize(13),
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: responsiveHeight(8),
    paddingHorizontal: responsiveWidth(4),
  },
  sectionTitleOpacity: {
    opacity: 0.9,
  },
  sectionCard: {
    borderRadius: responsiveSize(14),
    paddingHorizontal: responsiveWidth(14),
    paddingVertical: responsiveHeight(4),
  },
  optionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: responsiveHeight(13),
  },
  optionTitle: {
    fontSize: responsiveSize(15),
    fontWeight: '600',
  },
  optionLabelGroup: {
    flex: 1,
    paddingRight: responsiveWidth(12),
  },
  optionSubtitle: {
    fontSize: responsiveSize(12),
    lineHeight: responsiveSize(16),
    marginTop: responsiveHeight(3),
  },
  optionValue: {
    fontSize: responsiveSize(14),
    fontWeight: '500',
  },
  pickerTriggerRow: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  selectorRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: responsiveWidth(8),
  },
  resetChip: {
    paddingHorizontal: responsiveWidth(8),
    paddingVertical: responsiveHeight(4),
    borderRadius: responsiveSize(8),
  },
  resetChipText: {
    fontSize: responsiveSize(12),
    fontWeight: '600',
  },
  pickerListContainer: {
    paddingVertical: responsiveHeight(6),
  },
  pickerOption: {
    marginRight: responsiveWidth(8),
    paddingVertical: responsiveHeight(8),
    paddingHorizontal: responsiveWidth(14),
    borderRadius: responsiveSize(10),
  },
  actionsFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: responsiveHeight(12),
    gap: responsiveWidth(10),
  },
  actionButton: {
    flex: 1,
    paddingVertical: responsiveHeight(13),
    borderRadius: responsiveSize(12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionButtonText: {
    fontSize: responsiveSize(15),
    fontWeight: '600',
  },
  footerSection: {
    alignItems: 'center',
    paddingVertical: responsiveHeight(14),
    gap: responsiveHeight(8),
  },
  footerLinksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: responsiveWidth(18),
  },
  footerLinkText: {
    fontSize: responsiveSize(13),
    fontWeight: '600',
  },
  footerTagline: {
    fontSize: responsiveSize(12),
    opacity: 0.7,
  },
});

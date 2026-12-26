import React, {memo} from 'react';
import {View, Text, TouchableOpacity, StyleSheet} from 'react-native';
import AppDetailsIcon from 'atoms/AppDetailsIcon/AppDetailsIcon';
import images from '@/Assets/Assets';
import {useLocale} from '@/localization';
import {
  LauncherThemes,
  responsiveHeight,
  responsiveSize,
  responsiveWidth,
  useThemeColors,
} from '@/theme';
import {AppItemProps} from '@/Type';

interface DefaultActionsRowProps {
  item: AppItemProps;
  handleRename: (item: AppItemProps) => void;
  handleInfo: (item: AppItemProps) => void;
  handleDelete: (item: AppItemProps) => void;
  handleToggleHide: (item: AppItemProps) => void;
  closeActions: () => void;
}

const EyeToggleIcon: React.FC<{isHidden?: boolean; color: string}> = memo(
  ({isHidden, color}) => (
    <View style={styles.eyeWrapper}>
      <View style={[styles.eyeOutline, {borderColor: color}]}>
        <View style={[styles.eyePupil, {backgroundColor: color}]} />
      </View>
      {!isHidden && <View style={[styles.eyeSlash, {backgroundColor: color}]} />}
    </View>
  ),
);

const DefaultActionsRow: React.FC<DefaultActionsRowProps> = ({
  item,
  handleRename,
  handleInfo,
  handleDelete,
  handleToggleHide,
  closeActions,
}) => {
  const colors = useThemeColors();
  const {t} = useLocale();
  const hideLabel = item.isHidden ? t('unhide') : t('hide');

  return (
    <View style={[styles.container, {backgroundColor: colors.floatingCard}]}>
      <AppDetailsIcon
        image={images.close}
        label={t('close')}
        onPress={closeActions}
        item={item}
        tintColor={colors.textPrimary}
      />
      <AppDetailsIcon
        image={images.edit}
        label={t('rename')}
        onPress={() => handleRename(item)}
        item={item}
        tintColor={colors.textPrimary}
      />
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={hideLabel}
        style={styles.actionButton}
        activeOpacity={0.65}
        onPress={() => handleToggleHide(item)}>
        <EyeToggleIcon isHidden={item.isHidden} color={colors.textPrimary} />
        <Text
          style={[styles.actionLabel, {color: colors.textPrimary}]}
          numberOfLines={1}>
          {hideLabel}
        </Text>
      </TouchableOpacity>
      <AppDetailsIcon
        image={images.info}
        label={t('info')}
        onPress={() => handleInfo(item)}
        item={item}
        tintColor={colors.textPrimary}
      />
      <View
        style={[
          styles.actionSlot,
          (item.isSystemApp || item.isWorkApp) && styles.disabledAction,
        ]}>
        <AppDetailsIcon
          image={images.trash}
          label={t('delete')}
          onPress={() => handleDelete(item)}
          item={item}
          tintColor={colors.textPrimary}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: responsiveWidth(8),
    paddingVertical: responsiveHeight(6),
    borderRadius: responsiveSize(14),
    marginVertical: responsiveHeight(6),
    shadowColor: LauncherThemes.Light.shadow,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  actionButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: responsiveHeight(8),
    paddingHorizontal: responsiveWidth(4),
  },
  actionLabel: {
    fontSize: responsiveSize(11),
    fontWeight: '500',
    marginTop: responsiveHeight(5),
    textAlign: 'center',
  },
  eyeWrapper: {
    width: responsiveSize(22),
    height: responsiveSize(22),
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyeOutline: {
    width: responsiveSize(20),
    height: responsiveSize(12),
    borderRadius: responsiveSize(10),
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyePupil: {
    width: responsiveSize(5),
    height: responsiveSize(5),
    borderRadius: responsiveSize(2.5),
  },
  eyeSlash: {
    position: 'absolute',
    width: responsiveSize(22),
    height: 2,
    borderRadius: 1,
    transform: [{rotate: '-40deg'}],
  },
  actionSlot: {
    flex: 1,
    alignItems: 'center',
  },
  disabledAction: {
    opacity: 0.45,
  },
});

export default memo(DefaultActionsRow);

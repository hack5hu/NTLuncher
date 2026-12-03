import React, {memo, useMemo} from 'react';
import {Text, TouchableOpacity, View} from 'react-native';
import useAppStore from '@/Store/AppStore';
import {resolveHorizontalAlignment} from '@/helper/getAlignmentStyle';
import {useLocale} from '@/localization';
import {responsiveSize, useThemeColors} from '@/theme';
import {styles} from './Styles';
import {AppListProps} from './Types';

const AppListItem: React.FC<AppListProps> = ({
  item,
  onPress,
  onLongPress,
  index,
  horizontalAlign,
}) => {
  const {settingState} = useAppStore();
  const colors = useThemeColors();
  const {t} = useLocale();

  const prefix = `${item.isNew ? '★ ' : ''}${
    item.isWorkApp
      ? t('workAppPrefix')
      : item.isDualApp
      ? t('duplicatePrefix')
      : ''
  }`;

  const {alignItems, textAlign} = useMemo(
    () =>
      resolveHorizontalAlignment(
        horizontalAlign ?? settingState.appAlignmentHorizontal,
      ),
    [horizontalAlign, settingState.appAlignmentHorizontal],
  );

  return (
    <TouchableOpacity
      style={[styles.appItem, {alignItems}]}
      onPress={() => onPress(item)}
      onLongPress={onLongPress ? () => onLongPress(item, index) : undefined}
      delayLongPress={300}>
      <View style={styles.rowContainer}>
        <Text
          style={[
            styles.appLabel,
            {
              fontSize: responsiveSize(Number(settingState.textSize)),
              color: colors.textOnWallpaper,
              textAlign,
            },
          ]}>
          {prefix}
          {item.customLabel || item.label}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

export default memo(AppListItem);

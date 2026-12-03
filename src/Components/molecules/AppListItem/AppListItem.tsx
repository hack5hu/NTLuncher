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
  const textSize = useAppStore(state => state.settingState?.textSize);
  const appAlignmentHorizontal = useAppStore(
    state => state.settingState?.appAlignmentHorizontal,
  );
  const hasNotificationDot = useAppStore(
    state =>
      Boolean(state.settingState?.notificationDots) &&
      Boolean(item.packageName) &&
      (state.notificationPackages || []).includes(item.packageName),
  );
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
      resolveHorizontalAlignment(horizontalAlign ?? appAlignmentHorizontal),
    [horizontalAlign, appAlignmentHorizontal],
  );
  const dotOnLeft = textAlign === 'right';

  return (
    <TouchableOpacity
      style={[styles.appItem, {alignItems}]}
      hitSlop={{top: 6, bottom: 8, left: 12, right: 12}}
      onPress={() => onPress(item)}
      onLongPress={onLongPress ? () => onLongPress(item, index) : undefined}
      delayLongPress={300}>
      <View style={styles.rowContainer}>
        <Text
          style={[
            styles.appLabel,
            {
              fontSize: responsiveSize(Number(textSize)),
              color: colors.textOnWallpaper,
              textAlign,
            },
          ]}>
          {dotOnLeft && hasNotificationDot ? '• ' : ''}
          {prefix}
          {item.customLabel || item.label}
          {!dotOnLeft && hasNotificationDot ? ' •' : ''}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

export default memo(AppListItem);

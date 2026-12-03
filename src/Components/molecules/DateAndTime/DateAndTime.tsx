import React, {memo, useMemo} from 'react';
import {Text, TouchableOpacity, View} from 'react-native';
import useAppStore from '@/Store/AppStore';
import {resolveHorizontalAlignment} from '@/helper/getAlignmentStyle';
import {useLocale} from '@/localization';
import {styles} from './DateAndTime.styles';
import {useDateAndTime} from './useDateAndTime';

const DateAndTime: React.FC = () => {
  const {settingState} = useAppStore();
  const {t} = useLocale();
  const {
    currentTime,
    currentDate,
    screenTime,
    showScreenTime,
    hasUsagePermission,
    textColor,
    openClock,
    openCalendar,
    openScreenTime,
  } = useDateAndTime();

  const {alignItems} = useMemo(
    () => resolveHorizontalAlignment(settingState.appAlignmentHorizontal),
    [settingState.appAlignmentHorizontal],
  );

  return (
    <View style={[styles.container, {alignItems}]}>
      <TouchableOpacity activeOpacity={0.7} onPress={openClock}>
        <Text style={[styles.time, {color: textColor}]}>{currentTime}</Text>
      </TouchableOpacity>

      <TouchableOpacity activeOpacity={0.7} onPress={openCalendar}>
        <Text style={[styles.date, {color: textColor}]}>{currentDate}</Text>
      </TouchableOpacity>

      {showScreenTime && (
        <TouchableOpacity
          activeOpacity={0.7}
          style={styles.screenTimeRow}
          onPress={openScreenTime}>
          <Text style={[styles.screenTimeText, {color: textColor}]}>
            ⏱{' '}
            {hasUsagePermission
              ? screenTime || t('calculating')
              : t('grantScreenTimePermission')}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

export default memo(DateAndTime);

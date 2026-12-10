import React, {memo, useMemo} from 'react';
import {Image, Text, TouchableOpacity, View} from 'react-native';
import images from '@/Assets/Assets';
import {DateTimeVisibility} from '@/Constants/ConstantVar';
import useAppStore from '@/Store/AppStore';
import {resolveHorizontalAlignment} from '@/helper/getAlignmentStyle';
import {useLocale} from '@/localization';
import {styles} from './DateAndTime.styles';
import {useDateAndTime} from './useDateAndTime';

interface DateAndTimeProps {
  onLongPressTime?: () => void;
  onLongPressDate?: () => void;
  onLongPressScreenTime?: () => void;
}

const DateAndTime: React.FC<DateAndTimeProps> = ({
  onLongPressTime,
  onLongPressDate,
  onLongPressScreenTime,
}) => {
  const appAlignmentHorizontal = useAppStore(
    state => state.settingState?.appAlignmentHorizontal,
  );
  const showDateTime = useAppStore(
    state => state.settingState?.showDateTime,
  );
  const isDateOnly = showDateTime === DateTimeVisibility.DATE_ONLY;
  const {t} = useLocale();
  const {
    currentTime,
    currentDate,
    batteryLevel,
    isCharging,
    screenTime,
    screenTimeLimitLabel,
    isOverLimit,
    screenTimeColor,
    showScreenTime,
    hasUsagePermission,
    textColor,
    openClock,
    openCalendar,
    openScreenTime,
  } = useDateAndTime(onLongPressTime, onLongPressDate);

  const {alignItems} = useMemo(
    () => resolveHorizontalAlignment(appAlignmentHorizontal),
    [appAlignmentHorizontal],
  );

  const periodMatch = currentTime.match(/^(.*?)\s+(AM|PM)$/i);
  const timeDigits = periodMatch ? periodMatch[1] : currentTime;
  const timePeriod = periodMatch ? periodMatch[2].toUpperCase() : '';

  return (
    <View style={[styles.container, {alignItems}]}>
      {!isDateOnly && (
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={openClock}
          onLongPress={onLongPressTime}
          delayLongPress={400}>
          <Text style={[styles.time, {color: textColor}]}>
            {timeDigits}
            {timePeriod ? (
              <Text style={[styles.timePeriod, {color: textColor}]}>
                {` ${timePeriod}`}
              </Text>
            ) : null}
          </Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity
        activeOpacity={0.7}
        onPress={openCalendar}
        onLongPress={onLongPressDate}
        delayLongPress={400}
        style={styles.dateRow}>
        <Text style={[styles.date, {color: textColor}]}>
          {batteryLevel !== null
            ? `${currentDate} · ${batteryLevel}%`
            : currentDate}
        </Text>
        {batteryLevel !== null && isCharging && (
          <Image
            source={images.charging}
            style={[styles.chargingIcon, {tintColor: textColor}]}
          />
        )}
      </TouchableOpacity>

      {showScreenTime && (
        <TouchableOpacity
          activeOpacity={0.7}
          style={styles.screenTimeRow}
          onPress={openScreenTime}
          onLongPress={onLongPressScreenTime}
          delayLongPress={400}>
          <Text
            style={[
              styles.screenTimeText,
              isOverLimit && styles.screenTimeTextWarning,
              {color: hasUsagePermission ? screenTimeColor : textColor},
            ]}>
            {hasUsagePermission
              ? screenTime
                ? `${isOverLimit ? '⚠' : '⏱'} ${t('screenTimeLabel')}: ${screenTime}${
                    screenTimeLimitLabel ? ` / ${screenTimeLimitLabel}` : ''
                  }${isOverLimit ? ` · ${t('screenTimeLimitReached')}` : ''}`
                : `⏱ ${t('calculating')}`
              : `⏱ ${t('grantScreenTimePermission')}`}
          </Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

export default memo(DateAndTime);

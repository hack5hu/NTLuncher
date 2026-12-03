import React, {memo} from 'react';
import {FlatList, Switch, Text, TouchableOpacity, View} from 'react-native';
import {
  ActionStatus,
  DEFAULT_SETTINGS,
  SettingKey,
  SettingOptionType,
} from '@/Constants/ConstantVar';
import useAppStore from '@/Store/AppStore';
import {AppLanguage, LANGUAGE_OPTIONS, useLocale} from '@/localization';
import {EN_STRINGS} from '@/localization/translations/en';
import {responsiveSize, useThemeColors} from '@/theme';
import {SettingOption} from 'organism/SettingsPage/settingsConfig';
import {styles} from 'organism/SettingsPage/Styles';

export interface SettingOptionRowProps {
  option: SettingOption;
  value: boolean | number | string;
  isPickerActive: boolean;
  pickerValues: Array<string | number>;
  actionStatus: ActionStatus | null;
  getAppLabel: (pkgValue: unknown) => string;
  onTogglePicker: (key: SettingKey) => void;
  onChangeValue: (key: SettingKey, val: boolean | number | string) => void;
  onPickGestureApp: (key: string) => void;
  onRunAction: (option: SettingOption) => void;
}

const getDisplayValue = (key: SettingKey, val: unknown): string => {
  const resolved = val ?? DEFAULT_SETTINGS[key];
  if (key === SettingKey.LANGUAGE) {
    return (
      LANGUAGE_OPTIONS.find(opt => opt.code === String(resolved))?.label ??
      String(resolved)
    );
  }
  return String(resolved);
};

const ACTION_STATUS_KEYS = {
  [ActionStatus.REFRESHING]: 'refreshing',
  [ActionStatus.UPDATED]: 'updated',
  [ActionStatus.FAILED]: 'failed',
} as const;

const renderOptionLabel = (
  title: string,
  titleColor: string,
  subtitle?: string,
  subtitleColor?: string,
  titleSize?: number,
  subtitleSize?: number,
) => (
  <View style={styles.optionLabelGroup}>
    <Text
      style={[
        styles.optionTitle,
        {color: titleColor},
        titleSize !== undefined && {fontSize: titleSize},
      ]}>
      {title}
    </Text>
    {subtitle ? (
      <Text
        style={[
          styles.optionSubtitle,
          {color: subtitleColor},
          subtitleSize !== undefined && {
            fontSize: subtitleSize,
            lineHeight: Math.round(subtitleSize * 1.35),
          },
        ]}>
        {subtitle}
      </Text>
    ) : null}
  </View>
);

const SettingOptionRow: React.FC<SettingOptionRowProps> = ({
  option, value, isPickerActive, pickerValues, actionStatus, getAppLabel,
  onTogglePicker, onChangeValue, onPickGestureApp, onRunAction,
}) => {
  const colors = useThemeColors();
  const {language, t} = useLocale();
  const storedTextSize = useAppStore(state => state.settingState?.textSize);
  const delta = Math.max(-4, Math.min(8, (Number(storedTextSize) || 16) - 16));
  const titleSize = responsiveSize(15 + delta);
  const subtitleSize = responsiveSize(12 + Math.round(delta * 0.75));
  const valueSize = responsiveSize(14 + Math.round(delta * 0.75));
  const translatedTitle = t(option.titleKey);
  const title =
    option.key === SettingKey.LANGUAGE && language !== AppLanguage.EN
      ? `${EN_STRINGS[option.titleKey]} / ${translatedTitle}`
      : translatedTitle;
  const subtitle = option.subtitleKey ? t(option.subtitleKey) : undefined;

  switch (option.type) {
    case SettingOptionType.TOGGLE:
      return (
        <>
          {renderOptionLabel(
            title,
            colors.textPrimary,
            subtitle,
            colors.textSecondary,
            titleSize,
            subtitleSize,
          )}
          <Switch
            value={Boolean(value)}
            trackColor={{false: colors.switchTrackOff, true: colors.switchTrackOn}}
            thumbColor={colors.switchThumb}
            onValueChange={val => {
              onChangeValue(option.key, val);
              if (option.onPressAction && val) option.onPressAction();
            }}
          />
        </>
      );

    case SettingOptionType.PICKER:
      return isPickerActive ? (
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={pickerValues}
          keyExtractor={(item, index) => `${option.key}-${index}`}
          contentContainerStyle={styles.pickerListContainer}
          renderItem={({item}) => {
            const isSelected = String(value) === String(item);
            return (
              <TouchableOpacity
                style={[
                  styles.pickerOption,
                  {backgroundColor: isSelected ? colors.chipSelected : colors.chip},
                ]}
                onPress={() => onChangeValue(option.key, item)}>
                <Text
                  style={[
                    styles.optionValue,
                    {color: isSelected ? colors.chipSelectedText : colors.textPrimary},
                    option.key === SettingKey.TEXT_SIZE && {
                      fontSize: responsiveSize(Number(item)),
                    },
                  ]}>
                  {option.key === SettingKey.TEXT_SIZE
                    ? `${t('textSample')} (${item})`
                    : getDisplayValue(option.key, item)}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      ) : (
        <TouchableOpacity
          style={styles.pickerTriggerRow}
          onPress={() => onTogglePicker(option.key)}>
          {renderOptionLabel(
            title,
            colors.textPrimary,
            subtitle,
            colors.textSecondary,
            titleSize,
            subtitleSize,
          )}
          <Text
            style={[
              styles.optionValue,
              {color: colors.textSecondary, fontSize: valueSize},
            ]}>
            {getDisplayValue(option.key, value)}
          </Text>
        </TouchableOpacity>
      );

    case SettingOptionType.SELECTOR: {
      const defaultVal = DEFAULT_SETTINGS[option.key];
      const isModified = String(value) !== String(defaultVal);
      return (
        <View style={styles.pickerTriggerRow}>
          <TouchableOpacity
            style={styles.optionLabelGroup}
            onPress={() => onPickGestureApp(option.key)}>
            <Text
              style={[
                styles.optionTitle,
                {color: colors.textPrimary, fontSize: titleSize},
              ]}>
              {title}
            </Text>
          </TouchableOpacity>
          <View style={styles.selectorRightGroup}>
            {isModified && (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`Reset ${title}`}
                style={[styles.resetChip, {backgroundColor: colors.chip}]}
                onPress={() => onChangeValue(option.key, defaultVal)}>
                <Text
                  style={[styles.resetChipText, {color: colors.textPrimary}]}>
                  {t('reset')}
                </Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={() => onPickGestureApp(option.key)}>
              <Text
                style={[
                  styles.optionValue,
                  {color: colors.textSecondary, fontSize: valueSize},
                ]}
                numberOfLines={1}>
                {getAppLabel(value)}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    case SettingOptionType.ACTION: {
      const statusLabel = actionStatus
        ? t(ACTION_STATUS_KEYS[actionStatus])
        : option.actionLabelKey
        ? t(option.actionLabelKey)
        : t('run');
      return (
        <TouchableOpacity
          style={styles.pickerTriggerRow}
          disabled={actionStatus === ActionStatus.REFRESHING}
          onPress={() => onRunAction(option)}>
          {renderOptionLabel(
            title,
            colors.textPrimary,
            subtitle,
            colors.textSecondary,
            titleSize,
            subtitleSize,
          )}
          <Text
            style={[
              styles.optionValue,
              {color: colors.textSecondary, fontSize: valueSize},
            ]}>
            {statusLabel}
          </Text>
        </TouchableOpacity>
      );
    }

    default:
      return (
        <>
          <Text
            style={[
              styles.optionTitle,
              {color: colors.textPrimary, fontSize: titleSize},
            ]}>
            {title}
          </Text>
          <Text
            style={[
              styles.optionValue,
              {color: colors.textSecondary, fontSize: valueSize},
            ]}>
            {String(value)}
          </Text>
        </>
      );
  }
};

export default memo(SettingOptionRow);

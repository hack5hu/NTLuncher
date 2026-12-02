import React, {memo} from 'react';
import {FlatList, Switch, Text, TouchableOpacity, View} from 'react-native';
import {DEFAULT_SETTINGS, SettingKey} from '../../../Constants/ConstantVar';
import {LauncherColorPalette} from '../../../theme';
import {SettingOption} from '../../organisms/SettingsPage/settingsConfig';
import {styles} from '../../organisms/SettingsPage/Styles';

interface OptionLabelProps {
  title: string;
  subtitle?: string;
  palette: LauncherColorPalette;
}

const OptionLabel: React.FC<OptionLabelProps> = ({title, subtitle, palette}) => (
  <View style={styles.optionLabelGroup}>
    <Text style={[styles.optionTitle, {color: palette.textPrimary}]}>
      {title}
    </Text>
    {subtitle ? (
      <Text style={[styles.optionSubtitle, {color: palette.textSecondary}]}>
        {subtitle}
      </Text>
    ) : null}
  </View>
);

interface SettingOptionRowProps {
  option: SettingOption;
  value: boolean | number | string;
  activePickerKey: SettingKey | null;
  setActivePickerKey: React.Dispatch<React.SetStateAction<SettingKey | null>>;
  getPickerValues: (key: SettingKey) => (string | number)[];
  handleChange: (key: SettingKey, value: boolean | string | number) => void;
  onPickGestureApp: (key: string) => void;
  getAppLabel: (pkgValue: unknown) => string;
  actionStatus: string | null;
  onRunAction: (option: SettingOption) => void;
  themePalette: LauncherColorPalette;
}

const SettingOptionRow: React.FC<SettingOptionRowProps> = ({
  option,
  value,
  activePickerKey,
  setActivePickerKey,
  getPickerValues,
  handleChange,
  onPickGestureApp,
  getAppLabel,
  actionStatus,
  onRunAction,
  themePalette,
}) => {
  switch (option.type) {
    case 'toggle':
      return (
        <>
          <OptionLabel
            title={option.title}
            subtitle={option.subtitle}
            palette={themePalette}
          />
          <Switch
            value={Boolean(value)}
            trackColor={{
              false: themePalette.switchTrackOff,
              true: themePalette.switchTrackOn,
            }}
            thumbColor={themePalette.switchThumb}
            onValueChange={val => {
              handleChange(option.key, val);
              if (option.onPressAction && val) option.onPressAction();
            }}
          />
        </>
      );

    case 'picker':
      if (activePickerKey === option.key) {
        return (
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={getPickerValues(option.key)}
            keyExtractor={(item, index) => `${option.key}-${index}`}
            contentContainerStyle={styles.pickerListContainer}
            renderItem={({item}) => {
              const isSelected = String(value) === String(item);
              const chipBg = isSelected ? themePalette.chipSelected : themePalette.chip;
              const chipColor = isSelected
                ? themePalette.chipSelectedText
                : themePalette.textPrimary;
              const fontSizeStyle =
                option.key === SettingKey.TEXT_SIZE ? {fontSize: Number(item)} : undefined;
              return (
                <TouchableOpacity
                  style={[styles.pickerOption, {backgroundColor: chipBg}]}
                  onPress={() => handleChange(option.key, item)}>
                  <Text style={[styles.optionValue, {color: chipColor}, fontSizeStyle]}>
                    {option.key === SettingKey.TEXT_SIZE ? 'Text' : item}
                  </Text>
                </TouchableOpacity>
              );
            }}
          />
        );
      }
      return (
        <TouchableOpacity
          style={styles.pickerTriggerRow}
          onPress={() =>
            setActivePickerKey(prev => (prev === option.key ? null : option.key))
          }>
          <OptionLabel
            title={option.title}
            subtitle={option.subtitle}
            palette={themePalette}
          />
          <Text style={[styles.optionValue, {color: themePalette.textSecondary}]}>
            {String(value)}
          </Text>
        </TouchableOpacity>
      );

    case 'selector': {
      const defaultVal = DEFAULT_SETTINGS[option.key];
      const isModified = String(value) !== String(defaultVal);
      return (
        <View style={styles.pickerTriggerRow}>
          <TouchableOpacity
            style={styles.optionLabelGroup}
            onPress={() => onPickGestureApp(option.key)}>
            <Text style={[styles.optionTitle, {color: themePalette.textPrimary}]}>
              {option.title}
            </Text>
          </TouchableOpacity>
          <View style={styles.selectorRightGroup}>
            {isModified && (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`Reset ${option.title}`}
                style={[styles.resetChip, {backgroundColor: themePalette.chip}]}
                onPress={() => handleChange(option.key, defaultVal)}>
                <Text style={[styles.resetChipText, {color: themePalette.textPrimary}]}>
                  Reset
                </Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={() => onPickGestureApp(option.key)}>
              <Text
                style={[styles.optionValue, {color: themePalette.textSecondary}]}
                numberOfLines={1}>
                {getAppLabel(value)}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    case 'action':
      return (
        <TouchableOpacity
          style={styles.pickerTriggerRow}
          disabled={actionStatus === 'Refreshing...'}
          onPress={() => onRunAction(option)}>
          <Text style={[styles.optionTitle, {color: themePalette.textPrimary}]}>
            {option.title}
          </Text>
          <Text style={[styles.optionValue, {color: themePalette.textSecondary}]}>
            {actionStatus || option.actionLabel || 'Run'}
          </Text>
        </TouchableOpacity>
      );

    default:
      return (
        <>
          <Text style={[styles.optionTitle, {color: themePalette.textPrimary}]}>
            {option.title}
          </Text>
          <Text style={[styles.optionValue, {color: themePalette.textSecondary}]}>
            {String(value)}
          </Text>
        </>
      );
  }
};

export default memo(SettingOptionRow);

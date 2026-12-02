import React, {memo, useCallback, useMemo, useState} from 'react';
import {Modal, ScrollView, Text, TouchableOpacity, View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {DEFAULT_SETTINGS} from '../../../Constants/ConstantVar';
import useAppStore from '../../../Store/AppStore';
import {AppItemProps} from '../../../Type';
import {useThemeColors} from '../../../theme';
import SettingOptionRow from '../../molecules/SettingOptionRow/SettingOptionRow';
import {styles} from './Styles';
import {getSettingsSections, SettingOption} from './settingsConfig';
import {useSettings} from './useSettings';

const DEFAULT_PACKAGE_LABELS: Record<string, string> = {
  AppDrawer: 'App Drawer',
  Notifications: 'Notifications',
  'com.android.settings': 'Settings',
  'com.android.vending': 'Play Store',
};

interface SettingsModalProps {
  visible: boolean;
  closeSettingsModal: () => void;
  onPickGestureApp: (key: string) => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({
  visible,
  closeSettingsModal,
  onPickGestureApp,
}) => {
  const insets = useSafeAreaInsets();
  const {
    settingState,
    setSettingState,
    activePickerKey,
    setActivePickerKey,
    getPickerValues,
    handleChange,
  } = useSettings(visible);

  const rawApps = useAppStore(state => state.apps);
  const apps = useMemo<AppItemProps[]>(() => rawApps || [], [rawApps]);
  const settingsSections = useMemo(() => getSettingsSections(), []);
  const themePalette = useThemeColors();
  const [actionStatus, setActionStatus] = useState<string | null>(null);

  const getAppLabel = useCallback(
    (pkgValue: unknown): string => {
      if (!pkgValue) return 'Select an App';
      const pkg = String(pkgValue);
      const matched = apps.find(app => app.packageName === pkg);
      if (matched) return matched.customLabel || matched.label;
      return DEFAULT_PACKAGE_LABELS[pkg] ?? pkg;
    },
    [apps],
  );

  const handleRunAction = useCallback(async (option: SettingOption) => {
    if (!option.onPressAction) return;
    setActionStatus('Refreshing...');
    try {
      await Promise.resolve(option.onPressAction());
      setActionStatus('Updated');
      setTimeout(() => setActionStatus(null), 1500);
    } catch {
      setActionStatus('Failed');
      setTimeout(() => setActionStatus(null), 1500);
    }
  }, []);

  return (
    <Modal
      animationType="slide"
      transparent
      visible={visible}
      onRequestClose={closeSettingsModal}>
      <View
        style={[
          styles.modalContainer,
          {
            paddingTop: Math.max(insets.top + 12, 28),
            paddingBottom: Math.max(insets.bottom + 12, 24),
          },
        ]}>
        <View
          style={[
            styles.modalContent,
            {backgroundColor: themePalette.transparent},
          ]}>
          <View style={styles.headerRow}>
            <Text
              style={[
                styles.headerTitle,
                {color: themePalette.textOnWallpaper},
              ]}>
              Settings
            </Text>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {settingsSections.map((section, idx) => (
              <View key={idx} style={styles.section}>
                <Text
                  style={[
                    styles.sectionTitle,
                    styles.sectionTitleOpacity,
                    {color: themePalette.textOnWallpaper},
                  ]}>
                  {section.title}
                </Text>
                <View
                  style={[
                    styles.sectionCard,
                    {backgroundColor: themePalette.translucentCard},
                  ]}>
                  {section.options.map((option, optIdx) => (
                    <View key={optIdx} style={styles.optionContainer}>
                      <SettingOptionRow
                        option={option}
                        value={settingState[option.key]}
                        activePickerKey={activePickerKey}
                        setActivePickerKey={setActivePickerKey}
                        getPickerValues={getPickerValues}
                        handleChange={handleChange}
                        onPickGestureApp={onPickGestureApp}
                        getAppLabel={getAppLabel}
                        actionStatus={actionStatus}
                        onRunAction={handleRunAction}
                        themePalette={themePalette}
                      />
                    </View>
                  ))}
                </View>
              </View>
            ))}
          </ScrollView>

          <View style={styles.actionsFooter}>
            <TouchableOpacity
              style={[
                styles.actionButton,
                {backgroundColor: themePalette.dangerBg},
              ]}
              onPress={() => {
                setSettingState(DEFAULT_SETTINGS);
                closeSettingsModal();
              }}>
              <Text
                style={[
                  styles.actionButtonText,
                  {color: themePalette.dangerText},
                ]}>
                Reset
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.actionButton,
                {backgroundColor: themePalette.primaryButtonBg},
              ]}
              onPress={closeSettingsModal}>
              <Text
                style={[
                  styles.actionButtonText,
                  {color: themePalette.primaryButtonText},
                ]}>
                Close
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default memo(SettingsModal);

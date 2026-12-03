import React, {memo, useCallback, useMemo, useState} from 'react';
import {
  Linking,
  Modal,
  ScrollView,
  Share,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  ActionStatus,
  DEFAULT_SETTINGS,
  GestureActionTarget,
  SettingKey,
} from '@/Constants/ConstantVar';
import useAppStore from '@/Store/AppStore';
import {AppItemProps} from '@/Type';
import {useLocale} from '@/localization';
import {responsiveHeight, responsiveSize, useThemeColors} from '@/theme';
import SettingOptionRow from 'molecule/SettingOptionRow/SettingOptionRow';
import {styles} from './Styles';
import {getSettingsSections, SettingOption} from './settingsConfig';
import {useSettings} from './useSettings';

const DEFAULT_PACKAGE_LABELS: Record<string, string> = {
  [GestureActionTarget.APP_DRAWER]: 'App Drawer',
  [GestureActionTarget.NOTIFICATIONS]: 'Notifications',
  [GestureActionTarget.ANDROID_SETTINGS]: 'Settings',
  [GestureActionTarget.PLAY_STORE]: 'Play Store',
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

  const storedApps = useAppStore(state => state.apps);
  const apps: AppItemProps[] = useMemo(() => storedApps || [], [storedApps]);
  const settingsSections = useMemo(() => getSettingsSections(), []);
  const themePalette = useThemeColors();
  const {t} = useLocale();
  const [actionStatus, setActionStatus] = useState<ActionStatus | null>(null);
  const textSizeDelta = Math.max(
    -4,
    Math.min(8, (Number(settingState.textSize) || 16) - 16),
  );

  const getAppLabel = useCallback(
    (pkgValue: unknown): string => {
      if (!pkgValue) return t('selectAnApp');
      const pkg = String(pkgValue);
      const matched = apps.find(app => app.packageName === pkg);
      if (matched) return matched.customLabel || matched.label;
      if (pkg === GestureActionTarget.APP_DRAWER) return t('appDrawer');
      if (pkg === GestureActionTarget.NOTIFICATIONS) return t('notifications');
      if (pkg === GestureActionTarget.ANDROID_SETTINGS) return t('settings');
      if (pkg === GestureActionTarget.PLAY_STORE) return t('playStore');
      return DEFAULT_PACKAGE_LABELS[pkg] ?? pkg;
    },
    [apps, t],
  );

  const handleTogglePicker = useCallback(
    (key: SettingKey) => {
      setActivePickerKey(prev => (prev === key ? null : key));
    },
    [setActivePickerKey],
  );

  const handleRunAction = useCallback(async (option: SettingOption) => {
    if (!option.onPressAction) return;
    setActionStatus(ActionStatus.REFRESHING);
    try {
      await Promise.resolve(option.onPressAction());
      setActionStatus(ActionStatus.UPDATED);
      setTimeout(() => setActionStatus(null), 1500);
    } catch {
      setActionStatus(ActionStatus.FAILED);
      setTimeout(() => setActionStatus(null), 1500);
    }
  }, []);

  return (
    <Modal
      animationType="slide"
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      visible={visible}
      onRequestClose={closeSettingsModal}>
      <View
        style={[
          styles.modalContainer,
          {
            paddingTop:
              settingState.statusBarOnTop !== false
                ? Math.max(
                    insets.top + responsiveHeight(12),
                    responsiveHeight(28),
                  )
                : responsiveHeight(12),
            paddingBottom: Math.max(
              insets.bottom + responsiveHeight(12),
              responsiveHeight(24),
            ),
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
                {
                  color: themePalette.textOnWallpaper,
                  fontSize: responsiveSize(22 + Math.round(textSizeDelta * 0.75)),
                },
              ]}>
              {t('settings')}
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t('appInfo')}
              style={[
                styles.infoButton,
                {backgroundColor: themePalette.actionPillBg},
              ]}
              onPress={() => Linking.openSettings().catch(() => {})}>
              <Text
                style={[
                  styles.infoButtonText,
                  {color: themePalette.textOnWallpaper},
                ]}>
                i
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {settingsSections.map((section, idx) => (
              <View key={idx} style={styles.section}>
                <Text
                  style={[
                    styles.sectionTitle,
                    styles.sectionTitleOpacity,
                    {
                      color: themePalette.textOnWallpaper,
                      fontSize: responsiveSize(
                        13 + Math.round(textSizeDelta * 0.5),
                      ),
                    },
                  ]}>
                  {t(section.titleKey)}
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
                        value={settingState[option.key] ?? DEFAULT_SETTINGS[option.key]}
                        isPickerActive={activePickerKey === option.key}
                        pickerValues={getPickerValues(option.key)}
                        actionStatus={actionStatus}
                        getAppLabel={getAppLabel}
                        onTogglePicker={handleTogglePicker}
                        onChangeValue={handleChange}
                        onPickGestureApp={onPickGestureApp}
                        onRunAction={handleRunAction}
                      />
                    </View>
                  ))}
                </View>
              </View>
            ))}

            <View style={styles.footerSection}>
              <View style={styles.footerLinksRow}>
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() =>
                    Share.share({
                      message:
                        'Check out NTLuncher — a fast, minimal, ad-free Android launcher.',
                    }).catch(() => {})
                  }>
                  <Text
                    style={[
                      styles.footerLinkText,
                      {color: themePalette.textOnWallpaper},
                    ]}>
                    {t('share')}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() =>
                    Linking.openURL(
                      'https://play.google.com/store/apps/details?id=com.dummy',
                    ).catch(() => {})
                  }>
                  <Text
                    style={[
                      styles.footerLinkText,
                      {color: themePalette.textOnWallpaper},
                    ]}>
                    {t('rate')}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() =>
                    Linking.openURL(
                      'https://github.com/tanujnotes/olauncher/blob/main/PRIVACY.md',
                    ).catch(() => {})
                  }>
                  <Text
                    style={[
                      styles.footerLinkText,
                      {color: themePalette.textOnWallpaper},
                    ]}>
                    {t('privacy')}
                  </Text>
                </TouchableOpacity>
              </View>
              <Text
                style={[
                  styles.footerTagline,
                  {color: themePalette.textOnWallpaper},
                ]}>
                {t('aboutTagline')}
              </Text>
            </View>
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
                {t('reset')}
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
                {t('close')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default memo(SettingsModal);

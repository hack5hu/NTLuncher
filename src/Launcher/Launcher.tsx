import React, {memo} from 'react';
import {
  FlatList,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import WallpaperBackground from 'atoms/WallpaperBackground/WallpaperBackground';
import AppListItem from 'molecule/AppListItem/AppListItem';
import DateAndTime from 'molecule/DateAndTime/DateAndTime';
import SettingsModal from 'organism/SettingsPage/SettingsPage';
import AppListModal from 'templates/AppListModal/AppListModal';
import {DateTimeVisibility, SettingKey} from '@/Constants/ConstantVar';
import {useLocale} from '@/localization';
import {isDarkThemeMode, responsiveHeight, useThemeColors} from '@/theme';
import {styles} from './Launcher.styles';
import {useLauncher} from './useLauncher';

const LauncherScreen: React.FC = () => {
  const {
    insets,
    visibleHomeApps,
    settingState,
    isAppListVisible,
    isLauncherAppModalVisible,
    isSettingsModalVisible,
    replaceAppIndex,
    gesturePickKey,
    directPickKey,
    openHiddenOnLaunch,
    panResponder,
    alignmentStyle,
    dateTimeAlignment,
    launchApp,
    selectAppForHome,
    openSettings,
    closeSettings,
    openDefaultLauncherSettings,
    openGestureAppPicker,
    openDirectAppPicker,
    handleModalAppSelect,
    handleCloseAppModal,
    handleHomeBackgroundPress,
    dismissDefaultLauncherPrompt,
  } = useLauncher();
  const colors = useThemeColors();
  const {t} = useLocale();

  const overlayVisibilityStyle =
    isAppListVisible || isSettingsModalVisible
      ? styles.hiddenOverlay
      : styles.visibleOverlay;

  return (
    <View style={styles.container} {...panResponder.panHandlers}>
      <WallpaperBackground />

      <TouchableWithoutFeedback
        testID="home-bg-touch"
        onPress={handleHomeBackgroundPress}
        onLongPress={openSettings}
        delayLongPress={500}>
        <View style={StyleSheet.absoluteFill} />
      </TouchableWithoutFeedback>
      <StatusBar
        animated={false}
        barStyle={
          isDarkThemeMode(settingState.themeMode)
            ? 'light-content'
            : 'dark-content'
        }
        hidden={!settingState.statusBarOnTop}
      />

      {settingState.showDateTime !== false &&
        settingState.showDateTime !== DateTimeVisibility.OFF && (
        <View
          style={[
            styles.dateTimeContainer,
            dateTimeAlignment,
            overlayVisibilityStyle,
          ]}>
          <DateAndTime
            onLongPressTime={() => openDirectAppPicker(SettingKey.CLOCK_APP)}
            onLongPressDate={() => openDirectAppPicker(SettingKey.CALENDAR_APP)}
            onLongPressScreenTime={() =>
              openDirectAppPicker(SettingKey.SCREEN_TIME_APP)
            }
          />
        </View>
      )}

      <View
        style={[
          styles.bottomContainer,
          alignmentStyle,
          overlayVisibilityStyle,
        ]}>
        <FlatList
          data={visibleHomeApps}
          keyExtractor={(item, slotIndex) =>
            `home-slot-${slotIndex}-${item.packageName || 'empty'}`
          }
          renderItem={({item, index}) => (
            <AppListItem
              item={item}
              index={index}
              onPress={launchApp}
              onLongPress={() => selectAppForHome(index)}
            />
          )}
        />
      </View>

      {!settingState.isDefaultLauncher &&
        !settingState.hideDefaultLauncherPrompt && (
        <TouchableOpacity
          testID="set-default-launcher-btn"
          activeOpacity={0.8}
          onPress={openDefaultLauncherSettings}
          onLongPress={dismissDefaultLauncherPrompt}
          delayLongPress={500}
          style={[
            styles.defaultLauncherBtn,
            {
              bottom: Math.max(
                insets.bottom + responsiveHeight(20),
                responsiveHeight(28),
              ),
              backgroundColor: colors.floatingCard,
            },
            overlayVisibilityStyle,
          ]}>
          <Text style={[styles.defaultLauncherText, {color: colors.textPrimary}]}>
            {t('setDefaultLauncher')}
          </Text>
        </TouchableOpacity>
      )}

      <AppListModal
        onAppSelect={handleModalAppSelect}
        closeModal={handleCloseAppModal}
        isModalVisible={isLauncherAppModalVisible}
        fromSettingsModal={Boolean(gesturePickKey)}
        isSelectingApp={
          Boolean(gesturePickKey) ||
          Boolean(directPickKey) ||
          replaceAppIndex !== null
        }
        initialShowHidden={openHiddenOnLaunch}
      />

      <SettingsModal
        visible={isSettingsModalVisible}
        closeSettingsModal={closeSettings}
        onPickGestureApp={openGestureAppPicker}
      />
    </View>
  );
};

export default memo(LauncherScreen);

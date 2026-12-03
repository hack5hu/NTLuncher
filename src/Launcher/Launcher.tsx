import React, {memo} from 'react';
import {
  FlatList,
  StatusBar,
  StyleSheet,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import WallpaperBackground from 'atoms/WallpaperBackground/WallpaperBackground';
import AppListItem from 'molecule/AppListItem/AppListItem';
import DateAndTime from 'molecule/DateAndTime/DateAndTime';
import SettingsModal from 'organism/SettingsPage/SettingsPage';
import AppListModal from 'templates/AppListModal/AppListModal';
import {styles} from './Launcher.styles';
import {useLauncher} from './useLauncher';

const LauncherScreen: React.FC = () => {
  const {
    visibleHomeApps,
    settingState,
    isAppListVisible,
    isLauncherAppModalVisible,
    isSettingsModalVisible,
    gesturePickKey,
    openHiddenOnLaunch,
    panResponder,
    alignmentStyle,
    dateTimeAlignment,
    launchApp,
    selectAppForHome,
    openSettings,
    closeSettings,
    openGestureAppPicker,
    handleModalAppSelect,
    handleCloseAppModal,
    handleHomeBackgroundPress,
  } = useLauncher();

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
      <StatusBar hidden={!settingState.statusBarOnTop} />

      {settingState.showDateTime !== false && (
        <View
          style={[
            styles.dateTimeContainer,
            dateTimeAlignment,
            overlayVisibilityStyle,
          ]}>
          <DateAndTime />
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

      <AppListModal
        onAppSelect={handleModalAppSelect}
        closeModal={handleCloseAppModal}
        isModalVisible={isLauncherAppModalVisible}
        fromSettingsModal={Boolean(gesturePickKey)}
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

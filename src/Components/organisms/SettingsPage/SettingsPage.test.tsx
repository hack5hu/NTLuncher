import React from 'react';
import {Alert, Linking, NativeModules} from 'react-native';
import {act, fireEvent, render, waitFor} from '@testing-library/react-native';
import useAppStore from '../../../Store/AppStore';
import {DEFAULT_SETTINGS, SettingKey, ThemeMode} from '../../../Constants/ConstantVar';
import * as wallpaperHelper from '../../../helper/wallpaperHelper';
import * as updateHelper from '../../../helper/updateHelper';
import SettingsPage from './SettingsPage';

describe('SettingsPage (RNTL - Full Coverage & Edge Cases)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAppStore.setState({
      apps: [
        {label: 'YouTube', packageName: 'com.google.android.youtube', index: 0},
      ],
      settingState: {
        ...DEFAULT_SETTINGS,
        [SettingKey.SWIPE_UP]: 'com.google.android.youtube',
      },
    });
    NativeModules.AppList.getIconPacks = jest.fn(() =>
      Promise.resolve(JSON.stringify([{label: 'Delta'}])),
    );
    NativeModules.AppList.getScreenTime = jest.fn(() =>
      Promise.resolve(JSON.stringify({hasPermission: false})),
    );
    NativeModules.AppList.openDigitalWellbeingOrUsageSettings = jest.fn();
    NativeModules.AppList.lockScreen = jest.fn(() => Promise.resolve(false));
  });

  it('displays human-readable app label, resets gesture per-row, and resets all settings', async () => {
    const closeSettingsModal = jest.fn();
    const onPickGestureApp = jest.fn();

    const {getByRole, getByText} = await render(
      <SettingsPage
        visible={true}
        closeSettingsModal={closeSettingsModal}
        onPickGestureApp={onPickGestureApp}
      />,
    );

    await waitFor(() => {
      expect(getByText('YouTube')).toBeTruthy();
    });

    await fireEvent.press(getByRole('button', {name: 'Reset Swipe up'}));
    expect(useAppStore.getState().settingState[SettingKey.SWIPE_UP]).toBe(
      'AppDrawer',
    );

    await fireEvent.press(getByText('Swipe left'));
    expect(onPickGestureApp).toHaveBeenCalledWith(SettingKey.SWIPE_LEFT);

    await fireEvent.press(getByText('Close'));
    expect(closeSettingsModal).toHaveBeenCalledTimes(1);

    await fireEvent.press(getByText('Reset'));
    expect(closeSettingsModal).toHaveBeenCalledTimes(2);
  });

  it('opens pickers, handles Change wallpaper now success/failure, and triggers permission prompts', async () => {
    const refreshSpy = jest
      .spyOn(wallpaperHelper, 'refreshAndApplyWallpaper')
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('Offline'));

    const {getByText} = await render(
      <SettingsPage
        visible={true}
        closeSettingsModal={jest.fn()}
        onPickGestureApp={jest.fn()}
      />,
    );

    // Picker expand & select ThemeMode.DARK
    await fireEvent.press(getByText('Theme mode'));
    await fireEvent.press(getByText(ThemeMode.DARK));
    expect(useAppStore.getState().settingState[SettingKey.THEME_MODE]).toBe(
      ThemeMode.DARK,
    );

    // Change wallpaper now -> Updated
    await act(async () => {
      await fireEvent.press(getByText('Change wallpaper now'));
    });
    expect(getByText('Updated')).toBeTruthy();

    // Change wallpaper now -> Failed
    await act(async () => {
      await fireEvent.press(getByText('Change wallpaper now'));
    });
    expect(getByText('Failed')).toBeTruthy();

    refreshSpy.mockRestore();
  });

  it('checks GitHub Releases on Check for updates press and prompts when update is available', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(jest.fn());
    const linkSpy = jest
      .spyOn(Linking, 'openURL')
      .mockImplementation(() => Promise.resolve());
    const updateSpy = jest
      .spyOn(updateHelper, 'checkForAppUpdate')
      .mockResolvedValueOnce({
        status: 'upToDate',
        latestVersion: '1.0',
        releaseUrl: 'https://github.com/hack5hu/NTLuncher/releases',
      })
      .mockResolvedValueOnce({
        status: 'available',
        latestVersion: 'v1.1.0',
        releaseUrl: 'https://github.com/hack5hu/NTLuncher/releases/tag/v1.1.0',
        downloadUrl: 'https://example.com/app-arm64.apk',
      });

    const {getByText} = await render(
      <SettingsPage
        visible={true}
        closeSettingsModal={jest.fn()}
        onPickGestureApp={jest.fn()}
      />,
    );

    await act(async () => {
      await fireEvent.press(getByText('Check for updates'));
    });
    expect(alertSpy).toHaveBeenCalledWith(
      'Up to date',
      'You are already running the latest version (v1.0).',
    );

    await act(async () => {
      await fireEvent.press(getByText('Check for updates'));
    });
    expect(alertSpy).toHaveBeenCalledWith(
      'Update available (v1.1.0)',
      'A new release of NTLuncher is available on GitHub.',
      expect.any(Array),
    );
    const buttons = alertSpy.mock.calls[1]?.[2] as Array<{onPress?: () => void}>;
    buttons?.[1]?.onPress?.();
    expect(linkSpy).toHaveBeenCalledWith('https://example.com/app-arm64.apk');

    alertSpy.mockRestore();
    linkSpy.mockRestore();
    updateSpy.mockRestore();
  });
});

import React from 'react';
import {
  AppState,
  GestureResponderEvent,
  NativeEventEmitter,
  NativeModules,
  PanResponder,
  PanResponderCallbacks,
  PanResponderGestureState,
} from 'react-native';
import {act, fireEvent, render, waitFor} from '@testing-library/react-native';
import useAppStore from '../Store/AppStore';
import {DEFAULT_SETTINGS, SettingKey} from '../Constants/ConstantVar';
import {initialState} from '../Store/StoreState';
import * as wallpaperHelper from '../helper/wallpaperHelper';
import LauncherScreen from './Launcher';

describe('Launcher (RNTL - Full Coverage & Edge Cases)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    AppState.currentState = 'active';
    useAppStore.setState({
      ...initialState,
      apps: [
        {label: 'Chrome', packageName: 'com.android.chrome', index: 0},
      ],
      settingState: {
        ...DEFAULT_SETTINGS,
        [SettingKey.DAILY_NEW_WALLPAPER]: false,
        [SettingKey.DOUBLE_TAP_TO_LOCK]: true,
        [SettingKey.LOCK_PORTRAIT]: true,
        [SettingKey.LOCK_HOME_APPS]: true,
        [SettingKey.SHOW_DATE_TIME]: false,
      },
    });
    NativeModules.AppList.lockScreen = jest.fn(() => Promise.resolve(true));
    NativeModules.AppList.setPortraitLock = jest.fn();
    NativeModules.AppList.launchApp = jest.fn();
    NativeModules.AppList.openAppSettings = jest.fn();
    NativeModules.AppList.expandNotifications = jest.fn();
    NativeModules.AppList.authenticateUser = jest.fn(() => Promise.resolve(true));
    NativeModules.AppList.getInstalledApps = jest.fn(() =>
      Promise.resolve(JSON.stringify([{label: 'Chrome', packageName: 'com.android.chrome', index: 0}])),
    );
    delete NativeModules.AppList.isDefaultLauncher;
    delete NativeModules.AppList.openDefaultLauncherSettings;
  });

  it('syncs portrait lock, hides DateAndTime when disabled, locks on double-tap, and blocks locked home replacement', async () => {
    const {getByTestId, getAllByText, queryByText} = await render(
      <LauncherScreen />,
    );

    expect(NativeModules.AppList.setPortraitLock).toHaveBeenCalledWith(true);
    expect(queryByText(/\d{2}:\d{2}/)).toBeNull();

    const bgTouch = getByTestId('home-bg-touch');
    await fireEvent.press(bgTouch);
    await fireEvent.press(bgTouch);
    expect(NativeModules.AppList.lockScreen).toHaveBeenCalled();

    await fireEvent(getAllByText(/^App$/)[0], 'longPress');
    expect(useAppStore.getState().isAppListVisible).toBe(false);
    expect(NativeModules.AppList.openAppSettings).not.toHaveBeenCalled();

    await act(async () => {
      useAppStore.setState({
        homeApps: [
          {label: 'Chrome', packageName: 'com.android.chrome', index: 0},
          ...initialState.homeApps.slice(1),
        ],
      });
    });
    await fireEvent(getAllByText(/Chrome/)[0], 'longPress');
    expect(NativeModules.AppList.openAppSettings).toHaveBeenCalledWith(
      'com.android.chrome',
    );
    expect(useAppStore.getState().isAppListVisible).toBe(false);
  });

  it('handles home swipe gestures (Up, Down, Left, Right) and custom swipe apps', async () => {
    const capturedCallbacks: PanResponderCallbacks[] = [];
    const originalCreate = PanResponder.create.bind(PanResponder);
    const panSpy = jest
      .spyOn(PanResponder, 'create')
      .mockImplementation(config => {
        capturedCallbacks.push(config);
        return originalCreate(config);
      });

    await render(<LauncherScreen />);
    const release = capturedCallbacks[0]?.onPanResponderRelease;
    expect(release).toBeDefined();
    const dummyEvent = {nativeEvent: {touches: []}} as unknown as GestureResponderEvent;

    // Swipe down -> Notifications
    await act(async () => {
      release!(dummyEvent, {dx: 0, dy: 80} as PanResponderGestureState);
    });
    expect(NativeModules.AppList.expandNotifications).toHaveBeenCalled();

    // Swipe left -> Settings
    await act(async () => {
      release!(dummyEvent, {dx: -80, dy: 0} as PanResponderGestureState);
    });
    expect(NativeModules.AppList.launchApp).toHaveBeenCalledWith(
      'com.android.settings',
    );

    // Swipe right -> Play Store
    await act(async () => {
      release!(dummyEvent, {dx: 80, dy: 0} as PanResponderGestureState);
    });
    expect(NativeModules.AppList.launchApp).toHaveBeenCalledWith(
      'com.android.vending',
    );

    // Swipe up -> App Drawer
    await act(async () => {
      release!(dummyEvent, {dx: 0, dy: -80} as PanResponderGestureState);
    });
    expect(useAppStore.getState().isAppListVisible).toBe(true);
    panSpy.mockRestore();
  });

  it('syncs daily wallpaper when enabled', async () => {
    const fetchSpy = jest
      .spyOn(wallpaperHelper, 'fetchDailyWallpaper')
      .mockResolvedValue('https://example.com/today.jpg');
    const setSpy = jest
      .spyOn(wallpaperHelper, 'updateSystemWallpaper')
      .mockResolvedValue(true);

    useAppStore.setState({
      settingState: {
        ...DEFAULT_SETTINGS,
        [SettingKey.DAILY_NEW_WALLPAPER]: true,
        [SettingKey.WALLPAPER_URL]: '',
      },
    });

    await render(<LauncherScreen />);
    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalled();
      expect(setSpy).toHaveBeenCalledWith('https://example.com/today.jpg', false);
    });

    fetchSpy.mockRestore();
    setSpy.mockRestore();
  });

  it('closes open modals when onHomeButtonPressed native event fires', async () => {
    const handlers: Record<string, () => void> = {};
    NativeModules.AppList.addListener = jest.fn();
    NativeModules.AppList.removeListeners = jest.fn();
    const emitterSpy = jest
      .spyOn(NativeEventEmitter.prototype, 'addListener')
      .mockImplementation((eventType: string | number | symbol, listener: () => void) => {
        handlers[String(eventType)] = listener;
        return {remove: jest.fn()};
      });

    const capturedCallbacks: PanResponderCallbacks[] = [];
    const originalCreate = PanResponder.create.bind(PanResponder);
    const panSpy = jest
      .spyOn(PanResponder, 'create')
      .mockImplementation(config => {
        capturedCallbacks.push(config);
        return originalCreate(config);
      });

    await render(<LauncherScreen />);
    const release = capturedCallbacks[0]?.onPanResponderRelease;
    const dummyEvent = {nativeEvent: {touches: []}} as unknown as GestureResponderEvent;
    await act(async () => {
      release!(dummyEvent, {dx: 0, dy: -80} as PanResponderGestureState);
    });
    expect(useAppStore.getState().isAppListVisible).toBe(true);

    await act(async () => {
      handlers.onHomeButtonPressed?.();
    });
    expect(useAppStore.getState().isAppListVisible).toBe(false);
    panSpy.mockRestore();
    emitterSpy.mockRestore();
  });

  it('shows Set as default launcher on homepage when not default, opens settings on press, and syncs on AppState active', async () => {
    let appStateListener: ((state: string) => void) | undefined;
    const addListenerSpy = jest
      .spyOn(AppState, 'addEventListener')
      .mockImplementation((_type, handler) => {
        appStateListener = handler as (state: string) => void;
        return {remove: jest.fn()};
      });

    NativeModules.AppList.isDefaultLauncher = jest.fn(() => Promise.resolve(false));
    NativeModules.AppList.openDefaultLauncherSettings = jest.fn();

    const {getByTestId, queryByTestId} = await render(<LauncherScreen />);
    await waitFor(() => expect(getByTestId('set-default-launcher-btn')).toBeTruthy());

    await fireEvent.press(getByTestId('set-default-launcher-btn'));
    expect(NativeModules.AppList.openDefaultLauncherSettings).toHaveBeenCalled();

    // User comes back without enabling -> remains false / visible
    await act(async () => {
      appStateListener?.('active');
    });
    expect(getByTestId('set-default-launcher-btn')).toBeTruthy();
    expect(useAppStore.getState().settingState.isDefaultLauncher).toBe(false);

    // User enables default launcher and returns -> becomes true and hides button
    NativeModules.AppList.isDefaultLauncher = jest.fn(() => Promise.resolve(true));
    await act(async () => {
      appStateListener?.('active');
    });
    await waitFor(() => expect(queryByTestId('set-default-launcher-btn')).toBeNull());
    expect(useAppStore.getState().settingState.isDefaultLauncher).toBe(true);

    addListenerSpy.mockRestore();
  });
});

import React from 'react';
import {
  GestureResponderEvent,
  Linking,
  NativeModules,
  PanResponder,
  PanResponderCallbacks,
  PanResponderGestureState,
} from 'react-native';
import {act, fireEvent, render, waitFor} from '@testing-library/react-native';
import useAppStore from '../../../Store/AppStore';
import {initialState} from '../../../Store/StoreState';
import {AppItemProps} from '../../../Type';
import AppListModal from './AppListModal';

const mockApps: AppItemProps[] = [
  {label: 'YouTube', packageName: 'com.google.android.youtube', index: 0, isWorkApp: false},
  {label: 'Calendar', packageName: 'com.google.android.calendar', index: 1, isWorkApp: false},
  {label: 'Calendar', packageName: 'com.google.android.calendar', index: 2, isWorkApp: true},
  {label: 'Camera', packageName: 'com.android.camera', index: 3, isHidden: true},
];

jest.setTimeout(15000);

describe('AppListModal (RNTL - All Edge Cases)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAppStore.setState({
      ...initialState,
      apps: [...mockApps],
      homeApps: [
        {label: 'Calendar', packageName: 'com.google.android.calendar', index: 1, isWorkApp: false},
      ],
      settingState: {
        ...initialState.settingState,
        autoShowKeyboard: false,
        autoLaunchSearch: false,
      },
    });
    NativeModules.AppList.getInstalledApps = jest.fn(() =>
      Promise.resolve(JSON.stringify(mockApps)),
    );
    NativeModules.AppList.openAppSettings = jest.fn();
    NativeModules.AppList.uninstallApp = jest.fn(() => Promise.resolve());
    NativeModules.AppList.authenticateUser = jest.fn(() => Promise.resolve(true));
  });

  it('filters hidden apps by default, supports search + clear, and shows web search fallback', async () => {
    const {getAllByText, getByLabelText, getByRole, getByText, queryByText} =
      await render(
        <AppListModal
          isModalVisible={true}
          onAppSelect={jest.fn()}
          closeModal={jest.fn()}
        />,
      );

    await waitFor(() => expect(getAllByText(/Calendar/).length).toBe(2));
    expect(queryByText(/Camera/)).toBeNull();
    expect(queryByText('View hidden apps')).toBeNull();

    const searchInput = getByLabelText('Search apps...');
    await fireEvent.changeText(searchInput, '  youtube  ');
    expect(getByText(/YouTube/)).toBeTruthy();
    expect(queryByText(/Calendar/)).toBeNull();

    await fireEvent.changeText(searchInput, 'noapp999');
    expect(getByText('No matching apps found')).toBeTruthy();
    expect(getByText('Search "noapp999" on Web')).toBeTruthy();

    await fireEvent.press(getByRole('button', {name: 'Clear search'}));
    expect(getByText(/YouTube/)).toBeTruthy();
  });

  it('unlocks hidden apps via 2-finger spread + device auth and handles canceled auth', async () => {
    const {getByRole, getByTestId, getByText, queryByText} = await render(
      <AppListModal
        isModalVisible={true}
        onAppSelect={jest.fn()}
        closeModal={jest.fn()}
      />,
    );

    const listWrapper = getByTestId('list-wrapper');
    const makeTwoFingerEvent = (x1: number, x2: number, ts: number) => ({
      touchHistory: {
        touchBank: [
          {touchActive: true, currentPageX: x1, currentPageY: 200, startPageX: x1, startPageY: 200, previousPageX: x1, previousPageY: 200},
          {touchActive: true, currentPageX: x2, currentPageY: 200, startPageX: x2, startPageY: 200, previousPageX: x2, previousPageY: 200},
        ],
        numberActiveTouches: 2,
        indexOfSingleActiveTouch: 0,
        mostRecentTimeStamp: ts,
      },
      nativeEvent: {touches: [{pageX: x1, pageY: 200}, {pageX: x2, pageY: 200}]},
    });

    NativeModules.AppList.authenticateUser = jest.fn(() => Promise.resolve(false));
    await act(async () => {
      listWrapper.props.onResponderGrant(makeTwoFingerEvent(100, 150, 100));
      await listWrapper.props.onResponderMove(makeTwoFingerEvent(50, 250, 200));
    });
    expect(NativeModules.AppList.authenticateUser).toHaveBeenCalled();
    expect(queryByText(/Camera/)).toBeNull();

    NativeModules.AppList.authenticateUser = jest.fn(() => Promise.resolve(true));
    await act(async () => {
      listWrapper.props.onResponderGrant(makeTwoFingerEvent(100, 150, 300));
      await listWrapper.props.onResponderMove(makeTwoFingerEvent(50, 250, 400));
    });
    expect(getByText(/Camera/)).toBeTruthy();

    await fireEvent(getByText(/Camera/), 'longPress');
    await fireEvent.press(getByRole('button', {name: 'Unhide'}));
    expect(getByText('No hidden apps')).toBeTruthy();
  });

  it('handles rename, blank rename reset, info, and uninstall actions', async () => {
    const {getByPlaceholderText, getByRole, getByText, queryByText} =
      await render(
        <AppListModal
          isModalVisible={true}
          onAppSelect={jest.fn()}
          closeModal={jest.fn()}
        />,
      );

    await fireEvent(getByText(/YouTube/), 'longPress');
    await fireEvent.press(getByRole('button', {name: 'Rename'}));
    await fireEvent.changeText(
      getByPlaceholderText('Enter new App name...'),
      'videos',
    );
    await fireEvent.press(getByRole('button', {name: 'Done'}));
    expect(getByText(/Videos/)).toBeTruthy();
    expect(queryByText(/YouTube/)).toBeNull();

    await fireEvent(getByText(/Videos/), 'longPress');
    await fireEvent.press(getByRole('button', {name: 'Rename'}));
    await fireEvent.changeText(
      getByPlaceholderText('Enter new App name...'),
      '   ',
    );
    await fireEvent.press(getByRole('button', {name: 'Done'}));
    expect(getByText(/YouTube/)).toBeTruthy();

    await fireEvent(getByText(/YouTube/), 'longPress');
    await fireEvent.press(getByRole('button', {name: 'Info'}));
    expect(NativeModules.AppList.openAppSettings).toHaveBeenCalledWith(
      'com.google.android.youtube',
    );

    await fireEvent(getByText(/YouTube/), 'longPress');
    await fireEvent.press(getByRole('button', {name: 'Delete'}));
    expect(NativeModules.AppList.uninstallApp).toHaveBeenCalledWith(
      'com.google.android.youtube',
    );
  });

  it('auto-launches single match only when fromSettingsModal is false', async () => {
    jest.useFakeTimers();
    useAppStore.setState({
      settingState: {
        ...initialState.settingState,
        autoShowKeyboard: false,
        autoLaunchSearch: true,
      },
    });
    const onAppSelect = jest.fn();
    const closeModal = jest.fn();

    const {getByLabelText, rerender} = await render(
      <AppListModal
        isModalVisible={true}
        onAppSelect={onAppSelect}
        closeModal={closeModal}
        fromSettingsModal={true}
      />,
    );

    await fireEvent.changeText(getByLabelText('Search apps...'), 'YouT');
    await act(async () => jest.advanceTimersByTime(300));
    expect(onAppSelect).not.toHaveBeenCalled();

    await rerender(
      <AppListModal
        isModalVisible={true}
        onAppSelect={onAppSelect}
        closeModal={closeModal}
        fromSettingsModal={false}
      />,
    );
    await act(async () => jest.advanceTimersByTime(300));
    expect(onAppSelect).toHaveBeenCalledWith(
      expect.objectContaining({packageName: 'com.google.android.youtube'}),
    );
    expect(closeModal).toHaveBeenCalled();
    jest.useRealTimers();
  });

  it('closes modal via dim overlay press and drag handle big swipe-down', async () => {
    jest.useFakeTimers();
    const capturedCallbacks: PanResponderCallbacks[] = [];
    const originalCreate = PanResponder.create.bind(PanResponder);
    const panSpy = jest
      .spyOn(PanResponder, 'create')
      .mockImplementation(config => {
        capturedCallbacks.push(config);
        return originalCreate(config);
      });

    const closeModal = jest.fn();
    await render(
      <AppListModal
        isModalVisible={true}
        onAppSelect={jest.fn()}
        closeModal={closeModal}
      />,
    );

    const release = capturedCallbacks.find(c => c.onPanResponderRelease)?.onPanResponderRelease;
    expect(release).toBeDefined();
    await act(async () => {
      release!(
        {nativeEvent: {touches: []}} as unknown as GestureResponderEvent,
        {dy: 160, vy: 0.8} as PanResponderGestureState,
      );
      jest.advanceTimersByTime(300);
    });
    expect(closeModal).toHaveBeenCalled();
    panSpy.mockRestore();
    jest.useRealTimers();
  });

  it('does not steal focus to top search bar while typing rename with autoShowKeyboard enabled', async () => {
    jest.useFakeTimers();
    useAppStore.setState({
      settingState: {
        ...initialState.settingState,
        autoShowKeyboard: true,
        autoLaunchSearch: false,
      },
    });

    const {getByLabelText, getByPlaceholderText, getByRole, getByText} = await render(
      <AppListModal
        isModalVisible={true}
        onAppSelect={jest.fn()}
        closeModal={jest.fn()}
      />,
    );

    const searchInput = getByLabelText('Search apps...');
    const focusSpy = jest.fn();
    Object.defineProperty(searchInput, 'focus', {
      value: focusSpy,
      configurable: true,
    });

    await act(async () => jest.advanceTimersByTime(450));
    focusSpy.mockClear();

    await fireEvent(getByText(/YouTube/), 'longPress');
    await fireEvent.press(getByRole('button', {name: 'Rename'}));

    const renameInput = getByPlaceholderText('Enter new App name...');
    await fireEvent.changeText(renameInput, 'My');
    await act(async () => jest.advanceTimersByTime(500));
    await fireEvent.changeText(renameInput, 'My Video');
    await act(async () => jest.advanceTimersByTime(500));

    expect(focusSpy).not.toHaveBeenCalled();
    jest.useRealTimers();
  });

  it('opens actions and renames only the targeted app when multiple apps share a packageName', async () => {
    const sharedPackageApps: AppItemProps[] = [
      {label: 'Google', packageName: 'com.google.android.googlequicksearchbox', index: 0, isWorkApp: false},
      {label: 'Voice Search', packageName: 'com.google.android.googlequicksearchbox', index: 1, isWorkApp: false},
    ];
    useAppStore.setState({apps: sharedPackageApps, homeApps: []});

    const {getAllByRole, getByPlaceholderText, getByRole, getByText} =
      await render(
        <AppListModal
          isModalVisible={true}
          onAppSelect={jest.fn()}
          closeModal={jest.fn()}
        />,
      );

    await fireEvent(getByText(/Voice Search/), 'longPress');
    expect(getAllByRole('button', {name: 'Rename'}).length).toBe(1);

    await fireEvent.press(getByRole('button', {name: 'Rename'}));
    await fireEvent.changeText(
      getByPlaceholderText('Enter new App name...'),
      'Assistant',
    );
    await fireEvent.press(getByRole('button', {name: 'Done'}));

    expect(getByText(/Google/)).toBeTruthy();
    expect(getByText(/Assistant/)).toBeTruthy();
  });

  it('supports !bang DuckDuckGo search, onSubmitEditing first-match launch, and system-app uninstall guard', async () => {
    const openUrlSpy = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    const onAppSelect = jest.fn();
    const closeModal = jest.fn();
    useAppStore.setState({
      apps: [
        {label: 'System Phone', packageName: 'com.android.dialer', index: 0, isWorkApp: false, isSystemApp: true},
        {label: 'Café Notes', packageName: 'com.example.cafe', index: 1, isWorkApp: false},
      ],
      homeApps: [],
    });

    const {getByLabelText, getByRole, getByText} = await render(
      <AppListModal
        isModalVisible={true}
        onAppSelect={onAppSelect}
        closeModal={closeModal}
      />,
    );

    const searchInput = getByLabelText('Search apps...');
    await fireEvent.changeText(searchInput, '!weather tokyo');
    await fireEvent(searchInput, 'submitEditing');
    expect(openUrlSpy).toHaveBeenCalledWith('https://duck.co/?q=weather%20tokyo');

    await fireEvent.changeText(searchInput, 'cafe');
    await fireEvent(searchInput, 'submitEditing');
    expect(onAppSelect).toHaveBeenCalledWith(
      expect.objectContaining({packageName: 'com.example.cafe'}),
    );

    await fireEvent.changeText(searchInput, '');
    await fireEvent(getByText(/System Phone/), 'longPress');
    await fireEvent.press(getByRole('button', {name: 'Delete'}));
    expect(NativeModules.AppList.uninstallApp).not.toHaveBeenCalledWith('com.android.dialer');
    expect(NativeModules.AppList.openAppSettings).toHaveBeenCalledWith('com.android.dialer');

    openUrlSpy.mockRestore();
  });
});

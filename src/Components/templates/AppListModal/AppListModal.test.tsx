import React from 'react';
import {
  GestureResponderEvent,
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
    const {getAllByText, getByPlaceholderText, getByRole, getByText, queryByText} =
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

    const searchInput = getByPlaceholderText('Search apps...');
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

    const {getByPlaceholderText, rerender} = await render(
      <AppListModal
        isModalVisible={true}
        onAppSelect={onAppSelect}
        closeModal={closeModal}
        fromSettingsModal={true}
      />,
    );

    await fireEvent.changeText(getByPlaceholderText('Search apps...'), 'YouT');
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
});

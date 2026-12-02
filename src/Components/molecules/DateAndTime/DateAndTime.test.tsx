import React from 'react';
import {AppState, NativeModules} from 'react-native';
import {fireEvent, render, waitFor} from '@testing-library/react-native';
import useAppStore from '../../../Store/AppStore';
import {DEFAULT_SETTINGS, SettingKey} from '../../../Constants/ConstantVar';
import DateAndTime from './DateAndTime';

describe('DateAndTime (RNTL)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    AppState.currentState = 'active';
    NativeModules.AppList.openClock = jest.fn();
    NativeModules.AppList.openCalendar = jest.fn();
    NativeModules.AppList.openDigitalWellbeingOrUsageSettings = jest.fn();
    NativeModules.AppList.getScreenTime = jest.fn(() =>
      Promise.resolve(JSON.stringify({hasPermission: true, formattedTime: '1h 20m'})),
    );
  });

  it('opens Clock, Calendar, and Screen Time settings on press', async () => {
    useAppStore.setState({
      settingState: {
        ...DEFAULT_SETTINGS,
        [SettingKey.CLOCK_24_HOUR]: false,
        [SettingKey.SCREEN_TIME]: true,
      },
    });
    const {getByText} = await render(<DateAndTime />);

    await waitFor(() => {
      expect(getByText(/1h 20m/)).toBeTruthy();
    });

    await fireEvent.press(getByText(/1h 20m/));
    expect(
      NativeModules.AppList.openDigitalWellbeingOrUsageSettings,
    ).toHaveBeenCalled();
  });

  it('shows permission prompt when usage access is missing', async () => {
    NativeModules.AppList.getScreenTime = jest.fn(() =>
      Promise.resolve(JSON.stringify({hasPermission: false})),
    );
    useAppStore.setState({
      settingState: {...DEFAULT_SETTINGS, [SettingKey.SCREEN_TIME]: true},
    });
    const {getByText} = await render(<DateAndTime />);

    await waitFor(() => {
      expect(getByText(/Grant permission for screen time/)).toBeTruthy();
    });
  });

  it('triggers openClock and openCalendar on time/date tap', async () => {
    useAppStore.setState({
      settingState: {...DEFAULT_SETTINGS, [SettingKey.SCREEN_TIME]: false},
    });
    const {getByText} = await render(<DateAndTime />);
    await fireEvent.press(getByText(/\d{1,2}:\d{2}/));
    await fireEvent.press(getByText(/, /));
    expect(NativeModules.AppList.openClock).toHaveBeenCalled();
    expect(NativeModules.AppList.openCalendar).toHaveBeenCalled();
  });
});

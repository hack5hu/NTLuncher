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

  it('displays AM/PM in uppercase in 12-hour mode', async () => {
    const timeSpy = jest
      .spyOn(Date.prototype, 'toLocaleTimeString')
      .mockReturnValue('01:40 pm');
    useAppStore.setState({
      settingState: {
        ...DEFAULT_SETTINGS,
        [SettingKey.CLOCK_24_HOUR]: false,
      },
    });
    const {getByText} = await render(<DateAndTime />);
    expect(getByText('01:40 PM')).toBeTruthy();
    timeSpy.mockRestore();
  });

  it('shows Screen time label, limit target, and red warning when limit is exceeded', async () => {
    NativeModules.AppList.getScreenTime = jest.fn(() =>
      Promise.resolve(
        JSON.stringify({
          hasPermission: true,
          formattedTime: '2h 15m',
          totalTimeInForeground: 135 * 60 * 1000,
        }),
      ),
    );
    useAppStore.setState({
      settingState: {
        ...DEFAULT_SETTINGS,
        [SettingKey.SCREEN_TIME]: true,
        [SettingKey.SCREEN_TIME_LIMIT]: '2h',
      },
    });
    const {getByText} = await render(<DateAndTime />);
    await waitFor(() => {
      expect(getByText(/Screen time: 2h 15m \/ 2h · Limit reached/)).toBeTruthy();
    });
  });

  it('displays 3-char day/month and battery percentage', async () => {
    NativeModules.AppList.getBatteryLevel = jest.fn(() => Promise.resolve(84));
    useAppStore.setState({
      settingState: {
        ...DEFAULT_SETTINGS,
        [SettingKey.SCREEN_TIME]: false,
      },
    });
    const {getByText} = await render(<DateAndTime />);
    await waitFor(() => {
      expect(getByText(/^[A-Z][a-z]{2}, [A-Z][a-z]{2} \d{1,2} · 84%$/)).toBeTruthy();
    });
  });

  it('launches custom calendarApp and clockApp when configured and triggers longPress handlers', async () => {
    NativeModules.AppList.launchApp = jest.fn();
    const onLongPressTime = jest.fn();
    const onLongPressDate = jest.fn();
    useAppStore.setState({
      settingState: {
        ...DEFAULT_SETTINGS,
        [SettingKey.SCREEN_TIME]: false,
        [SettingKey.CALENDAR_APP]: 'com.custom.calendar',
        [SettingKey.CLOCK_APP]: 'com.custom.clock',
      },
    });
    const {getByText} = await render(
      <DateAndTime
        onLongPressTime={onLongPressTime}
        onLongPressDate={onLongPressDate}
      />,
    );

    const timeEl = getByText(/\d{1,2}:\d{2}/);
    const dateEl = getByText(/^[A-Z][a-z]{2}, /);
    await fireEvent.press(timeEl);
    await fireEvent.press(dateEl);
    expect(NativeModules.AppList.launchApp).toHaveBeenCalledWith('com.custom.clock');
    expect(NativeModules.AppList.launchApp).toHaveBeenCalledWith('com.custom.calendar');

    await fireEvent(timeEl, 'longPress');
    await fireEvent(dateEl, 'longPress');
    expect(onLongPressTime).toHaveBeenCalled();
    expect(onLongPressDate).toHaveBeenCalled();
  });

  it('opens app picker fallback when native openClock or openCalendar resolves false', async () => {
    NativeModules.AppList.openClock = jest.fn(() => Promise.resolve(false));
    NativeModules.AppList.openCalendar = jest.fn(() => Promise.resolve(false));
    const onLongPressTime = jest.fn();
    const onLongPressDate = jest.fn();
    useAppStore.setState({
      settingState: {
        ...DEFAULT_SETTINGS,
        [SettingKey.SCREEN_TIME]: false,
      },
    });
    const {getByText} = await render(
      <DateAndTime
        onLongPressTime={onLongPressTime}
        onLongPressDate={onLongPressDate}
      />,
    );

    await fireEvent.press(getByText(/\d{1,2}:\d{2}/));
    await fireEvent.press(getByText(/^[A-Z][a-z]{2}, /));
    await waitFor(() => {
      expect(onLongPressTime).toHaveBeenCalled();
      expect(onLongPressDate).toHaveBeenCalled();
    });
  });
});

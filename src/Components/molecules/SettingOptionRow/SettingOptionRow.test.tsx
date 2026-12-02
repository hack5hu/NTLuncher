import React from 'react';
import {fireEvent, render} from '@testing-library/react-native';
import {SettingKey, ThemeMode} from '../../../Constants/ConstantVar';
import {LauncherThemes} from '../../../theme';
import SettingOptionRow from './SettingOptionRow';

describe('SettingOptionRow (RNTL)', () => {
  const baseProps = {
    activePickerKey: null as SettingKey | null,
    setActivePickerKey: jest.fn(),
    getPickerValues: jest.fn(() => [ThemeMode.LIGHT, ThemeMode.DARK]),
    handleChange: jest.fn(),
    onPickGestureApp: jest.fn(),
    getAppLabel: jest.fn(() => 'YouTube'),
    actionStatus: null as string | null,
    onRunAction: jest.fn(),
    themePalette: LauncherThemes.Light,
  };

  beforeEach(() => jest.clearAllMocks());

  it('handles toggle with subtitle and triggers onPressAction only when enabled', async () => {
    const onPressAction = jest.fn();
    const {getByRole, getByText} = await render(
      <SettingOptionRow
        {...baseProps}
        option={{
          title: 'Double tap to lock',
          subtitle: 'Requires Accessibility permission.',
          key: SettingKey.DOUBLE_TAP_TO_LOCK,
          type: 'toggle',
          onPressAction,
        }}
        value={false}
      />,
    );
    expect(getByText('Requires Accessibility permission.')).toBeTruthy();
    await fireEvent(getByRole('switch'), 'valueChange', true);
    expect(baseProps.handleChange).toHaveBeenCalledWith(
      SettingKey.DOUBLE_TAP_TO_LOCK,
      true,
    );
    expect(onPressAction).toHaveBeenCalled();

    await fireEvent(getByRole('switch'), 'valueChange', false);
    expect(onPressAction).toHaveBeenCalledTimes(1);
  });

  it('expands picker chips and updates selected value', async () => {
    const {getByText} = await render(
      <SettingOptionRow
        {...baseProps}
        activePickerKey={SettingKey.THEME_MODE}
        option={{title: 'Theme mode', key: SettingKey.THEME_MODE, type: 'picker'}}
        value={ThemeMode.LIGHT}
      />,
    );
    await fireEvent.press(getByText(ThemeMode.DARK));
    expect(baseProps.handleChange).toHaveBeenCalledWith(
      SettingKey.THEME_MODE,
      ThemeMode.DARK,
    );
  });

  it('renders selector with Reset chip when modified and action row state', async () => {
    const {getByRole, getByText, rerender} = await render(
      <SettingOptionRow
        {...baseProps}
        option={{title: 'Swipe up', key: SettingKey.SWIPE_UP, type: 'selector'}}
        value="com.google.android.youtube"
      />,
    );
    await fireEvent.press(getByRole('button', {name: 'Reset Swipe up'}));
    expect(baseProps.handleChange).toHaveBeenCalledWith(
      SettingKey.SWIPE_UP,
      'AppDrawer',
    );

    const actionOption = {
      title: 'Change wallpaper now',
      key: SettingKey.WALLPAPER_URL,
      type: 'action' as const,
      actionLabel: 'Refresh',
      onPressAction: jest.fn(),
    };
    await rerender(
      <SettingOptionRow
        {...baseProps}
        option={actionOption}
        value=""
        actionStatus="Refreshing..."
      />,
    );
    expect(getByText('Refreshing...')).toBeTruthy();
  });
});

import React from 'react';
import {fireEvent, render} from '@testing-library/react-native';
import {
  ActionStatus,
  DEFAULT_SETTINGS,
  GestureActionTarget,
  SettingKey,
  SettingOptionType,
  ThemeMode,
} from '@/Constants/ConstantVar';
import useAppStore from '@/Store/AppStore';
import {AppLanguage} from '@/localization';
import SettingOptionRow from './SettingOptionRow';

describe('SettingOptionRow (RNTL)', () => {
  const baseProps = {
    isPickerActive: false,
    pickerValues: [ThemeMode.LIGHT, ThemeMode.DARK],
    onTogglePicker: jest.fn(),
    onChangeValue: jest.fn(),
    onPickGestureApp: jest.fn(),
    getAppLabel: jest.fn(() => 'YouTube'),
    actionStatus: null as ActionStatus | null,
    onRunAction: jest.fn(),
  };

  beforeEach(() => jest.clearAllMocks());

  it('handles toggle with subtitle and triggers onPressAction only when enabled', async () => {
    const onPressAction = jest.fn();
    const {getByRole, getByText} = await render(
      <SettingOptionRow
        {...baseProps}
        option={{
          titleKey: 'doubleTapLock',
          subtitleKey: 'doubleTapLockSub',
          key: SettingKey.DOUBLE_TAP_TO_LOCK,
          type: SettingOptionType.TOGGLE,
          onPressAction,
        }}
        value={false}
      />,
    );
    expect(
      getByText(
        'Requires Accessibility permission. Enable this app under Accessibility settings to lock the screen.',
      ),
    ).toBeTruthy();
    await fireEvent(getByRole('switch'), 'valueChange', true);
    expect(baseProps.onChangeValue).toHaveBeenCalledWith(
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
        isPickerActive={true}
        option={{
          titleKey: 'themeMode',
          key: SettingKey.THEME_MODE,
          type: SettingOptionType.PICKER,
        }}
        value={ThemeMode.LIGHT}
      />,
    );
    await fireEvent.press(getByText(ThemeMode.DARK));
    expect(baseProps.onChangeValue).toHaveBeenCalledWith(
      SettingKey.THEME_MODE,
      ThemeMode.DARK,
    );
  });

  it('renders selector with Reset chip when modified and action row state', async () => {
    const {getByRole, getByText, rerender} = await render(
      <SettingOptionRow
        {...baseProps}
        option={{
          titleKey: 'swipeUp',
          key: SettingKey.SWIPE_UP,
          type: SettingOptionType.SELECTOR,
        }}
        value="com.google.android.youtube"
      />,
    );
    await fireEvent.press(getByRole('button', {name: 'Reset Swipe up'}));
    expect(baseProps.onChangeValue).toHaveBeenCalledWith(
      SettingKey.SWIPE_UP,
      GestureActionTarget.APP_DRAWER,
    );

    const actionOption = {
      titleKey: 'changeWallpaperNow' as const,
      key: SettingKey.WALLPAPER_URL,
      type: SettingOptionType.ACTION,
      actionLabelKey: 'refresh' as const,
      onPressAction: jest.fn(),
    };
    await rerender(
      <SettingOptionRow
        {...baseProps}
        option={actionOption}
        value=""
        actionStatus={ActionStatus.REFRESHING}
      />,
    );
    expect(getByText(ActionStatus.REFRESHING)).toBeTruthy();
  });

  it('renders TEXT_SIZE picker chips with both sample text and size number', async () => {
    const {getByText} = await render(
      <SettingOptionRow
        {...baseProps}
        isPickerActive={true}
        pickerValues={[14, 16, 20]}
        option={{
          titleKey: 'textSize',
          key: SettingKey.TEXT_SIZE,
          type: SettingOptionType.PICKER,
        }}
        value={16}
      />,
    );
    expect(getByText('Text (14)')).toBeTruthy();
    expect(getByText('Text (16)')).toBeTruthy();
    expect(getByText('Text (20)')).toBeTruthy();
  });

  it('shows English + selected language only for the Language option when non-English is active', async () => {
    useAppStore.setState({
      settingState: {...DEFAULT_SETTINGS, [SettingKey.LANGUAGE]: AppLanguage.HI},
    });
    const {getByText, rerender} = await render(
      <SettingOptionRow
        {...baseProps}
        option={{
          titleKey: 'language',
          key: SettingKey.LANGUAGE,
          type: SettingOptionType.PICKER,
        }}
        value={AppLanguage.HI}
      />,
    );
    expect(getByText('Language / भाषा')).toBeTruthy();

    await rerender(
      <SettingOptionRow
        {...baseProps}
        option={{
          titleKey: 'themeMode',
          key: SettingKey.THEME_MODE,
          type: SettingOptionType.PICKER,
        }}
        value={ThemeMode.LIGHT}
      />,
    );
    expect(getByText('थीम')).toBeTruthy();
  });
});

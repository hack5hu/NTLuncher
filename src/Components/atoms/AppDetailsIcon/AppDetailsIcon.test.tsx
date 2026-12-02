import React from 'react';
import {fireEvent, render} from '@testing-library/react-native';
import useAppStore from '../../../Store/AppStore';
import {DEFAULT_SETTINGS, ThemeMode} from '../../../Constants/ConstantVar';
import images from '../../../Assets/Assets';
import AppDetailsIcon from './AppDetailsIcon';

describe('AppDetailsIcon (RNTL)', () => {
  const item = {label: 'Clock', packageName: 'com.clock', index: 0};

  beforeEach(() => {
    useAppStore.setState({settingState: {...DEFAULT_SETTINGS}});
  });

  it('renders label, accessibility attributes, and fires onPress with item', async () => {
    const onPress = jest.fn();
    const {getByRole, getByText} = await render(
      <AppDetailsIcon
        item={item}
        image={images.info}
        label="Info"
        onPress={onPress}
      />,
    );

    expect(getByText('Info')).toBeTruthy();
    await fireEvent.press(getByRole('button', {name: 'Info'}));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onPress).toHaveBeenCalledWith(item);
  });

  it('respects custom tintColor and falls back to theme textPrimary', async () => {
    useAppStore.setState({
      settingState: {...DEFAULT_SETTINGS, themeMode: ThemeMode.DARK},
    });
    const {getByText, rerender} = await render(
      <AppDetailsIcon
        item={item}
        image={images.close}
        label="Close"
        onPress={jest.fn()}
      />,
    );
    expect(getByText('Close').props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({color: '#F3F4F6'})]),
    );

    await rerender(
      <AppDetailsIcon
        item={item}
        image={images.close}
        label="Close"
        tintColor="#123456"
        onPress={jest.fn()}
      />,
    );
    expect(getByText('Close').props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({color: '#123456'})]),
    );
  });
});

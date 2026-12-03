import React from 'react';
import {fireEvent, render} from '@testing-library/react-native';
import useAppStore from '../../../Store/AppStore';
import {DEFAULT_SETTINGS} from '../../../Constants/ConstantVar';
import AppListItem from './AppListItem';

describe('AppListItem (RNTL)', () => {
  beforeEach(() => {
    useAppStore.setState({settingState: {...DEFAULT_SETTINGS}});
  });

  it('renders customLabel, work/dual prefixes, alignment, and fires press/longPress', async () => {
    const onPress = jest.fn();
    const onLongPress = jest.fn();
    const workItem = {
      label: 'Mail',
      customLabel: 'Work Mail',
      packageName: 'com.mail',
      index: 3,
      isWorkApp: true,
    };

    const {getByText, rerender} = await render(
      <AppListItem
        item={workItem}
        onPress={onPress}
        onLongPress={onLongPress}
        horizontalAlign="Left"
        index={3}
      />,
    );

    const textNode = getByText('work app Work Mail');
    expect(textNode.props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({textAlign: 'left'})]),
    );
    await fireEvent.press(textNode);
    expect(onPress).toHaveBeenCalledWith(workItem);
    await fireEvent(textNode, 'longPress');
    expect(onLongPress).toHaveBeenCalledWith(workItem, 3);

    await rerender(
      <AppListItem
        item={{label: 'WhatsApp', packageName: 'com.wa', index: 4, isDualApp: true}}
        onPress={onPress}
        horizontalAlign="Center"
        index={4}
      />,
    );
    expect(getByText('duplicate WhatsApp').props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({textAlign: 'center'})]),
    );
  });

  it('places notification dot on opposite side based on alignment', async () => {
    useAppStore.setState({
      settingState: {...DEFAULT_SETTINGS, notificationDots: true},
      notificationPackages: ['com.wa'],
    });
    const waItem = {label: 'WhatsApp', packageName: 'com.wa', index: 0};

    const {getByText, rerender} = await render(
      <AppListItem
        item={waItem}
        onPress={jest.fn()}
        horizontalAlign="Left"
        index={0}
      />,
    );
    expect(getByText('WhatsApp •')).toBeTruthy();

    await rerender(
      <AppListItem
        item={waItem}
        onPress={jest.fn()}
        horizontalAlign="Right"
        index={0}
      />,
    );
    expect(getByText('• WhatsApp')).toBeTruthy();
  });
});

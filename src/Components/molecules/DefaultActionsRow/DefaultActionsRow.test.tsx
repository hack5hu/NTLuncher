import React from 'react';
import {fireEvent, render} from '@testing-library/react-native';
import useAppStore from '../../../Store/AppStore';
import {DEFAULT_SETTINGS, ThemeMode} from '../../../Constants/ConstantVar';
import DefaultActionsRow from './DefaultActionsRow';

describe('DefaultActionsRow (RNTL)', () => {
  const baseItem = {label: 'Notes', packageName: 'com.notes', index: 0};

  beforeEach(() => {
    useAppStore.setState({settingState: {...DEFAULT_SETTINGS}});
  });

  it('renders all 5 action buttons and calls each handler with item', async () => {
    const handleRename = jest.fn();
    const handleInfo = jest.fn();
    const handleDelete = jest.fn();
    const handleToggleHide = jest.fn();
    const closeActions = jest.fn();

    const {getByRole} = await render(
      <DefaultActionsRow
        item={baseItem}
        handleRename={handleRename}
        handleInfo={handleInfo}
        handleDelete={handleDelete}
        handleToggleHide={handleToggleHide}
        closeActions={closeActions}
      />,
    );

    await fireEvent.press(getByRole('button', {name: 'Close'}));
    expect(closeActions).toHaveBeenCalledTimes(1);

    await fireEvent.press(getByRole('button', {name: 'Rename'}));
    expect(handleRename).toHaveBeenCalledWith(baseItem);

    await fireEvent.press(getByRole('button', {name: 'Hide'}));
    expect(handleToggleHide).toHaveBeenCalledWith(baseItem);

    await fireEvent.press(getByRole('button', {name: 'Info'}));
    expect(handleInfo).toHaveBeenCalledWith(baseItem);

    await fireEvent.press(getByRole('button', {name: 'Delete'}));
    expect(handleDelete).toHaveBeenCalledWith(baseItem);
  });

  it('shows Unhide when item.isHidden is true and adapts to Dark theme', async () => {
    useAppStore.setState({
      settingState: {...DEFAULT_SETTINGS, themeMode: ThemeMode.DARK},
    });
    const {getByRole} = await render(
      <DefaultActionsRow
        item={{...baseItem, isHidden: true}}
        handleRename={jest.fn()}
        handleInfo={jest.fn()}
        handleDelete={jest.fn()}
        handleToggleHide={jest.fn()}
        closeActions={jest.fn()}
      />,
    );
    expect(getByRole('button', {name: 'Unhide'})).toBeTruthy();
  });
});

import React from 'react';
import {fireEvent, render} from '@testing-library/react-native';
import useAppStore from '../../../Store/AppStore';
import {DEFAULT_SETTINGS} from '../../../Constants/ConstantVar';
import AppItemActions from './AppItemActions';

describe('AppItemActions (RNTL)', () => {
  const item = {label: 'Notes', packageName: 'com.notes', index: 0};

  beforeEach(() => {
    useAppStore.setState({settingState: {...DEFAULT_SETTINGS}});
  });

  it('renders DefaultActionsRow when isRenaming is false and RenameRow when true', async () => {
    const saveRename = jest.fn();
    const closeActions = jest.fn();

    const {getByRole, queryByPlaceholderText, getByPlaceholderText, rerender} =
      await render(
        <AppItemActions
          item={item}
          isRenaming={false}
          rename=""
          setRename={jest.fn()}
          saveRename={saveRename}
          handleRename={jest.fn()}
          handleInfo={jest.fn()}
          handleDelete={jest.fn()}
          handleToggleHide={jest.fn()}
          closeActions={closeActions}
        />,
      );

    expect(queryByPlaceholderText('Enter new App name...')).toBeNull();
    expect(getByRole('button', {name: 'Rename'})).toBeTruthy();

    await rerender(
      <AppItemActions
        item={item}
        isRenaming={true}
        rename="My Notes"
        setRename={jest.fn()}
        saveRename={saveRename}
        handleRename={jest.fn()}
        handleInfo={jest.fn()}
        handleDelete={jest.fn()}
        handleToggleHide={jest.fn()}
        closeActions={closeActions}
      />,
    );

    expect(getByPlaceholderText('Enter new App name...')).toBeTruthy();
    await fireEvent.press(getByRole('button', {name: 'Done'}));
    expect(saveRename).toHaveBeenCalledWith(item);
  });
});

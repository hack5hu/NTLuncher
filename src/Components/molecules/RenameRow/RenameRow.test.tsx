import React from 'react';
import {fireEvent, render} from '@testing-library/react-native';
import useAppStore from '../../../Store/AppStore';
import {DEFAULT_SETTINGS} from '../../../Constants/ConstantVar';
import RenameRow from './RenameRow';

describe('RenameRow (RNTL)', () => {
  const item = {label: 'Notes', packageName: 'com.notes', index: 0};

  beforeEach(() => {
    useAppStore.setState({settingState: {...DEFAULT_SETTINGS}});
  });

  it('capitalizes first letter on input change and handles Done, Submit, and Cancel', async () => {
    const setRename = jest.fn();
    const handleRename = jest.fn();
    const closeActions = jest.fn();

    const {getByPlaceholderText, getByRole} = await render(
      <RenameRow
        item={item}
        rename="Notes"
        setRename={setRename}
        handleRename={handleRename}
        closeActions={closeActions}
      />,
    );

    const input = getByPlaceholderText('Enter new App name...');
    await fireEvent.changeText(input, 'work notes');
    expect(setRename).toHaveBeenCalledWith('Work notes');

    await fireEvent(input, 'submitEditing');
    expect(handleRename).toHaveBeenCalledWith(item);

    await fireEvent.press(getByRole('button', {name: 'Done'}));
    expect(handleRename).toHaveBeenCalledTimes(2);

    await fireEvent.press(getByRole('button', {name: 'Cancel'}));
    expect(closeActions).toHaveBeenCalledTimes(1);
  });
});

import React from 'react';
import {fireEvent, render} from '@testing-library/react-native';
import useAppStore from '../../../Store/AppStore';
import {DEFAULT_SETTINGS, ThemeMode} from '../../../Constants/ConstantVar';
import InputBox from './InputBox';

describe('InputBox (RNTL)', () => {
  beforeEach(() => {
    useAppStore.setState({settingState: {...DEFAULT_SETTINGS}});
  });

  it('hides clear button when empty, shows when non-empty, and clears text on press', async () => {
    const onChangeText = jest.fn();
    const {getByPlaceholderText, queryByRole, rerender} = await render(
      <InputBox
        value=""
        onChangeText={onChangeText}
        placeholder="Search apps..."
      />,
    );

    expect(queryByRole('button', {name: 'Clear search'})).toBeNull();
    await fireEvent.changeText(getByPlaceholderText('Search apps...'), 'maps');
    expect(onChangeText).toHaveBeenCalledWith('maps');

    await rerender(
      <InputBox
        value="maps"
        onChangeText={onChangeText}
        placeholder="Search apps..."
      />,
    );
    const clearBtn = queryByRole('button', {name: 'Clear search'});
    expect(clearBtn).toBeTruthy();
    await fireEvent.press(clearBtn!);
    expect(onChangeText).toHaveBeenCalledWith('');
  });

  it('supports custom placeholder and dark/AMOLED theme styling', async () => {
    useAppStore.setState({
      settingState: {...DEFAULT_SETTINGS, themeMode: ThemeMode.AMOLED},
    });
    const {getByPlaceholderText} = await render(
      <InputBox
        value="test"
        onChangeText={jest.fn()}
        placeholder="Filter..."
      />,
    );
    const input = getByPlaceholderText('Filter...');
    expect(input.props.style).toEqual(
      expect.arrayContaining([expect.objectContaining({color: '#F3F4F6'})]),
    );
  });
});

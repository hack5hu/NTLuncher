import React from 'react';
import {Linking} from 'react-native';
import {fireEvent, render} from '@testing-library/react-native';
import useAppStore from '../../../Store/AppStore';
import {DEFAULT_SETTINGS} from '../../../Constants/ConstantVar';
import AppListEmptyState from './AppListEmptyState';

describe('AppListEmptyState (RNTL)', () => {
  beforeEach(() => {
    useAppStore.setState({settingState: {...DEFAULT_SETTINGS}});
  });

  it('shows "No hidden apps" without web search when showHiddenApps is true', async () => {
    const {getByText, queryByText} = await render(
      <AppListEmptyState showHiddenApps={true} searchQuery="cam" />,
    );
    expect(getByText('No hidden apps')).toBeTruthy();
    expect(queryByText(/Search/)).toBeNull();
  });

  it('shows "No matching apps found" and opens encoded Google search URL on press', async () => {
    const spy = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    const {getByText} = await render(
      <AppListEmptyState showHiddenApps={false} searchQuery="  hello world  " />,
    );
    expect(getByText('No matching apps found')).toBeTruthy();
    await fireEvent.press(getByText('Search "hello world" on Web'));
    expect(spy).toHaveBeenCalledWith(
      'https://www.google.com/search?q=hello%20world',
    );
    spy.mockRestore();
  });

  it('handles Linking.openURL rejection gracefully', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const spy = jest
      .spyOn(Linking, 'openURL')
      .mockRejectedValue(new Error('No browser'));
    const {getByText} = await render(
      <AppListEmptyState showHiddenApps={false} searchQuery="test" />,
    );
    await fireEvent.press(getByText('Search "test" on Web'));
    await Promise.resolve();
    expect(warnSpy).toHaveBeenCalled();
    spy.mockRestore();
    warnSpy.mockRestore();
  });
});

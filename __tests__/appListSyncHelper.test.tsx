import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import {NativeModules, Text} from 'react-native';
import useAppStore from '@/Store/AppStore';
import {initialState} from '@/Store/StoreState';
import {syncInstalledApps} from '@/helper/appListSyncHelper';
import AppListItem from 'molecule/AppListItem/AppListItem';

describe('appListSyncHelper & new-app star badge', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useAppStore.setState({
      ...initialState,
      apps: [],
    });
  });

  it('does not mark pre-installed apps as new on cold start', async () => {
    NativeModules.AppList.getInstalledApps.mockResolvedValueOnce(
      JSON.stringify([
        {label: 'Phone', packageName: 'com.android.dialer', index: 0},
        {label: 'Chrome', packageName: 'com.android.chrome', index: 1},
      ]),
    );

    await syncInstalledApps();

    const apps = useAppStore.getState().apps;
    expect(apps).toHaveLength(2);
    expect(apps.every(a => !a.isNew)).toBe(true);
  });

  it('marks newly installed apps with isNew and clears flag via clearNewAppFlag', async () => {
    useAppStore.setState({
      apps: [
        {label: 'Phone', packageName: 'com.android.dialer', index: 0, isNew: false},
      ],
    });

    NativeModules.AppList.getInstalledApps.mockResolvedValueOnce(
      JSON.stringify([
        {label: 'Phone', packageName: 'com.android.dialer', index: 0},
        {label: 'Signal', packageName: 'org.thoughtcrime.securesms', index: 1},
      ]),
    );

    await syncInstalledApps('org.thoughtcrime.securesms');

    const signal = useAppStore
      .getState()
      .apps.find(a => a.packageName === 'org.thoughtcrime.securesms');
    expect(signal?.isNew).toBe(true);

    let renderer!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      renderer = ReactTestRenderer.create(
        <AppListItem item={signal!} onPress={jest.fn()} index={1} />,
      );
    });

    const textContent = renderer.root
      .findByType(Text)
      .props.children.flat()
      .join('');
    expect(textContent).toBe('★ Signal');

    await act(async () => {
      renderer.unmount();
    });

    useAppStore.getState().clearNewAppFlag('org.thoughtcrime.securesms');
    const updated = useAppStore
      .getState()
      .apps.find(a => a.packageName === 'org.thoughtcrime.securesms');
    expect(updated?.isNew).toBe(false);
  });
});

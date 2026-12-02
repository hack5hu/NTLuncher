import {
  setAppListVisible,
  setApps,
  setHomeApp,
  setSettingState,
  toggleHideApp,
} from './StoreActions';
import {initialState} from './StoreState';
import useAppStore from './AppStore';
import {SettingKey, ThemeMode} from '../Constants/ConstantVar';

describe('Store (StoreActions & AppStore)', () => {
  it('updates apps, homeApps, hidden state, settings, and modal visibility', () => {
    const apps = [{label: 'Maps', packageName: 'com.maps', index: 0}];
    let state = setApps(apps)(initialState);
    expect(state.apps).toEqual(apps);

    state = setHomeApp(apps)(state);
    expect(state.homeApps).toEqual(apps);

    state = toggleHideApp('com.maps')(state);
    expect(state.apps[0].isHidden).toBe(true);
    state = toggleHideApp('com.maps')(state);
    expect(state.apps[0].isHidden).toBe(false);

    state = setSettingState({[SettingKey.THEME_MODE]: ThemeMode.DARK})(state);
    expect(state.settingState[SettingKey.THEME_MODE]).toBe(ThemeMode.DARK);

    state = setAppListVisible(true)(state);
    expect(state.isAppListVisible).toBe(true);
  });

  it('migrates v1 persisted state to enable dailyNewWallpaper and leaves v2 untouched', async () => {
    const migrate = useAppStore.persist.getOptions().migrate;
    expect(migrate).toBeDefined();

    const migrated = (await migrate!(
      {settingState: {...initialState.settingState, dailyNewWallpaper: false}},
      1,
    )) as {settingState: {dailyNewWallpaper: boolean}};
    expect(migrated.settingState.dailyNewWallpaper).toBe(true);

    const v2State = {
      settingState: {...initialState.settingState, dailyNewWallpaper: false},
    };
    const untouched = (await migrate!(v2State, 2)) as {
      settingState: {dailyNewWallpaper: boolean};
    };
    expect(untouched.settingState.dailyNewWallpaper).toBe(false);
  });
});

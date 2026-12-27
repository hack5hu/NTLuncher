import AsyncStorage from '@react-native-async-storage/async-storage';
import {create} from 'zustand';
import {createJSONStorage, persist} from 'zustand/middleware';
import {DateTimeVisibility} from '@/Constants/ConstantVar';
import {actions, AppState, initialState} from './StoreState';

export type AppStore = AppState & ReturnType<typeof actions>;

const useAppStore = create<AppStore>()(
  persist(
    (set, _get) => ({
      ...initialState,
      ...actions(set),
    }),
    {
      name: 'app-storage',
      version: 3,
      storage: createJSONStorage(() => AsyncStorage),
      migrate: (persistedState: unknown, version: number) => {
        const state = (persistedState || {}) as Partial<AppState>;
        if (!state.settingState) return state;
        let nextSettings = {...state.settingState};
        if (version < 2) {
          nextSettings = {
            ...initialState.settingState,
            ...nextSettings,
            dailyNewWallpaper: true,
          };
        }
        if (version < 3 && typeof nextSettings.showDateTime === 'boolean') {
          nextSettings = {
            ...nextSettings,
            showDateTime: nextSettings.showDateTime
              ? DateTimeVisibility.ON
              : DateTimeVisibility.OFF,
          };
        }
        return {
          ...state,
          settingState: nextSettings,
        };
      },
      partialize: (state: AppStore) => ({
        apps: state.apps,
        homeApps: state.homeApps,
        settingState: state.settingState,
      }),
    },
  ),
);

export default useAppStore;

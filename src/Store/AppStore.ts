import AsyncStorage from '@react-native-async-storage/async-storage';
import {create} from 'zustand';
import {createJSONStorage, persist} from 'zustand/middleware';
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
      version: 2,
      storage: createJSONStorage(() => AsyncStorage),
      migrate: (persistedState: unknown, version: number) => {
        const state = (persistedState || {}) as Partial<AppState>;
        if (version < 2 && state.settingState) {
          return {
            ...state,
            settingState: {
              ...initialState.settingState,
              ...state.settingState,
              dailyNewWallpaper: true,
            },
          };
        }
        return state;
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

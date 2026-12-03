import React from 'react';
import {Text} from 'react-native';
import {render} from '@testing-library/react-native';
import useAppStore from '../Store/AppStore';
import {DEFAULT_SETTINGS, ThemeMode} from '../Constants/ConstantVar';
import {
  getThemeColors,
  isDarkThemeMode,
  LauncherThemes,
  useThemeColors,
} from './index';

const ThemeProbe: React.FC = () => {
  const colors = useThemeColors();
  return <Text>{colors.surface}</Text>;
};

describe('theme (colors & useThemeColors)', () => {
  it('identifies dark and AMOLED themes via isDarkThemeMode', () => {
    expect(isDarkThemeMode(ThemeMode.LIGHT)).toBe(false);
    expect(isDarkThemeMode(ThemeMode.DARK)).toBe(true);
    expect(isDarkThemeMode(ThemeMode.AMOLED)).toBe(true);
    expect(isDarkThemeMode(undefined)).toBe(false);
  });

  it('returns matching palettes from getThemeColors with Light fallback', () => {
    expect(getThemeColors(ThemeMode.LIGHT)).toBe(LauncherThemes.Light);
    expect(getThemeColors(ThemeMode.DARK)).toBe(LauncherThemes.Dark);
    expect(getThemeColors(ThemeMode.AMOLED)).toBe(LauncherThemes.Amoled);
    expect(getThemeColors('Unknown')).toBe(LauncherThemes.Light);
  });

  it('useThemeColors reacts to store themeMode', async () => {
    useAppStore.setState({
      settingState: {...DEFAULT_SETTINGS, themeMode: ThemeMode.AMOLED},
    });
    const {getByText} = await render(<ThemeProbe />);
    expect(getByText(LauncherThemes.Amoled.surface)).toBeTruthy();
  });
});

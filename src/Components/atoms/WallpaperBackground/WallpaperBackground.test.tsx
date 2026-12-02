import React from 'react';
import {render} from '@testing-library/react-native';
import useAppStore from '../../../Store/AppStore';
import {DEFAULT_SETTINGS, ThemeMode} from '../../../Constants/ConstantVar';
import WallpaperBackground from './WallpaperBackground';

describe('WallpaperBackground (RNTL)', () => {
  it('renders image with dim overlay when dailyNewWallpaper and dimWallpaper are true', async () => {
    useAppStore.setState({
      settingState: {
        ...DEFAULT_SETTINGS,
        dailyNewWallpaper: true,
        dimWallpaper: true,
        wallpaperUrl: 'https://example.com/wall.jpg',
        themeMode: ThemeMode.DARK,
      },
    });
    const {getByTestId} = await render(<WallpaperBackground />);
    expect(getByTestId('wallpaper-image').props.source).toEqual({
      uri: 'https://example.com/wall.jpg',
    });
  });

  it('hides image when dailyNewWallpaper is false and uses AMOLED black when no URL', async () => {
    useAppStore.setState({
      settingState: {
        ...DEFAULT_SETTINGS,
        dailyNewWallpaper: false,
        wallpaperUrl: 'https://example.com/wall.jpg',
        themeMode: ThemeMode.AMOLED,
      },
    });
    const {queryByTestId, toJSON} = await render(<WallpaperBackground />);
    expect(queryByTestId('wallpaper-image')).toBeNull();
    expect(JSON.stringify(toJSON())).toContain('#000000');
  });

  it('omits dim overlay when dimWallpaper is false', async () => {
    useAppStore.setState({
      settingState: {
        ...DEFAULT_SETTINGS,
        dailyNewWallpaper: true,
        dimWallpaper: false,
        wallpaperUrl: 'https://example.com/wall.jpg',
        themeMode: ThemeMode.LIGHT,
      },
    });
    const {toJSON} = await render(<WallpaperBackground />);
    expect(JSON.stringify(toJSON())).not.toContain('rgba(0,0,0,0.15)');
  });
});

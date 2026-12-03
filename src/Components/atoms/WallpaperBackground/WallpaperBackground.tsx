import React from 'react';
import {Image, StyleSheet, View} from 'react-native';
import useAppStore from '@/Store/AppStore';
import {ThemeMode} from '@/Constants/ConstantVar';
import {useThemeColors} from '@/theme';

const WallpaperBackground = () => {
  const dailyNewWallpaper = useAppStore(
    state => state.settingState?.dailyNewWallpaper,
  );
  const storedWallpaperUrl = useAppStore(
    state => state.settingState?.wallpaperUrl,
  );
  const themeMode = useAppStore(state => state.settingState?.themeMode);
  const dimWallpaper = useAppStore(state => state.settingState?.dimWallpaper);
  const colors = useThemeColors();
  const wallpaperUrl = dailyNewWallpaper ? storedWallpaperUrl : '';
  const isAmoled = themeMode === ThemeMode.AMOLED;
  const shouldDim = dimWallpaper !== false;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {wallpaperUrl ? (
        <>
          <Image
            testID="wallpaper-image"
            key={String(wallpaperUrl)}
            source={{uri: String(wallpaperUrl)}}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
          />
          {shouldDim && (
            <View
              style={[
                StyleSheet.absoluteFill,
                {backgroundColor: colors.wallpaperOverlay},
              ]}
            />
          )}
        </>
      ) : (
        <View
          style={[
            StyleSheet.absoluteFill,
            {backgroundColor: isAmoled ? colors.amoledBg : colors.surface},
          ]}
        />
      )}
    </View>
  );
};

export default WallpaperBackground;

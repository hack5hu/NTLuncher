import {NativeModules} from 'react-native';
import {
  DEFAULT_DARK_WALLPAPER_URL,
  DEFAULT_LIGHT_WALLPAPER_URL,
  BING_WALLPAPER_API_URL,
  fetchDailyWallpaper,
  fetchRandomDailyWallpaper,
  getOlauncherDayKey,
  getTodayDateKey,
  OLAUNCHER_WALLPAPER_GIST_URL,
  pickWallpaperFromGistData,
  resetWallpaperCache,
  updateSystemWallpaper,
} from '@/helper/wallpaperHelper';

describe('wallpaperHelper - Daily Wallpaper & Edge Cases', () => {
  const sampleDate = new Date(2026, 10, 27); // Nov 27, 2026 -> month=10, day-1=26

  beforeEach(() => {
    jest.clearAllMocks();
    resetWallpaperCache();
    (globalThis as unknown as {fetch: jest.Mock}).fetch = jest.fn();
    NativeModules.AppList.setWallpaper = jest.fn(() => Promise.resolve(true));
  });

  it('formats date keys correctly', () => {
    expect(getTodayDateKey(sampleDate)).toBe('2026-11-27');
    expect(getOlauncherDayKey(sampleDate)).toBe('10_26');
  });

  it('picks light/dark wallpaper for exact month_day key and handles fallbacks', () => {
    const data = {
      '0_0': {light: 'https://example.com/first-light', dark: 'https://example.com/first-dark'},
      '0_26': {light: 'https://example.com/day-light', dark: 'https://example.com/day-dark'},
      '10_26': {light: 'https://example.com/nov27-light', dark: 'https://example.com/nov27-dark'},
    };

    expect(pickWallpaperFromGistData(data, false, sampleDate)).toBe(
      'https://example.com/nov27-light',
    );
    expect(pickWallpaperFromGistData(data, true, sampleDate)).toBe(
      'https://example.com/nov27-dark',
    );

    // Fallback to 0_<day> when month key is absent
    const fallbackDayData = {
      '0_0': data['0_0'],
      '0_26': data['0_26'],
    };
    expect(pickWallpaperFromGistData(fallbackDayData, true, sampleDate)).toBe(
      'https://example.com/day-dark',
    );

    // Fallback to first entry when neither key exists
    expect(pickWallpaperFromGistData({'0_0': data['0_0']}, false, sampleDate)).toBe(
      'https://example.com/first-light',
    );

    // Fallback to light when dark URL is missing
    expect(
      pickWallpaperFromGistData({'10_26': {light: 'https://example.com/only-light'}}, true, sampleDate),
    ).toBe('https://example.com/only-light');

    // Invalid/empty data returns null
    expect(pickWallpaperFromGistData(null, false, sampleDate)).toBeNull();
    expect(pickWallpaperFromGistData({}, false, sampleDate)).toBeNull();
  });

  it('prioritizes exact shifting festival dates, then fixed annual events, then daily entries', () => {
    const diwali2027 = new Date(2027, 9, 29); // 2027-10-29
    const christmas2028 = new Date(2028, 11, 25); // 2028-12-25
    const normalDay = new Date(2027, 2, 10); // 2027-03-10
    const feed = {
      events: {
        '2027-10-29': {
          name: 'Diwali',
          light: 'https://example.com/diwali-light',
          dark: 'https://example.com/diwali-dark',
        },
        '12-25': {
          name: 'Christmas',
          light: 'https://example.com/xmas-light',
          dark: 'https://example.com/xmas-dark',
        },
      },
      '10_29': {light: 'https://example.com/oct29-light', dark: 'https://example.com/oct29-dark'},
      '12_25': {light: 'https://example.com/dec25-light', dark: 'https://example.com/dec25-dark'},
      '3_10': {light: 'https://example.com/mar10-light', dark: 'https://example.com/mar10-dark'},
    };

    expect(pickWallpaperFromGistData(feed, true, diwali2027)).toBe(
      'https://example.com/diwali-dark',
    );
    expect(pickWallpaperFromGistData(feed, false, christmas2028)).toBe(
      'https://example.com/xmas-light',
    );
    expect(pickWallpaperFromGistData(feed, true, normalDay)).toBe(
      'https://example.com/mar10-dark',
    );
    // Never treat data.events as a wallpaper fallback
    expect(
      pickWallpaperFromGistData({events: feed.events}, false, normalDay),
    ).toBeNull();
  });

  it('fetches from Olauncher Gist URL first', async () => {
    const fetchMock = (globalThis as unknown as {fetch: jest.Mock}).fetch;
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        '10_26': {light: 'https://images.unsplash.com/light-today', dark: 'https://images.unsplash.com/dark-today'},
      }),
    });

    const url = await fetchDailyWallpaper(false, sampleDate);
    expect(fetchMock.mock.calls[0][0]).toBe(OLAUNCHER_WALLPAPER_GIST_URL);
    expect(url).toBe('https://images.unsplash.com/light-today');
  });

  it('falls back to theme default wallpaper when repo wallpapers.json fails (no Bing call)', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const fetchMock = (globalThis as unknown as {fetch: jest.Mock}).fetch;
    fetchMock.mockRejectedValueOnce(new Error('Network error'));

    const url = await fetchDailyWallpaper(false, sampleDate);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(OLAUNCHER_WALLPAPER_GIST_URL);
    expect(fetchMock.mock.calls[0][0]).not.toBe(BING_WALLPAPER_API_URL);
    expect(url).toBe(DEFAULT_LIGHT_WALLPAPER_URL);
    warnSpy.mockRestore();
  });

  it('returns null gracefully when both Gist and Bing fail', async () => {
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const fetchMock = (globalThis as unknown as {fetch: jest.Mock}).fetch;
    fetchMock.mockRejectedValue(new Error('Offline'));

    const darkUrl = await fetchDailyWallpaper(true, sampleDate);
    expect(darkUrl).toBe(DEFAULT_DARK_WALLPAPER_URL);
    const lightUrl = await fetchDailyWallpaper(false, sampleDate);
    expect(lightUrl).toBe(DEFAULT_LIGHT_WALLPAPER_URL);
    warnSpy.mockRestore();
  });

  it('updates system wallpaper via native module and guards empty URL', async () => {
    expect(await updateSystemWallpaper('')).toBe(false);
    expect(NativeModules.AppList.setWallpaper).not.toHaveBeenCalled();

    expect(await updateSystemWallpaper('https://example.com/wall.jpg')).toBe(true);
    expect(NativeModules.AppList.setWallpaper).toHaveBeenCalledWith(
      'https://example.com/wall.jpg',
      false,
    );
  });

  it('fetches a random wallpaper avoiding currentUrl when multiple exist', async () => {
    const fetchMock = (globalThis as unknown as {fetch: jest.Mock}).fetch;
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        '0_0': {light: 'https://example.com/a.jpg', dark: 'https://example.com/a-dark.jpg'},
        '0_1': {light: 'https://example.com/b.jpg', dark: 'https://example.com/b-dark.jpg'},
      }),
    });

    const url = await fetchRandomDailyWallpaper(false, 'https://example.com/a.jpg');
    expect(url).toBe('https://example.com/b.jpg');
  });
});


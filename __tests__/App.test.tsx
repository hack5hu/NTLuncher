/**
 * @format
 */

import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import App from '../App';

jest.mock('@/helper/wallpaperHelper', () => ({
  fetchDailyWallpaper: jest.fn().mockResolvedValue(null),
  getTodayDateKey: jest.fn(() => '2026-12-27'),
  updateSystemWallpaper: jest.fn().mockResolvedValue(false),
  refreshAndApplyWallpaper: jest.fn().mockResolvedValue(undefined),
}));

test('renders correctly', () => {
  let renderer: any;
  act(() => {
    renderer = ReactTestRenderer.create(<App />);
  });
  expect(renderer).toBeDefined();
  act(() => {
    renderer.unmount();
  });
});






import {
  AppLanguage,
  LANGUAGE_OPTIONS,
  getLanguageCode,
  translate,
} from '@/localization';

describe('localization (20 languages)', () => {
  it('supports exactly 20 languages with labels', () => {
    expect(LANGUAGE_OPTIONS).toHaveLength(20);
    expect(Object.values(AppLanguage)).toHaveLength(20);
  });

  it('translates core keys across all 20 languages and interpolates params', () => {
    for (const lang of Object.values(AppLanguage)) {
      const settingsLabel = translate(lang, 'settings');
      const webSearch = translate(lang, 'searchOnWeb', {query: 'Weather'});
      expect(settingsLabel.length).toBeGreaterThan(0);
      expect(webSearch).toContain('Weather');
    }
  });

  it('falls back to English for unknown language codes and un-overridden keys', () => {
    expect(getLanguageCode('unknown-lang')).toBe(AppLanguage.EN);
    expect(translate(AppLanguage.HI, 'settings')).toBe('सेटिंग्स');
    expect(translate(AppLanguage.FR, 'lockPortrait')).toBe('Lock portrait');
  });
});


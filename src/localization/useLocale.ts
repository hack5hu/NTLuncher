import {useCallback} from 'react';
import useAppStore from '@/Store/AppStore';
import {EN_STRINGS} from './translations/en';
import {GLOBAL_ASIA_MENA_STRINGS} from './translations/globalAsiaMena';
import {GLOBAL_EUROPE_STRINGS} from './translations/globalEurope';
import {INDIC_SOUTH_EAST_STRINGS} from './translations/indicSouthEast';
import {INDIC_WEST_NORTH_STRINGS} from './translations/indicWestNorth';
import {AppLanguage, LocaleKey, LocaleStrings} from './types';

const TRANSLATIONS: Record<AppLanguage, Partial<LocaleStrings>> = {
  [AppLanguage.EN]: EN_STRINGS,
  ...INDIC_WEST_NORTH_STRINGS,
  ...INDIC_SOUTH_EAST_STRINGS,
  ...GLOBAL_EUROPE_STRINGS,
  ...GLOBAL_ASIA_MENA_STRINGS,
};

export const getLanguageCode = (value?: unknown): AppLanguage => {
  const str = String(value ?? AppLanguage.EN);
  return Object.values(AppLanguage).includes(str as AppLanguage)
    ? (str as AppLanguage)
    : AppLanguage.EN;
};

export const translate = (
  language: AppLanguage,
  key: LocaleKey,
  params?: Record<string, string | number>,
): string => {
  const dict = TRANSLATIONS[language];
  let template = dict?.[key] ?? EN_STRINGS[key];
  if (params) {
    for (const [paramKey, paramVal] of Object.entries(params)) {
      template = template.replace(
        new RegExp(`\\{\\{${paramKey}\\}\\}`, 'g'),
        String(paramVal),
      );
    }
  }
  return template;
};

export const useLocale = () => {
  const rawLang = useAppStore(state => state.settingState?.language);
  const language = getLanguageCode(rawLang);

  const t = useCallback(
    (key: LocaleKey, params?: Record<string, string | number>) =>
      translate(language, key, params),
    [language],
  );

  return {language, t};
};


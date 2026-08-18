import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';
import * as SecureStore from 'expo-secure-store';

import en from './locales/en.json';
import hi from './locales/hi.json';
import te from './locales/te.json';
import ta from './locales/ta.json';

const LANGUAGE_KEY = 'agrivision_language';

const resources = {
  en: { translation: en },
  hi: { translation: hi },
  te: { translation: te },
  ta: { translation: ta },
};

const initI18n = async () => {
  let savedLanguage = await SecureStore.getItemAsync(LANGUAGE_KEY);
  
  if (!savedLanguage) {
    const deviceLocale = getLocales()[0]?.languageCode;
    savedLanguage = resources[deviceLocale as keyof typeof resources] ? deviceLocale : 'en';
  }

  i18n
    .use(initReactI18next)
    .init({
      resources,
      lng: savedLanguage || 'en',
      fallbackLng: 'en',
      interpolation: {
        escapeValue: false, // React already safes from xss
      },
      parseMissingKeyHandler: (key: string, defaultValue?: string) => {
        if (defaultValue) return defaultValue;
        let last = key;
        if (key.includes('.')) {
          const parts = key.split('.');
          last = parts[parts.length - 1];
        }
        // Split camelCase or snake_case
        const splitText = last
          .replace(/([a-z])([A-Z])/g, '$1 $2')
          .replace(/_/g, ' ')
          .trim();
        if (!splitText) return key;
        const words = splitText.split(/\s+/).map(w => w.charAt(0).toUpperCase() + w.slice(1));
        return words.join(' ');
      },
    });
};

initI18n();

export const changeLanguage = async (lng: string) => {
  await SecureStore.setItemAsync(LANGUAGE_KEY, lng);
  i18n.changeLanguage(lng);
};

export default i18n;

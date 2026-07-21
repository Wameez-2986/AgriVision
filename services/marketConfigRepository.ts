import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SECURE_KEYS = {
  GEMINI_KEY: 'mandi_api_gemini_key',
  MANDI_KEY: 'mandi_api_key',
};

const STORAGE_KEYS = {
  BASE_URL: 'mandi_api_base_url',
  DAILY_ID: 'mandi_api_daily_id',
  VARIETY_ID: 'mandi_api_variety_id',
};

export interface MarketConfig {
  geminiKey: string;
  mandiKey: string;
  baseUrl: string;
  dailyResourceId: string;
  varietyResourceId: string;
}

export const marketConfigRepository = {
  async getConfig(): Promise<MarketConfig> {
    try {
      const secGemini = await SecureStore.getItemAsync(SECURE_KEYS.GEMINI_KEY);
      const secMandi = await SecureStore.getItemAsync(SECURE_KEYS.MANDI_KEY);
      const dbBaseUrl = await AsyncStorage.getItem(STORAGE_KEYS.BASE_URL);
      const dbDaily = await AsyncStorage.getItem(STORAGE_KEYS.DAILY_ID);
      const dbVariety = await AsyncStorage.getItem(STORAGE_KEYS.VARIETY_ID);

      return {
        geminiKey: secGemini || process.env.EXPO_PUBLIC_GEMINI_API_KEY || '',
        mandiKey: secMandi || process.env.EXPO_PUBLIC_AGNI_MARKET_API_KEY || process.env.EXPO_PUBLIC_MANDI_PRICES || process.env.EXPO_PUBLIC_AGMARKNET_API_KEY || '',
        baseUrl: dbBaseUrl || process.env.EXPO_PUBLIC_AGMARKNET_BASE_URL || 'https://api.data.gov.in/resource',
        dailyResourceId: dbDaily || process.env.EXPO_PUBLIC_AGMARKNET_DAILY_RESOURCE_ID || '9ef84a2f-2a54-4608-a471-2ed225f90d74',
        varietyResourceId: dbVariety || process.env.EXPO_PUBLIC_AGMARKNET_VARIETY_RESOURCE_ID || '10a5d401-447a-471a-a035-77987e02584b',
      };
    } catch (e) {
      console.warn('Failed to load configuration from marketConfigRepository:', e);
      return {
        geminiKey: process.env.EXPO_PUBLIC_GEMINI_API_KEY || '',
        mandiKey: process.env.EXPO_PUBLIC_AGNI_MARKET_API_KEY || process.env.EXPO_PUBLIC_MANDI_PRICES || process.env.EXPO_PUBLIC_AGMARKNET_API_KEY || '',
        baseUrl: process.env.EXPO_PUBLIC_AGMARKNET_BASE_URL || 'https://api.data.gov.in/resource',
        dailyResourceId: process.env.EXPO_PUBLIC_AGMARKNET_DAILY_RESOURCE_ID || '9ef84a2f-2a54-4608-a471-2ed225f90d74',
        varietyResourceId: process.env.EXPO_PUBLIC_AGMARKNET_VARIETY_RESOURCE_ID || '10a5d401-447a-471a-a035-77987e02584b',
      };
    }
  },

  async saveConfig(config: MarketConfig): Promise<void> {
    if (config.geminiKey) {
      await SecureStore.setItemAsync(SECURE_KEYS.GEMINI_KEY, config.geminiKey);
    } else {
      await SecureStore.deleteItemAsync(SECURE_KEYS.GEMINI_KEY);
    }

    if (config.mandiKey) {
      await SecureStore.setItemAsync(SECURE_KEYS.MANDI_KEY, config.mandiKey);
    } else {
      await SecureStore.deleteItemAsync(SECURE_KEYS.MANDI_KEY);
    }

    await AsyncStorage.setItem(STORAGE_KEYS.BASE_URL, config.baseUrl);
    await AsyncStorage.setItem(STORAGE_KEYS.DAILY_ID, config.dailyResourceId);
    await AsyncStorage.setItem(STORAGE_KEYS.VARIETY_ID, config.varietyResourceId);

    // Synchronize process env immediately for runtime compatibility
    process.env.EXPO_PUBLIC_GEMINI_API_KEY = config.geminiKey;
    process.env.EXPO_PUBLIC_MANDI_PRICES = config.mandiKey;
    process.env.EXPO_PUBLIC_AGMARKNET_API_KEY = config.mandiKey;
    process.env.EXPO_PUBLIC_AGMARKNET_BASE_URL = config.baseUrl;
    process.env.EXPO_PUBLIC_AGMARKNET_DAILY_RESOURCE_ID = config.dailyResourceId;
    process.env.EXPO_PUBLIC_AGMARKNET_VARIETY_RESOURCE_ID = config.varietyResourceId;
  },

  async resetConfig(): Promise<void> {
    await SecureStore.deleteItemAsync(SECURE_KEYS.GEMINI_KEY);
    await SecureStore.deleteItemAsync(SECURE_KEYS.MANDI_KEY);
    await AsyncStorage.removeItem(STORAGE_KEYS.BASE_URL);
    await AsyncStorage.removeItem(STORAGE_KEYS.DAILY_ID);
    await AsyncStorage.removeItem(STORAGE_KEYS.VARIETY_ID);

    delete (process.env as any).EXPO_PUBLIC_GEMINI_API_KEY;
    delete (process.env as any).EXPO_PUBLIC_MANDI_PRICES;
    delete (process.env as any).EXPO_PUBLIC_AGMARKNET_API_KEY;
    delete (process.env as any).EXPO_PUBLIC_AGMARKNET_BASE_URL;
    delete (process.env as any).EXPO_PUBLIC_AGMARKNET_DAILY_RESOURCE_ID;
    delete (process.env as any).EXPO_PUBLIC_AGMARKNET_VARIETY_RESOURCE_ID;
  }
};

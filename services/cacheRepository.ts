import AsyncStorage from '@react-native-async-storage/async-storage';
import { PriceRecord, PriceAlert, GeocodeCache } from './marketModels';

const KEYS = {
  PRICES: '@mandi_prices_cache',
  FAVORITES: '@mandi_favorites_cache',
  ALERTS: '@mandi_price_alerts',
  GEOCODE: '@mandi_geocode_cache',
  LAST_UPDATED: '@mandi_prices_last_updated',
};

let alertsQueue: Promise<any> = Promise.resolve();
let pricesQueue: Promise<any> = Promise.resolve();

const MAX_HISTORICAL_AGE_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

const parseRecordDate = (dateStr: string): number => {
  if (!dateStr) return 0;
  const parts = dateStr.split('/');
  if (parts.length === 3) {
    const day = Number(parts[0]);
    const month = Number(parts[1]) - 1;
    const year = Number(parts[2]);
    const d = new Date(year, month, day);
    return isNaN(d.getTime()) ? 0 : d.getTime();
  }
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? 0 : d.getTime();
};

const normalizeComponent = (str?: string): string => {
  if (!str) return '';
  return str
    .trim()
    .replace(/\s*\(\s*/g, '(')
    .replace(/\s*\)\s*/g, ')')
    .toLowerCase()
    .replace(/\s+/g, '_');
};

const getRecordKey = (r: PriceRecord): string => {
  return [
    normalizeComponent(r.state),
    normalizeComponent(r.district),
    normalizeComponent(r.market),
    normalizeComponent(r.commodity),
    normalizeComponent(r.variety),
    normalizeComponent(r.arrivalDate),
  ].join('_');
};

export const cacheRepository = {
  async getPrices(): Promise<PriceRecord[]> {
    try {
      const data = await AsyncStorage.getItem(KEYS.PRICES);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.warn('Failed to read prices cache', e);
      return [];
    }
  },

  async savePrices(newPrices: PriceRecord[]): Promise<void> {
    if (!Array.isArray(newPrices) || newPrices.length === 0) return;

    pricesQueue = pricesQueue.then(async () => {
      try {
        const existingPrices = await this.getPrices();
        const recordMap = new Map<string, PriceRecord>();

        // 1. Populate map with existing cached records
        for (const record of existingPrices) {
          if (!record || !record.state || !record.commodity) continue;
          const key = getRecordKey(record);
          recordMap.set(key, record);
        }

        // 2. Overlay newly fetched records (deduplicate and update with newest data)
        for (const record of newPrices) {
          if (!record || !record.state || !record.commodity) continue;
          const key = getRecordKey(record);
          recordMap.set(key, record);
        }

        // 3. Prune records older than 30 days
        const now = Date.now();
        const mergedList: PriceRecord[] = [];

        for (const record of recordMap.values()) {
          const recordTime = parseRecordDate(record.arrivalDate);
          if (recordTime > 0 && now - recordTime > MAX_HISTORICAL_AGE_MS) {
            continue; // Prune entries older than 30 days
          }
          mergedList.push(record);
        }

        await AsyncStorage.setItem(KEYS.PRICES, JSON.stringify(mergedList));
      } catch (e) {
        console.warn('Failed to save prices cache', e);
      }
    });

    return pricesQueue;
  },

  async clearPricesCache(): Promise<void> {
    try {
      await AsyncStorage.removeItem(KEYS.PRICES);
      await AsyncStorage.removeItem(KEYS.LAST_UPDATED);
    } catch (e) {
      console.warn('Failed to clear prices cache', e);
    }
  },

  async getFavorites(): Promise<string[]> {
    try {
      const data = await AsyncStorage.getItem(KEYS.FAVORITES);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.warn('Failed to read favorites cache', e);
      return [];
    }
  },

  async saveFavorites(favorites: string[]): Promise<void> {
    try {
      await AsyncStorage.setItem(KEYS.FAVORITES, JSON.stringify(favorites));
    } catch (e) {
      console.warn('Failed to save favorites cache', e);
    }
  },

  async toggleFavorite(commodity: string): Promise<string[]> {
    try {
      const current = await this.getFavorites();
      const next = current.includes(commodity)
        ? current.filter(x => x !== commodity)
        : [...current, commodity];
      await this.saveFavorites(next);
      return next;
    } catch (e) {
      console.warn('Failed to toggle favorite', e);
      return [];
    }
  },

  async getAlerts(): Promise<PriceAlert[]> {
    try {
      const data = await AsyncStorage.getItem(KEYS.ALERTS);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.warn('Failed to read alerts cache', e);
      return [];
    }
  },

  async saveAlerts(alerts: PriceAlert[]): Promise<void> {
    try {
      await AsyncStorage.setItem(KEYS.ALERTS, JSON.stringify(alerts));
    } catch (e) {
      console.warn('Failed to save alerts cache', e);
      throw e;
    }
  },

  updateAlerts(updateFn: (currentAlerts: PriceAlert[]) => PriceAlert[]): Promise<PriceAlert[]> {
    return new Promise((resolve, reject) => {
      alertsQueue = alertsQueue.then(async () => {
        try {
          const current = await this.getAlerts();
          const next = updateFn(current);
          await this.saveAlerts(next);
          resolve(next);
        } catch (e) {
          console.warn('Failed to atomic update alerts', e);
          reject(e);
        }
      }).catch(() => {
        // Rejection-swallowing continuation so that subsequent alerts operations can execute
      });
    });
  },

  async getGeocodeCache(): Promise<GeocodeCache> {
    try {
      const data = await AsyncStorage.getItem(KEYS.GEOCODE);
      return data ? JSON.parse(data) : {};
    } catch (e) {
      console.warn('Failed to read geocode cache', e);
      return {};
    }
  },

  async saveGeocodeCache(cache: GeocodeCache): Promise<void> {
    try {
      await AsyncStorage.setItem(KEYS.GEOCODE, JSON.stringify(cache));
    } catch (e) {
      console.warn('Failed to save geocode cache', e);
    }
  },

  async getLastUpdated(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(KEYS.LAST_UPDATED);
    } catch (e) {
      return null;
    }
  },

  async setLastUpdated(timestamp: string): Promise<void> {
    try {
      await AsyncStorage.setItem(KEYS.LAST_UPDATED, timestamp);
    } catch (e) {
      console.warn('Failed to save last updated timestamp', e);
    }
  },

  async clearAll(): Promise<void> {
    try {
      await AsyncStorage.multiRemove(Object.values(KEYS));
    } catch (e) {
      console.warn('Failed to clear market intelligence cache', e);
    }
  }
};

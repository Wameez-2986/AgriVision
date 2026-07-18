import * as Notifications from 'expo-notifications';
import { PriceRecord } from './marketModels';
import { cacheRepository } from './cacheRepository';
import { marketService } from './marketService';

const CACHE_FRESHNESS_MS = 4 * 60 * 60 * 1000; // 4 hours

let activeRefreshPromises: { [key: string]: Promise<PriceRecord[]> } = {};

export const priceRepository = {
  // Returns prices cache-first. Triggers non-blocking background update if cache is stale.
  async getPrices(forceRefresh = false): Promise<PriceRecord[]> {
    const cached = await cacheRepository.getPrices();
    const lastUpdatedStr = await cacheRepository.getLastUpdated();
    
    const now = Date.now();
    const lastUpdated = lastUpdatedStr ? Number(lastUpdatedStr) : 0;
    const isCacheStale = now - lastUpdated > CACHE_FRESHNESS_MS;

    if (cached.length > 0 && !isCacheStale && !forceRefresh) {
      console.log('[Debug] Cache: Active (Returning fresh cached mandi prices).');
      return cached.map(r => ({ ...r, isFromCache: true }));
    }

    if (cached.length > 0 && isCacheStale && !forceRefresh) {
      console.log('[Debug] Cache: Active (Stale cached mandi prices. Triggering background API refresh).');
      // Non-blocking update in background
      this.refreshPrices().catch((err) =>
        console.warn('Background price refresh failed:', err)
      );
      return cached.map(r => ({ ...r, isFromCache: true }));
    }

    // Otherwise, we have no cache or forceRefresh is true, so block and fetch
    console.log('No cache or forceRefresh. Fetching prices synchronously...');
    return this.refreshPrices();
  },

  // Perform network request to fetch new prices, save cache, check alerts
  async refreshPrices(config?: {
    baseUrl?: string;
    dailyResourceId?: string;
    varietyResourceId?: string;
    apiKey?: string;
  }): Promise<PriceRecord[]> {
    const configKey = config 
      ? `${config.baseUrl || ''}_${config.dailyResourceId || ''}_${config.varietyResourceId || ''}_${config.apiKey || ''}`
      : 'default';

    if (activeRefreshPromises[configKey] !== undefined) {
      const safeConfigLog = config 
        ? `${config.baseUrl || ''}_${config.dailyResourceId || ''}_${config.varietyResourceId || ''}_REDACTED`
        : 'default';
      console.log(`[Debug] Reusing in-flight price refresh promise for config: ${safeConfigLog}`);
      return activeRefreshPromises[configKey];
    }

    activeRefreshPromises[configKey] = (async () => {
      try {
        const freshPrices = await marketService.fetchMarketPrices(config);
        
        if (freshPrices && freshPrices.length > 0) {
          const isMock = freshPrices.some(p => p.isMock);

          if (!isMock) {
            await cacheRepository.savePrices(freshPrices);
            await cacheRepository.setLastUpdated(Date.now().toString());
            
            // Trigger price alert checking
            this.checkPriceAlerts(freshPrices).catch((err) =>
              console.warn('Alert verification failed:', err)
            );
          } else {
            console.log('[Debug] Mock data received in refreshPrices. Skipping persistent cache update and alert evaluation.');
          }

          return freshPrices.map(r => ({ ...r, isFromCache: false }));
        }
      } catch (e) {
        console.error('Sync prices refresh failed. Falling back to cache if available.', e);
      }
      
      // Fall back to cached if network fetch fails
      const cachedFallback = await cacheRepository.getPrices();
      return cachedFallback.map(r => ({ ...r, isFromCache: true }));
    })();

    try {
      return await activeRefreshPromises[configKey];
    } finally {
      delete activeRefreshPromises[configKey];
    }
  },

  // Evaluates active price alert triggers, fires notifications, disables triggered alerts
  async checkPriceAlerts(prices: PriceRecord[]): Promise<void> {
    try {
      const alerts = await cacheRepository.getAlerts();
      const activeAlerts = alerts.filter(a => a.isActive);
      if (activeAlerts.length === 0) return;

      let updatedAlerts = [...alerts];

      for (const alert of activeAlerts) {
        // Find a matching price record for the commodity and variety
        const matches = prices.filter(
          p =>
            p.commodity.toLowerCase() === alert.commodity.toLowerCase() &&
            p.variety.toLowerCase() === alert.variety.toLowerCase()
        );

        for (const match of matches) {
          let isConditionMet = false;
          if (alert.condition === 'greater_than') {
            isConditionMet = match.modalPrice >= alert.targetPrice;
          } else if (alert.condition === 'less_than') {
            isConditionMet = match.modalPrice <= alert.targetPrice;
          }

          if (isConditionMet) {
            // 1. Deactivate alert locally in state representation
            const updatedAlertsCopy = updatedAlerts.map(a =>
              a.id === alert.id ? { ...a, isActive: false } : a
            );

            // 2. Persist deactivated state before notification to prevent race conditions/spams
            let saveSucceeded = false;
            try {
              await cacheRepository.updateAlerts((current) =>
                current.map(a => a.id === alert.id ? { ...a, isActive: false } : a)
              );
              updatedAlerts = updatedAlerts.map(a =>
                a.id === alert.id ? { ...a, isActive: false } : a
              );
              saveSucceeded = true;
            } catch (err) {
              console.warn(`Failed to persist deactivated alert ${alert.id} before notification:`, err);
            }

            if (saveSucceeded) {
              const conditionWord = alert.condition === 'greater_than' ? 'above' : 'below';
              const title = `🌾 Price Alert: ${match.commodity} - ${match.variety}`;
              const body = `${match.market} Mandi reports price at ₹${match.modalPrice}/quintal (target was ${conditionWord} ₹${alert.targetPrice})`;

              try {
                // 3. Schedule notification immediately
                await Notifications.scheduleNotificationAsync({
                  content: {
                    title,
                    body,
                    sound: 'default',
                    data: {
                      screen: 'PriceAlerts',
                      alertId: alert.id,
                    },
                  },
                  trigger: null,
                });
              } catch (notifErr) {
                console.warn(`Notification scheduling failed for alert ${alert.id}. Restoring active state.`, notifErr);
                // 4. Restore active state in repository if notification fails
                try {
                  await cacheRepository.updateAlerts((current) =>
                    current.map(a => a.id === alert.id ? { ...a, isActive: true } : a)
                  );
                  updatedAlerts = updatedAlerts.map(a =>
                    a.id === alert.id ? { ...a, isActive: true } : a
                  );
                } catch (restoreErr) {
                  console.error('Failed to restore active state in repository:', restoreErr);
                }
              }
            }

            break; // trigger once per alert definition
          }
        }
      }
    } catch (err) {
      console.warn('Failed to verify price alerts:', err);
    }
  }
};

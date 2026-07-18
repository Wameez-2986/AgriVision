import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { PriceRecord } from './marketModels';
import { marketConfigRepository } from './marketConfigRepository';

const CACHE_KEY_PREFIX = '@gemini_insight_';
const CACHE_EXPIRY_MS = 12 * 60 * 60 * 1000; // 12 hours cache

export const aiInsightService = {
  // Queries Gemini 1.5 Flash using direct fetch or falls back to template analytics
  async getMarketInsights(
    commodity: string,
    records: PriceRecord[],
    location?: { district?: string; state?: string },
    apiKeyOverride?: string
  ): Promise<string[]> {
    const cacheKey = `${CACHE_KEY_PREFIX}${commodity.toLowerCase().replace(/\s+/g, '_')}`;
    
    // Check cache
    try {
      const cachedData = await AsyncStorage.getItem(cacheKey);
      if (cachedData) {
        const { insights, timestamp } = JSON.parse(cachedData);
        if (Date.now() - timestamp < CACHE_EXPIRY_MS) {
          console.log(`[Debug] Cache: Returning cached Gemini insights for ${commodity}`);
          return insights;
        }
      }
    } catch (e) {
      console.warn('Failed to read insights cache:', e);
    }

    // Filter records for this commodity
    const cropRecords = records.filter(r => r.commodity.toLowerCase() === commodity.toLowerCase());
    
    if (cropRecords.length === 0) {
      return [
        'No active market records found for this commodity.',
        'Consider checking back later when fresh mandi prices are updated.'
      ];
    }

    // Try loading API key from SecureStore configuration first
    let apiKey = apiKeyOverride;
    if (!apiKey) {
      try {
        const configData = await marketConfigRepository.getConfig();
        apiKey = configData.geminiKey || undefined;
      } catch (err) {
        console.warn('Failed to retrieve gemini key from marketConfigRepository:', err);
      }
    }
    if (!apiKey) {
      apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
    }

    if (!apiKey || apiKey.length < 15 || apiKey.includes('PLACEHOLDER')) {
      console.log('Gemini API key is not configured or placeholder. Using data-driven template analyzer.');
      const localInsights = this.generateLocalInsights(commodity, cropRecords);
      await this.cacheInsights(cacheKey, localInsights);
      return localInsights;
    }

    try {
      // Create a compact payload representing market state
      const summaryPayload = cropRecords.map(r => 
        `- Mandi: ${r.market} (${r.district}, ${r.state}), Modal Price: ₹${r.modalPrice}/quintal, Min: ₹${r.minPrice}, Max: ₹${r.maxPrice}`
      ).join('\n');

      const locationText = location?.district && location?.state
        ? `a farmer in ${location.district}, ${location.state}`
        : `a farmer`;

      const prompt = `You are a professional agricultural market expert. Based on the following real-time mandi prices for ${commodity} in India, provide 3 to 4 short, actionable bullet-point insights for ${locationText}. Do not use markdown headers, bold headers inside bullets, or any greeting. Provide direct, high-value advice on price trends, best markets to sell, and estimated margins. Keeping sentences brief and clean. Here is the data:
      ${summaryPayload}`;

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000); // 8-second timeout bound

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: prompt,
                  },
                ],
              },
            ],
          }),
        }
      );

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP error ${response.status}`);
      }

      const data = await response.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      
      if (text) {
        const bullets = text
          .split('\n')
          .map((line: string) => line.trim().replace(/^-\s*/, '').replace(/^\*\s*/, ''))
          .filter((line: string) => line.length > 5);

        if (bullets.length > 0) {
          await this.cacheInsights(cacheKey, bullets);
          return bullets;
        }
      }
    } catch (err) {
      console.warn('Gemini API request failed or timed out. Falling back to template analyzer:', err);
    }

    // Ultimate fallback if fetch fails
    const localInsights = this.generateLocalInsights(commodity, cropRecords);
    await this.cacheInsights(cacheKey, localInsights);
    return localInsights;
  },

  async cacheInsights(key: string, insights: string[]) {
    try {
      await AsyncStorage.setItem(
        key,
        JSON.stringify({
          insights,
          timestamp: Date.now(),
        })
      );
    } catch (e) {
      console.warn('Failed to save insights cache:', e);
    }
  },

  // Generates data-driven local insights by calculating statistics on the active price records
  generateLocalInsights(commodity: string, cropRecords: PriceRecord[]): string[] {
    const sorted = [...cropRecords].sort((a, b) => b.modalPrice - a.modalPrice);
    const highest = sorted[0];
    const lowest = sorted[sorted.length - 1];
    
    const avgPrice = Math.round(
      cropRecords.reduce((sum, r) => sum + r.modalPrice, 0) / cropRecords.length
    );

    const priceDiff = highest.modalPrice - lowest.modalPrice;

    const insights = [
      `Price Range: Modal prices range from ₹${lowest.modalPrice}/quintal at ${lowest.market} Mandi to ₹${highest.modalPrice}/quintal at ${highest.market} Mandi.`,
      `Optimal Market: Selling at ${highest.market} Mandi yields a premium of ₹${priceDiff} per quintal over the lowest market.`,
      `Average Standard: The district average price is ₹${avgPrice}/quintal. Consider holding your crop if offered lower than this standard.`,
      `Logistics Suggestion: If transport expenses to ${highest.market} are under ₹${Math.round(priceDiff * 0.75)}/quintal, it remains highly profitable.`
    ];

    return insights;
  }
};

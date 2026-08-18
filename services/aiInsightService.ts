import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { PriceRecord } from './marketModels';
import { marketConfigRepository } from './marketConfigRepository';
import { abuseProtection } from '../utils/abuseProtection';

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

    // Abuse Protection: Check rate limit for AI generation requests
    const rateCheck = await abuseProtection.checkRateLimit('AI_GENERATION', 'user_device');
    if (!rateCheck.allowed) {
      const minutes = Math.ceil(rateCheck.retryAfterSeconds / 60);
      return [
        `AI Market Insights rate limit reached (max 5 requests per 10 minutes).`,
        `Please wait ${minutes} minute(s) before requesting new AI market analysis.`
      ];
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
      console.log('Gemini API key is not configured or placeholder.');
      return [
        'Gemini API key is required to generate AI Market Insights.',
        'Please configure your Gemini API key in Market API Settings.'
      ];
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
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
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

      await abuseProtection.recordAttempt('AI_GENERATION', 'user_device');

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
      console.warn('Gemini API request failed or timed out:', err);
    }

    return [
      'Unable to reach Gemini AI API for live market analysis.',
      'Please verify your Gemini API key and network connection.'
    ];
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
  }
};

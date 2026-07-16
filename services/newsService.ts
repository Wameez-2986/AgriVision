import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Article {
  id: string;
  headline: string;
  source: string;
  date: string;
  description: string;
  imageUrl: string;
  url: string;
}

export interface NewsAPIArticle {
  source: {
    id: string | null;
    name: string;
  };
  author: string | null;
  title: string;
  description: string | null;
  url: string;
  urlToImage: string | null;
  publishedAt: string;
  content: string | null;
}

export interface NewsAPIResponse {
  status: string;
  totalResults: number;
  articles: NewsAPIArticle[];
  code?: string;
  message?: string;
}

const CACHE_KEY_PREFIX = '@agri_news_cache_';
const API_URL = 'https://newsapi.org/v2/everything';

// Format publishedAt date to a friendly string, e.g., "Jul 14, 2026 at 2:00 PM"
export const formatPublishedDate = (isoString: string, locale: string = 'en'): string => {
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return '';
    
    const localeMap: { [key: string]: string } = {
      en: 'en-US',
      hi: 'hi-IN',
      te: 'te-IN',
      ta: 'ta-IN',
    };
    const activeLocale = localeMap[locale] || 'en-US';

    const options: Intl.DateTimeFormatOptions = {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    };
    return date.toLocaleDateString(activeLocale, options).replace(',', '');
  } catch (e) {
    return isoString;
  }
};

// Map UI category tabs to specific NewsAPI query search keywords
export const getCategoryKeywords = (category: string): string => {
  switch (category) {
    case 'Farming':
      return '(farming OR farmers OR cultivation OR harvest)';
    case 'Crops':
      return '(crops OR crop OR grains OR vegetables OR wheat OR paddy OR rice)';
    case 'Government Schemes':
      return '("PM Kisan" OR "PM-Kisan" OR "government scheme" OR "subsidy" OR "subsidies" OR "crop insurance")';
    case 'Technology':
      return '("agri technology" OR "agritech" OR "agrotechnology" OR "smart farming" OR "precision agriculture" OR "drone farming")';
    case 'Organic Farming':
      return '("organic farming" OR "organic crop" OR "compost" OR "biofertilizer" OR "natural farming")';
    case 'Weather':
      return '(weather OR monsoon OR rain OR drought OR rainfall OR forecast)';
    case 'Market':
      return '(mandi OR "agri market" OR "crop price" OR "market price" OR "MSP" OR "APMC")';
    case 'All':
    default:
      return '(agriculture OR farming OR farmers OR crops OR fertilizer OR irrigation OR "PM Kisan" OR mandi OR "organic farming" OR "agri technology")';
  }
};

export const newsService = {
  /**
   * Fetch news from NewsAPI.
   * Combined search query and category terms to ensure search results are agriculture-related.
   */
  fetchNews: async (category: string, searchQuery: string, page: number = 1, pageSize: number = 15): Promise<{ articles: Article[]; hasMore: boolean }> => {
    const apiKey = process.env.EXPO_PUBLIC_NEWS_API_KEY || process.env.NEWS_API_KEY;
    if (!apiKey) {
      throw new Error('NewsAPI key is not configured in the environment.');
    }

    const categoryQuery = getCategoryKeywords(category);
    let finalQuery = categoryQuery;

    if (searchQuery.trim().length > 0) {
      finalQuery = `(${categoryQuery}) AND (${searchQuery.trim()})`;
    }

    const url = `${API_URL}?q=${encodeURIComponent(finalQuery)}&language=en&sortBy=publishedAt&pageSize=${pageSize}&page=${page}&apiKey=${apiKey}`;

    console.log(`Fetching News: ${url}`);
    const response = await fetch(url);
    const data: NewsAPIResponse = await response.json();

    if (!response.ok || data.status !== 'ok') {
      throw new Error(data.message || 'Failed to fetch news from NewsAPI');
    }

    // Format the articles into our application structure
    const formattedArticles: Article[] = (data.articles || [])
      .filter((art) => art.title && art.url) // Filter out incomplete articles
      .map((art) => ({
        id: art.url + '_' + art.publishedAt, // Unique ID using URL and published date
        headline: art.title,
        source: art.source?.name || 'AgriNews',
        date: art.publishedAt,
        description: art.description || 'No description available.',
        imageUrl: art.urlToImage || 'https://images.unsplash.com/photo-1586771107445-d3ca888129ff?w=400',
        url: art.url,
      }));

    // Offline view caching: Only cache the first page to keep the offline cache fresh
    if (page === 1) {
      await newsService.saveToCache(category, searchQuery, formattedArticles);
    }

    // Checking if there are more results. NewsAPI free key limits results to 100 max
    const maxResults = Math.min(data.totalResults, 100);
    const hasMore = page * pageSize < maxResults && formattedArticles.length > 0;

    return {
      articles: formattedArticles,
      hasMore,
    };
  },

  /**
   * Save the first page of news articles to AsyncStorage.
   */
  saveToCache: async (category: string, searchQuery: string, articles: Article[]): Promise<void> => {
    try {
      const cacheKey = `${CACHE_KEY_PREFIX}${category.toLowerCase().replace(/\s+/g, '_')}_${searchQuery.toLowerCase().trim()}`;
      await AsyncStorage.setItem(cacheKey, JSON.stringify(articles));
    } catch (e) {
      console.warn('Failed to save news to offline cache:', e);
    }
  },

  /**
   * Retrieve cached news articles from AsyncStorage.
   */
  getCachedNews: async (category: string, searchQuery: string): Promise<Article[]> => {
    try {
      const cacheKey = `${CACHE_KEY_PREFIX}${category.toLowerCase().replace(/\s+/g, '_')}_${searchQuery.toLowerCase().trim()}`;
      const cached = await AsyncStorage.getItem(cacheKey);
      if (cached) {
        return JSON.parse(cached) as Article[];
      }
    } catch (e) {
      console.warn('Failed to retrieve news from offline cache:', e);
    }
    return [];
  },

  /**
   * Clear all cached news.
   */
  clearCache: async (): Promise<void> => {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const newsCacheKeys = keys.filter(key => key.startsWith(CACHE_KEY_PREFIX));
      if (newsCacheKeys.length > 0) {
        await AsyncStorage.multiRemove(newsCacheKeys);
      }
    } catch (e) {
      console.warn('Failed to clear news cache:', e);
    }
  }
};

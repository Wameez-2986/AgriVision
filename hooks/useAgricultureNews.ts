import { useState, useEffect, useCallback, useRef } from 'react';
import { newsService, Article } from '../services/newsService';

export const useAgricultureNews = () => {
  const [news, setNews] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [category, setCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [isCached, setIsCached] = useState(false);

  // A ref to track the latest request to prevent race conditions from back-to-back state updates
  const currentRequestRef = useRef<{ category: string; searchQuery: string; page: number } | null>(null);

  const fetchNewsData = useCallback(
    async (
      targetCategory: string,
      targetSearchQuery: string,
      targetPage: number,
      isRefresh: boolean = false
    ) => {
      const isFirstPage = targetPage === 1;
      
      const requestSignature = { category: targetCategory, searchQuery: targetSearchQuery, page: targetPage };
      currentRequestRef.current = requestSignature;

      if (isFirstPage) {
        if (!isRefresh) {
          setLoading(true);
        }
        setError(null);
      } else {
        setLoadingMore(true);
      }

      try {
        const response = await newsService.fetchNews(targetCategory, targetSearchQuery, targetPage);
        
        if (currentRequestRef.current !== requestSignature) {
          return; // Stale request, ignore response
        }

        setNews((prevNews) => {
          if (isFirstPage) {
            return response.articles;
          } else {
            // Merge and deduplicate by ID
            const combined = [...prevNews, ...response.articles];
            const unique = combined.filter((art, idx, self) => self.findIndex(t => t.id === art.id) === idx);
            return unique;
          }
        });
        setHasMore(response.hasMore);
        setError(null);
        setIsCached(false);
      } catch (err: any) {
        if (currentRequestRef.current !== requestSignature) {
          return; // Stale request, ignore error
        }

        console.warn('API error in useAgricultureNews, loading cached news:', err);
        
        if (isFirstPage) {
          const cached = await newsService.getCachedNews(targetCategory, targetSearchQuery);
          if (cached && cached.length > 0) {
            setNews(cached);
            setHasMore(false);
            setError(null); // Clear error since we can show cache
            setIsCached(true);
          } else {
            setError(err.message || 'Failed to fetch news. Please check your connection.');
            setIsCached(false);
          }
        } else {
          setHasMore(false);
        }
      } finally {
        if (currentRequestRef.current === requestSignature) {
          setLoading(false);
          setLoadingMore(false);
          setRefreshing(false);
        }
      }
    },
    []
  );

  // Triggered when category or search changes (resets to page 1)
  useEffect(() => {
    let active = true;

    // Load cached data instantly for a high-performance experience while live data is fetched
    const preLoadCache = async () => {
      const cached = await newsService.getCachedNews(category, searchQuery);
      if (active) {
        if (cached && cached.length > 0) {
          setNews(cached);
          setIsCached(true);
        } else {
          setNews([]);
          setIsCached(false);
        }
      }
    };

    preLoadCache();
    setPage(1);
    fetchNewsData(category, searchQuery, 1);

    return () => {
      active = false;
    };
  }, [category, searchQuery, fetchNewsData]);

  // Pull-to-refresh
  const refresh = useCallback(async () => {
    setRefreshing(true);
    setPage(1);
    await fetchNewsData(category, searchQuery, 1, true);
  }, [category, searchQuery, fetchNewsData]);

  // Load more pages (infinite scroll)
  const loadMore = useCallback(async () => {
    if (loading || loadingMore || !hasMore) return;
    const nextPage = page + 1;
    setPage(nextPage);
    await fetchNewsData(category, searchQuery, nextPage);
  }, [page, loading, loadingMore, hasMore, category, searchQuery, fetchNewsData]);

  const retry = useCallback(() => {
    setPage(1);
    fetchNewsData(category, searchQuery, 1);
  }, [category, searchQuery, fetchNewsData]);

  return {
    news,
    loading,
    loadingMore,
    refreshing,
    error,
    hasMore,
    category,
    searchQuery,
    setCategory,
    setSearchQuery,
    refresh,
    loadMore,
    retry,
    isCached,
  };
};

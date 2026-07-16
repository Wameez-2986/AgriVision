import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  ActivityIndicator, 
  RefreshControl, 
  TouchableOpacity, 
  TextInput,
  ScrollView,
  Keyboard
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Search, X, WifiOff } from 'lucide-react-native';
import { Colors } from '../../constants/theme';
import { useAgricultureNews } from '../../hooks/useAgricultureNews';
import { NewsCard } from '../../components/NewsCard';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import { useTranslation } from 'react-i18next';

const CATEGORIES = [
  'All', 
  'Farming', 
  'Crops', 
  'Government Schemes', 
  'Technology', 
  'Organic Farming', 
  'Weather', 
  'Market'
];

export const NewsScreen = ({ navigation }: any) => {
  const { t } = useTranslation();
  const {
    news,
    loading,
    loadingMore,
    refreshing,
    error,
    hasMore,
    category,
    setCategory,
    setSearchQuery,
    refresh,
    loadMore,
    retry,
    isCached,
  } = useAgricultureNews();

  const [searchInput, setSearchInput] = useState('');
  const flatListRef = useRef<FlatList>(null);

  // Debounce the search query input change
  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      setSearchQuery(searchInput);
    }, 600);

    return () => clearTimeout(delayDebounceFn);
  }, [searchInput, setSearchQuery]);

  // Scroll list to top when category or search changes
  useEffect(() => {
    flatListRef.current?.scrollToOffset({ offset: 0, animated: true });
  }, [category, searchInput]);

  const handleClearSearch = () => {
    setSearchInput('');
    Keyboard.dismiss();
  };

  const renderHeader = () => (
    <View style={styles.topNav}>
      <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} activeOpacity={0.7} accessibilityLabel={t('accessibility.back_button')}>
        <ArrowLeft size={24} color={Colors.text.primary} />
      </TouchableOpacity>
      <Text style={styles.navTitle}>{t('news.agriNews')}</Text>
      <View style={{ width: 40 }} />
    </View>
  );

  const renderSearchBar = () => (
    <View style={styles.searchContainer}>
      <View style={styles.searchBar}>
        <Search size={20} color={Colors.text.secondary} style={styles.searchIcon} />
        <TextInput
          value={searchInput}
          onChangeText={setSearchInput}
          placeholder={t('news.searchPlaceholder')}
          placeholderTextColor={Colors.text.secondary}
          style={styles.searchInput}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          accessibilityLabel={t('accessibility.search_input')}
        />
        {searchInput.length > 0 && (
          <TouchableOpacity onPress={handleClearSearch} style={styles.clearBtn} activeOpacity={0.7} accessibilityLabel={t('accessibility.clear_search')}>
            <X size={18} color={Colors.text.secondary} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  const renderCategoryFilters = () => (
    <View style={styles.categoryContainer}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryScroll}
      >
        {CATEGORIES.map((cat) => {
          const isActive = category === cat;
          const translatedCat = t(`buyer.categories.${cat}`, { defaultValue: cat });
          return (
            <TouchableOpacity
              key={cat}
              onPress={() => setCategory(cat)}
              style={[
                styles.categoryChip,
                isActive && styles.activeCategoryChip
              ]}
              activeOpacity={0.8}
            >
              <Text 
                style={[
                  styles.categoryText,
                  isActive && styles.activeCategoryText
                ]}
              >
                {translatedCat}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );

  const renderOfflineBanner = () => {
    if (isCached && news.length > 0) {
      return (
        <View style={styles.offlineBanner}>
          <WifiOff size={16} color="#E53935" />
          <Text style={styles.offlineText}>{t('news.cacheWarning')}</Text>
        </View>
      );
    }
    return null;
  };

  const renderSkeletonList = () => (
    <View style={styles.skeletonList}>
      {[1, 2, 3].map((item) => (
        <View key={item} style={styles.skeletonCard}>
          <LoadingSkeleton height={180} borderRadius={16} style={{ marginBottom: 12 }} />
          <View style={styles.skeletonRow}>
            <LoadingSkeleton width="25%" height={16} borderRadius={4} />
            <LoadingSkeleton width="30%" height={16} borderRadius={4} />
          </View>
          <LoadingSkeleton width="90%" height={20} borderRadius={4} style={{ marginBottom: 10 }} />
          <LoadingSkeleton width="100%" height={40} borderRadius={4} style={{ marginBottom: 16 }} />
          <View style={styles.skeletonRow}>
            <LoadingSkeleton width="30%" height={14} borderRadius={4} />
            <LoadingSkeleton width="25%" height={28} borderRadius={8} />
          </View>
        </View>
      ))}
    </View>
  );

  const renderFooter = () => {
    if (!loadingMore) return <View style={{ height: 100 }} />;
    return (
      <View style={styles.listFooter}>
        <ActivityIndicator size="small" color={Colors.primary} />
      </View>
    );
  };

  // Main UI routing
  const renderContent = () => {
    if (error && news.length === 0) {
      return (
        <ErrorState 
          title={t('common.error')} 
          message={error} 
          onRetry={retry} 
          style={{ flex: 1, marginTop: 40 }}
        />
      );
    }

    if (loading && news.length === 0) {
      return renderSkeletonList();
    }

    return (
      <FlatList
        ref={flatListRef}
        data={news}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <NewsCard news={item} />}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={refresh} 
            colors={[Colors.primary]} 
            tintColor={Colors.primary}
          />
        }
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        ListHeaderComponent={renderOfflineBanner()}
        ListFooterComponent={renderFooter()}
        ListEmptyComponent={
          <EmptyState
            title={t('news.noNewsTitle')}
            message={t('news.noNewsDesc')}
            onRetry={retry}
            retryText={t('common.retry')}
            style={{ marginTop: 60 }}
          />
        }
      />
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {renderHeader()}
      {renderSearchBar()}
      {renderCategoryFilters()}
      <View style={styles.contentContainer}>
        {renderContent()}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: Colors.card,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.04)',
  },
  backBtn: {
    padding: 4,
  },
  navTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: Colors.card,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  searchIcon: {
    marginEnd: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: Colors.text.primary,
    paddingVertical: 8,
  },
  clearBtn: {
    padding: 6,
  },
  categoryContainer: {
    backgroundColor: Colors.card,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  categoryScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  activeCategoryChip: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text.secondary,
  },
  activeCategoryText: {
    color: '#FFFFFF',
  },
  contentContainer: {
    flex: 1,
  },
  listContainer: {
    paddingTop: 16,
  },
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFEBEE',
    paddingVertical: 10,
    paddingHorizontal: 16,
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 10,
    gap: 8,
  },
  offlineText: {
    fontSize: 12,
    color: '#D32F2F',
    fontWeight: '600',
    flex: 1,
  },
  skeletonList: {
    padding: 16,
  },
  skeletonCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.03)',
  },
  skeletonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  listFooter: {
    paddingVertical: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

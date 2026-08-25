import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  FlatList,
  TouchableOpacity,
  Modal,
  ScrollView,
  RefreshControl,
  StatusBar,
  Platform
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Search,
  SlidersHorizontal,
  Bell,
  MapPin,
  TrendingUp,
  TrendingDown,
  ChevronRight,
  Info,
  Layers,
  Store,
  RefreshCw,
  X
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { priceRepository } from '../../services/priceRepository';
import { cacheRepository } from '../../services/cacheRepository';
import { analyticsService } from '../../services/analyticsService';
import { PriceRecord, CommodityStats } from '../../services/marketModels';
import { Sparkline } from '../../components/Sparkline';
import { Colors } from '../../constants/theme';

const FilterChip = React.memo(({
  opt,
  selected,
  onSelect,
  allLabel,
}: {
  opt: string;
  selected: boolean;
  onSelect: (val: string) => void;
  allLabel: string;
}) => {
  return (
    <TouchableOpacity
      style={[
        styles.filterChip,
        selected && styles.selectedFilterChip,
      ]}
      onPress={() => onSelect(opt)}
    >
      <Text
        style={[
          styles.filterChipText,
          selected && styles.selectedFilterChipText,
        ]}
      >
        {opt === 'All' ? allLabel : opt}
      </Text>
    </TouchableOpacity>
  );
});

const FilterSection = React.memo(({
  title,
  options,
  selected,
  onSelect,
  allLabel,
}: {
  title: string;
  options: string[];
  selected: string;
  onSelect: (val: string) => void;
  allLabel: string;
}) => {
  const renderItem = React.useCallback(
    ({ item }: { item: string }) => (
      <FilterChip
        opt={item}
        selected={selected === item}
        onSelect={onSelect}
        allLabel={allLabel}
      />
    ),
    [selected, onSelect, allLabel]
  );

  const keyExtractor = React.useCallback((item: string) => item, []);

  return (
    <View style={styles.filterSection}>
      <Text style={styles.filterSectionTitle}>{title}</Text>
      <FlatList
        horizontal
        data={options}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipScroll}
        initialNumToRender={8}
        maxToRenderPerBatch={10}
        windowSize={3}
        removeClippedSubviews={Platform.OS !== 'web'}
      />
    </View>
  );
});

export const MarketIntelligenceDashboard = ({ navigation }: any) => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [rawPrices, setRawPrices] = useState<PriceRecord[]>([]);
  
  // Search & Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearchSuggestions, setShowSearchSuggestions] = useState(false);
  const [selectedStateFilter, setSelectedStateFilter] = useState<string>('All');
  const [selectedDistrictFilter, setSelectedDistrictFilter] = useState<string>('All');
  const [selectedMarketFilter, setSelectedMarketFilter] = useState<string>('All');
  const [selectedCommodityFilter, setSelectedCommodityFilter] = useState<string>('All');
  const [selectedVarietyFilter, setSelectedVarietyFilter] = useState<string>('All');
  const [sortOption, setSortOption] = useState<string>('gainer'); // 'gainer', 'loser', 'name_asc', 'name_desc', 'price_desc', 'price_asc'
  
  // Reset cascades on parent updates
  const handleStateChange = (state: string) => {
    setSelectedStateFilter(state);
    setSelectedDistrictFilter('All');
    setSelectedMarketFilter('All');
    setSelectedCommodityFilter('All');
    setSelectedVarietyFilter('All');
  };

  const handleDistrictChange = (district: string) => {
    setSelectedDistrictFilter(district);
    setSelectedMarketFilter('All');
    setSelectedCommodityFilter('All');
    setSelectedVarietyFilter('All');
  };

  const handleMarketChange = (market: string) => {
    setSelectedMarketFilter(market);
    setSelectedCommodityFilter('All');
    setSelectedVarietyFilter('All');
  };

  const handleCommodityChange = (commodity: string) => {
    setSelectedCommodityFilter(commodity);
    setSelectedVarietyFilter('All');
  };

  // Modals state
  const [showFilterModal, setShowFilterModal] = useState(false);

  const [lastUpdatedTime, setLastUpdatedTime] = useState<string>('');

  // Load prices
  const loadData = async (force = false) => {
    if (force) setRefreshing(true);
    else setLoading(true);
    
    try {
      const data = await priceRepository.getPrices(force);
      setRawPrices(data);

      const ts = await cacheRepository.getLastUpdated();
      if (ts) {
        const timeStr = new Date(Number(ts)).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        setLastUpdatedTime(timeStr);
      } else {
        setLastUpdatedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
      }

      // If the data came from cache (background refresh is running), poll once after
      // a short delay to pick up fresh prices when the background refresh completes.
      const isStale = data.some((p) => p.isFromCache);
      if (isStale && !force) {
        setTimeout(async () => {
          try {
            const freshTs = await cacheRepository.getLastUpdated();
            if (freshTs && ts && freshTs !== ts) {
              // Cache was updated in the background — reload from it
              const freshData = await cacheRepository.getPrices();
              if (freshData.length > 0) {
                setRawPrices(freshData.map(r => ({ ...r, isFromCache: true })));
                const timeStr = new Date(Number(freshTs)).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                setLastUpdatedTime(timeStr);
              }
            }
          } catch { /* silent */ }
        }, 15000); // poll after 15s — enough time for the fast API fetch
      }
    } catch (err) {
      console.warn('Failed to load prices in dashboard:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Determine data source badge type
  const dataSource = useMemo<'live' | 'cached'>(() => {
    if (rawPrices.some((p) => p.isFromCache)) return 'cached';
    return 'live';
  }, [rawPrices]);

  // Precompute filter options efficiently from raw data
  const uniqueStates = useMemo(() => {
    const s = new Set<string>();
    rawPrices.forEach(p => { if (p.state) s.add(p.state); });
    return ['All', ...Array.from(s).sort()];
  }, [rawPrices]);

  const uniqueDistricts = useMemo(() => {
    const s = new Set<string>();
    rawPrices.forEach(p => {
      if (p.district) {
        if (selectedStateFilter === 'All' || p.state.toLowerCase() === selectedStateFilter.toLowerCase()) {
          s.add(p.district);
        }
      }
    });
    return ['All', ...Array.from(s).sort()];
  }, [rawPrices, selectedStateFilter]);

  const uniqueMarkets = useMemo(() => {
    const s = new Set<string>();
    rawPrices.forEach(p => {
      if (p.market) {
        const matchState = selectedStateFilter === 'All' || p.state.toLowerCase() === selectedStateFilter.toLowerCase();
        const matchDistrict = selectedDistrictFilter === 'All' || p.district.toLowerCase() === selectedDistrictFilter.toLowerCase();
        if (matchState && matchDistrict) {
          s.add(p.market);
        }
      }
    });
    return ['All', ...Array.from(s).sort()];
  }, [rawPrices, selectedStateFilter, selectedDistrictFilter]);

  const uniqueCommodities = useMemo(() => {
    const s = new Set<string>();
    rawPrices.forEach(p => {
      if (p.commodity) {
        const matchState = selectedStateFilter === 'All' || p.state.toLowerCase() === selectedStateFilter.toLowerCase();
        const matchDistrict = selectedDistrictFilter === 'All' || p.district.toLowerCase() === selectedDistrictFilter.toLowerCase();
        const matchMarket = selectedMarketFilter === 'All' || p.market.toLowerCase() === selectedMarketFilter.toLowerCase();
        if (matchState && matchDistrict && matchMarket) {
          s.add(p.commodity);
        }
      }
    });
    return ['All', ...Array.from(s).sort()];
  }, [rawPrices, selectedStateFilter, selectedDistrictFilter, selectedMarketFilter]);

  const uniqueVarieties = useMemo(() => {
    const s = new Set<string>();
    rawPrices.forEach(p => {
      if (p.variety) {
        const matchState = selectedStateFilter === 'All' || p.state.toLowerCase() === selectedStateFilter.toLowerCase();
        const matchDistrict = selectedDistrictFilter === 'All' || p.district.toLowerCase() === selectedDistrictFilter.toLowerCase();
        const matchMarket = selectedMarketFilter === 'All' || p.market.toLowerCase() === selectedMarketFilter.toLowerCase();
        const matchCommodity = selectedCommodityFilter === 'All' || p.commodity.toLowerCase() === selectedCommodityFilter.toLowerCase();
        if (matchState && matchDistrict && matchMarket && matchCommodity) {
          s.add(p.variety);
        }
      }
    });
    return ['All', ...Array.from(s).sort()];
  }, [rawPrices, selectedStateFilter, selectedDistrictFilter, selectedMarketFilter, selectedCommodityFilter]);

  // Apply dynamic multi-faceted filters and search query
  const filteredPrices = useMemo(() => {
    let result = [...rawPrices];

    if (selectedStateFilter !== 'All') {
      result = result.filter(p => p.state.toLowerCase() === selectedStateFilter.toLowerCase());
    }
    if (selectedDistrictFilter !== 'All') {
      result = result.filter(p => p.district.toLowerCase() === selectedDistrictFilter.toLowerCase());
    }
    if (selectedMarketFilter !== 'All') {
      result = result.filter(p => p.market.toLowerCase() === selectedMarketFilter.toLowerCase());
    }
    if (selectedCommodityFilter !== 'All') {
      result = result.filter(p => p.commodity.toLowerCase() === selectedCommodityFilter.toLowerCase());
    }
    if (selectedVarietyFilter !== 'All') {
      result = result.filter(p => p.variety.toLowerCase() === selectedVarietyFilter.toLowerCase());
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      result = result.filter(
        p =>
          p.commodity.toLowerCase().includes(query) ||
          p.variety.toLowerCase().includes(query) ||
          p.market.toLowerCase().includes(query) ||
          p.district.toLowerCase().includes(query) ||
          p.state.toLowerCase().includes(query)
      );
    }

    return result;
  }, [
    rawPrices,
    selectedStateFilter,
    selectedDistrictFilter,
    selectedMarketFilter,
    selectedCommodityFilter,
    selectedVarietyFilter,
    searchQuery
  ]);

  // Compute commodity aggregations on filtered subset
  const commodityStats = useMemo(() => {
    return analyticsService.getCommodityStats(filteredPrices);
  }, [filteredPrices]);

  // Search Autocomplete Suggestion matching
  const searchSuggestions = useMemo(() => {
    if (!searchQuery) return [];
    return commodityStats
      .map(c => c.commodity)
      .filter(name => name.toLowerCase().includes(searchQuery.toLowerCase()))
      .slice(0, 5);
  }, [searchQuery, commodityStats]);

  // Sort commodityStats
  const filteredAndSortedStats = useMemo(() => {
    let result = [...commodityStats];

    // Sort order
    switch (sortOption) {
      case 'gainer':
        result.sort((a, b) => (b.priceChangePercent ?? -999) - (a.priceChangePercent ?? -999));
        break;
      case 'loser':
        result.sort((a, b) => (a.priceChangePercent ?? 999) - (b.priceChangePercent ?? 999));
        break;
      case 'name_asc':
        result.sort((a, b) => a.commodity.localeCompare(b.commodity));
        break;
      case 'name_desc':
        result.sort((a, b) => b.commodity.localeCompare(a.commodity));
        break;
      case 'price_desc':
        result.sort((a, b) => b.avgModalPrice - a.avgModalPrice);
        break;
      case 'price_asc':
        result.sort((a, b) => a.avgModalPrice - b.avgModalPrice);
        break;
    }

    return result;
  }, [commodityStats, sortOption]);

  // Header metrics summary
  const summaryMetrics = useMemo(() => {
    const totalMandis = new Set(rawPrices.map(p => `${p.state}_${p.district}_${p.market}`)).size;
    const totalCommodities = commodityStats.length;
    
    return {
      mandis: totalMandis,
      commodities: totalCommodities,
      lastUpdated: lastUpdatedTime || '--:--'
    };
  }, [rawPrices, commodityStats, lastUpdatedTime]);

  const renderSkeleton = () => (
    <View style={styles.skeletonList}>
      {Array.from({ length: 4 }).map((_, idx) => (
        <View key={`sk-${idx}`} style={styles.skeletonCard}>
          <View style={styles.skeletonRow}>
            <View style={styles.skeletonTextLarge} />
            <View style={styles.skeletonTextSmall} />
          </View>
          <View style={[styles.skeletonRow, { marginTop: 12 }]}>
            <View style={styles.skeletonSparkline} />
            <View style={styles.skeletonTextMedium} />
          </View>
        </View>
      ))}
    </View>
  );

  const renderCommodityItem = ({ item }: { item: CommodityStats }) => {
    const isGain = item.priceChangePercent !== null && item.priceChangePercent > 0;
    const isLoss = item.priceChangePercent !== null && item.priceChangePercent < 0;
    const trendColor = isGain ? '#2E7D32' : isLoss ? '#D32F2F' : '#757575';
    
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() =>
          navigation.navigate('CommodityDetail', {
            commodity: item.commodity,
            prices: rawPrices,
          })
        }
      >
        <View style={styles.cardTop}>
          <View>
            <Text style={styles.commodityName}>{item.commodity}</Text>
            <Text style={styles.varietyCount}>
              {t('marketIntel.varietiesAndMandisCount', { varieties: item.varietyCount, mandis: item.mandiCount })}
            </Text>
          </View>
          <View style={styles.priceContainer}>
            <Text style={styles.priceVal}>₹{item.avgModalPrice}</Text>
            <Text style={styles.priceUnit}>{t('marketIntel.perQuintal')}</Text>
          </View>
        </View>

        <View style={styles.cardBottom}>
          <View style={styles.sparklineContainer}>
            {item.sparklineData ? (
              <Sparkline data={item.sparklineData} strokeColor={trendColor} />
            ) : (
              <Text style={styles.noHistoryText}>{t('marketIntel.noHistoricalData', { defaultValue: 'No historical data' })}</Text>
            )}
          </View>
          
          {item.priceChangePercent !== null && item.priceChangePercent !== undefined ? (
            <View style={[styles.trendBadge, { backgroundColor: trendColor + '10' }]}>
              {isGain ? (
                <TrendingUp size={14} color={trendColor} style={styles.trendIcon} />
              ) : isLoss ? (
                <TrendingDown size={14} color={trendColor} style={styles.trendIcon} />
              ) : null}
              <Text style={[styles.trendText, { color: trendColor }]}>
                {`${isGain ? '+' : ''}${item.priceChangePercent}%`}
              </Text>
            </View>
          ) : (
            <View style={[styles.trendBadge, { backgroundColor: '#75757510' }]}>
              <Text style={[styles.trendText, { color: '#757575' }]}>
                {t('marketIntel.noHistoricalData', { defaultValue: 'No historical data' })}
              </Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" translucent={false} />
      
      {/* Header bar */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn}>
            <ArrowLeft size={22} color={Colors.text.primary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{t('marketIntel.title')}</Text>
        </View>
        
        <View style={styles.headerRight}>
          <TouchableOpacity onPress={() => navigation.navigate('PriceAlerts')} style={styles.iconBtn}>
            <Bell size={20} color={Colors.text.primary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate('MandiMapView')} style={styles.iconBtn}>
            <MapPin size={20} color={Colors.text.primary} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => loadData(true)} colors={[Colors.primary]} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Source Status Badge */}
        {rawPrices.length > 0 && (
          <View style={[
            styles.sourceBadge,
            dataSource === 'live' && styles.liveBadge,
            dataSource === 'cached' && styles.cachedBadge,
          ]}>
            <Info size={14} color={
              dataSource === 'live' ? '#2E7D32' : '#0288D1'
            } style={{ marginRight: 6 }} />
            <Text style={[
              styles.sourceBadgeText,
              dataSource === 'live' && styles.liveBadgeText,
              dataSource === 'cached' && styles.cachedBadgeText,
            ]}>
              {dataSource === 'live' 
                ? t('marketIntel.liveGovData', 'Live Government Data') 
                : t('marketIntel.cachedData', 'Cached Data')}
            </Text>
          </View>
        )}

        {/* Today Summary Card */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>{t('marketIntel.todaySummary')}</Text>
          <View style={styles.summaryGrid}>
            <View style={styles.summaryItem}>
              <Store size={20} color="#FFFFFF" style={styles.summaryIcon} />
              <View>
                <Text style={styles.summaryLabel}>{t('marketIntel.marketsCovered')}</Text>
                <Text style={styles.summaryValue}>{summaryMetrics.mandis}</Text>
              </View>
            </View>

            <View style={styles.summaryItem}>
              <Layers size={20} color="#FFFFFF" style={styles.summaryIcon} />
              <View>
                <Text style={styles.summaryLabel}>{t('marketIntel.totalCommodities')}</Text>
                <Text style={styles.summaryValue}>{summaryMetrics.commodities}</Text>
              </View>
            </View>
          </View>
          
          <View style={styles.summaryFooter}>
            <RefreshCw size={11} color="#E0E0E0" />
            <Text style={styles.summaryFooterText}>
              {t('marketIntel.lastUpdated')}: {summaryMetrics.lastUpdated}
            </Text>
          </View>
        </View>

        {/* Search & Filter Section */}
        <View style={styles.searchSection}>
          <View style={styles.searchBarContainer}>
            <View style={styles.searchBar}>
              <Search size={18} color={Colors.text.secondary} style={styles.searchIcon} />
              <TextInput
                placeholder={t('marketIntel.searchPlaceholder')}
                placeholderTextColor={Colors.text.secondary}
                style={styles.searchInput}
                value={searchQuery}
                onChangeText={(txt) => {
                  setSearchQuery(txt);
                  setShowSearchSuggestions(txt.length > 0);
                }}
                onFocus={() => setShowSearchSuggestions(searchQuery.length > 0)}
              />
              {searchQuery ? (
                <TouchableOpacity
                  onPress={() => {
                    setSearchQuery('');
                    setShowSearchSuggestions(false);
                  }}
                  style={styles.searchClearBtn}
                >
                  <X size={16} color={Colors.text.secondary} />
                </TouchableOpacity>
              ) : null}
            </View>

            <TouchableOpacity
              style={styles.filterBtn}
              onPress={() => setShowFilterModal(true)}
            >
              <SlidersHorizontal size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Autocomplete suggestions */}
          {showSearchSuggestions && searchSuggestions.length > 0 && (
            <View style={styles.suggestionsContainer}>
              {searchSuggestions.map((item, idx) => (
                <TouchableOpacity
                  key={`sug-${idx}`}
                  style={styles.suggestionRow}
                  onPress={() => {
                    setSearchQuery(item);
                    setShowSearchSuggestions(false);
                  }}
                >
                  <Search size={13} color={Colors.text.secondary} style={{ marginRight: 10 }} />
                  <Text style={styles.suggestionText}>{item}</Text>
                  <ChevronRight size={14} color={Colors.border} style={{ marginLeft: 'auto' }} />
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Commodity Prices Grid */}
        <View style={styles.listSection}>
          <Text style={styles.sectionTitle}>
            {t('marketIntel.commodityPrices', { count: filteredAndSortedStats.length })}
          </Text>

          {loading ? (
            renderSkeleton()
          ) : rawPrices.length === 0 ? (
            <View style={styles.noDataCard}>
              <Info size={38} color={Colors.primary} style={{ marginBottom: 12 }} />
              <Text style={styles.noDataTitle}>{t('marketIntel.noDataTitle', { defaultValue: 'No Live Market Data Available' })}</Text>
              <Text style={styles.noDataSubtitle}>
                {t('marketIntel.noDataSubtitle', { defaultValue: 'Live Mandi market prices are currently unavailable. Please check your internet connection or pull down to refresh.' })}
              </Text>
            </View>
          ) : filteredAndSortedStats.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Info size={36} color={Colors.text.secondary} />
              <Text style={styles.emptyText}>{t('marketIntel.noCommoditiesMatch')}</Text>
            </View>
          ) : (
            <FlatList
              data={filteredAndSortedStats}
              keyExtractor={(item) => item.commodity}
              renderItem={renderCommodityItem}
              scrollEnabled={false}
            />
          )}
        </View>
      </ScrollView>

      {/* Filter / Sort Modal */}
      <Modal
        visible={showFilterModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowFilterModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('marketIntel.filtersAndSorting')}</Text>
              <TouchableOpacity onPress={() => setShowFilterModal(false)} style={styles.modalCloseBtn}>
                <X size={20} color={Colors.text.primary} />
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={styles.modalScroll}>
              {/* Sort Section */}
              <Text style={styles.modalSubtitle}>{t('marketIntel.sortBy')}</Text>
              <View style={styles.sortGrid}>
                {[
                  { key: 'gainer', label: t('marketIntel.topGainers') },
                  { key: 'loser', label: t('marketIntel.topLosers') },
                  { key: 'name_asc', label: t('marketIntel.nameAsc') },
                  { key: 'name_desc', label: t('marketIntel.nameDesc') },
                  { key: 'price_desc', label: t('marketIntel.priceDesc') },
                  { key: 'price_asc', label: t('marketIntel.priceAsc') },
                ].map((opt) => (
                  <TouchableOpacity
                    key={opt.key}
                    style={[
                      styles.sortOption,
                      sortOption === opt.key && styles.selectedOption,
                    ]}
                    onPress={() => setSortOption(opt.key)}
                  >
                    <Text
                      style={[
                        styles.sortOptionText,
                        sortOption === opt.key && styles.selectedOptionText,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Dynamic Filter Sections */}
              <FilterSection
                title={t('marketIntel.filterByState')}
                options={uniqueStates}
                selected={selectedStateFilter}
                onSelect={handleStateChange}
                allLabel={t('common.all')}
              />
              <FilterSection
                title={t('marketIntel.filterByDistrict')}
                options={uniqueDistricts}
                selected={selectedDistrictFilter}
                onSelect={handleDistrictChange}
                allLabel={t('common.all')}
              />
              <FilterSection
                title={t('marketIntel.filterByMarket')}
                options={uniqueMarkets}
                selected={selectedMarketFilter}
                onSelect={handleMarketChange}
                allLabel={t('common.all')}
              />
              <FilterSection
                title={t('marketIntel.filterByCommodity')}
                options={uniqueCommodities}
                selected={selectedCommodityFilter}
                onSelect={handleCommodityChange}
                allLabel={t('common.all')}
              />
              <FilterSection
                title={t('marketIntel.filterByVariety')}
                options={uniqueVarieties}
                selected={selectedVarietyFilter}
                onSelect={setSelectedVarietyFilter}
                allLabel={t('common.all')}
              />
            </ScrollView>

            <TouchableOpacity
              style={styles.modalApplyBtn}
              onPress={() => setShowFilterModal(false)}
            >
              <Text style={styles.modalApplyBtnText}>{t('Apply')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F9FA',
  },
  header: {
    height: 56,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderColor: '#EEEEEE',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text.primary,
    marginLeft: 12,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBtn: {
    padding: 8,
    borderRadius: 8,
    marginLeft: 4,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  summaryCard: {
    backgroundColor: Colors.primary,
    borderRadius: 18,
    padding: 20,
    marginBottom: 16,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 4,
  },
  summaryTitle: {
    color: '#E2F1E5',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 14,
  },
  summaryGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '48%',
  },
  summaryIcon: {
    marginRight: 10,
    backgroundColor: 'rgba(255,255,255,0.15)',
    padding: 6,
    borderRadius: 8,
  },
  summaryLabel: {
    color: '#D2ECE3',
    fontSize: 10,
  },
  summaryValue: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 2,
  },
  summaryFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  summaryFooterText: {
    color: '#E0E0E0',
    fontSize: 11,
    marginLeft: 6,
  },
  searchSection: {
    marginBottom: 16,
    zIndex: 10,
  },
  searchBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchBar: {
    flex: 1,
    height: 48,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#EAEAEA',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: Colors.text.primary,
    paddingVertical: 8,
  },
  searchClearBtn: {
    padding: 4,
  },
  filterBtn: {
    width: 48,
    height: 48,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    marginLeft: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  suggestionsContainer: {
    position: 'absolute',
    top: 52,
    left: 0,
    right: 56,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#EAEAEA',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
    zIndex: 99,
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  suggestionText: {
    fontSize: 14,
    color: Colors.text.primary,
  },
  listSection: {
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text.primary,
    marginBottom: 12,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#EEEEEE',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  commodityName: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  varietyCount: {
    fontSize: 11,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  priceContainer: {
    alignItems: 'flex-end',
  },
  priceVal: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.primary,
  },
  priceUnit: {
    fontSize: 10,
    color: Colors.text.secondary,
  },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderColor: '#F8F8F8',
  },
  sparklineContainer: {
    width: 90,
  },
  noHistoryText: {
    fontSize: 10,
    color: Colors.text.secondary,
    fontStyle: 'italic',
  },
  trendBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  trendIcon: {
    marginRight: 4,
  },
  trendText: {
    fontSize: 12,
    fontWeight: '700',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  emptyText: {
    marginTop: 12,
    color: Colors.text.secondary,
    fontSize: 14,
    textAlign: 'center',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '75%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderColor: '#EEEEEE',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  modalCloseBtn: {
    padding: 4,
  },
  modalScroll: {
    paddingVertical: 14,
  },
  modalSubtitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text.primary,
    marginBottom: 10,
  },
  sortGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -4,
  },
  sortOption: {
    backgroundColor: '#F5F7F8',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    margin: 4,
    borderWidth: 1,
    borderColor: '#EAEAEA',
  },
  selectedOption: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  sortOptionText: {
    fontSize: 12,
    color: Colors.text.primary,
  },
  selectedOptionText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  modalApplyBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },
  modalApplyBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  // Skeleton styles
  skeletonList: {
    marginTop: 4,
  },
  skeletonCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  skeletonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  skeletonTextLarge: {
    width: '40%',
    height: 18,
    backgroundColor: '#EAEAEA',
    borderRadius: 4,
  },
  skeletonTextMedium: {
    width: '25%',
    height: 18,
    backgroundColor: '#EAEAEA',
    borderRadius: 4,
  },
  skeletonTextSmall: {
    width: '20%',
    height: 12,
    backgroundColor: '#F0F0F0',
    borderRadius: 4,
  },
  skeletonSparkline: {
    width: 80,
    height: 24,
    backgroundColor: '#F5F5F5',
    borderRadius: 4,
  },
  demoDataBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFEBEE',
    borderWidth: 1,
    borderColor: '#FFCDD2',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    marginBottom: 16,
  },
  demoDataBadgeText: {
    color: '#D32F2F',
    fontSize: 13,
    fontWeight: '700',
  },
  sourceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
  },
  liveBadge: {
    backgroundColor: '#E8F5E9',
    borderColor: '#C8E6C9',
  },
  liveBadgeText: {
    color: '#2E7D32',
  },
  cachedBadge: {
    backgroundColor: '#E1F5FE',
    borderColor: '#B3E5FC',
  },
  cachedBadgeText: {
    color: '#0288D1',
  },
  noDataCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    textAlign: 'center',
    marginVertical: 16,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  noDataTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text.primary,
    marginBottom: 8,
    textAlign: 'center',
  },
  noDataSubtitle: {
    fontSize: 14,
    color: Colors.text.secondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  sourceBadgeText: {
    fontSize: 13,
    fontWeight: '700',
  },
  filterSection: {
    marginTop: 18,
  },
  filterSectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text.primary,
    marginBottom: 8,
  },
  chipScroll: {
    paddingVertical: 4,
  },
  filterChip: {
    backgroundColor: '#F0F0F0',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  selectedFilterChip: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterChipText: {
    color: Colors.text.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  selectedFilterChipText: {
    color: '#FFFFFF',
  },
});

export default MarketIntelligenceDashboard;

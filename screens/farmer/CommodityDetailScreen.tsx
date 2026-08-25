import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Heart,
  Sparkles,
  TrendingUp,
  MapPin,
  Maximize2,
  Compass,
  ArrowRight,
  TrendingDown,
  Layers,
  ChevronRight
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { priceRepository } from '../../services/priceRepository';
import { cacheRepository } from '../../services/cacheRepository';
import { chartService } from '../../services/chartService';
import { analyticsService } from '../../services/analyticsService';
import { aiInsightService } from '../../services/aiInsightService';
import { PriceRecord, PriceHistoryItem } from '../../services/marketModels';
import { PriceChart } from '../../components/PriceChart';
import { MandiCompareChart } from '../../components/MandiCompareChart';
import { Colors } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { marketService } from '../../services/marketService';

const FARMER_DEFAULT_LAT = 21.2514;
const FARMER_DEFAULT_LNG = 81.6296; // Raipur, Chhattisgarh

export const CommodityDetailScreen = ({ route, navigation }: any) => {
  const { commodity, prices: routePrices } = route.params;
  const { t } = useTranslation();
  const { user } = useAuth();

  const [prices, setPrices] = useState<PriceRecord[]>(routePrices || []);
  const [loadingPrices, setLoadingPrices] = useState(!routePrices);
  const [activeTabDays, setActiveTabDays] = useState<number>(30); // 7, 15, 30, 90, 365
  const [isFavorite, setIsFavorite] = useState(false);
  
  // AI Insights state
  const [insights, setInsights] = useState<string[]>([]);
  const [loadingInsights, setLoadingInsights] = useState(true);

  // Farmer coordinates for distance mapping
  const [farmerCoords, setFarmerCoords] = useState({ lat: FARMER_DEFAULT_LAT, lng: FARMER_DEFAULT_LNG });
  const [farmerLocation, setFarmerLocation] = useState<{ district?: string; state?: string }>({});

  // Fetch prices if not provided by route
  useEffect(() => {
    if (!routePrices) {
      const loadPrices = async () => {
        setLoadingPrices(true);
        try {
          const list = await priceRepository.getPrices();
          setPrices(list);
        } catch (err) {
          console.warn('Failed to load prices in detail screen:', err);
        } finally {
          setLoadingPrices(false);
        }
      };
      loadPrices();
    }
  }, [routePrices]);

  // Filter commodity records
  const cropRecords = useMemo(() => {
    return prices.filter((p: PriceRecord) => p.commodity.toLowerCase() === commodity.toLowerCase());
  }, [prices, commodity]);

  // Find average modal price
  const avgModalPrice = useMemo(() => {
    if (cropRecords.length === 0) return 0;
    const total = cropRecords.reduce((sum: number, r: PriceRecord) => sum + r.modalPrice, 0);
    return Math.round(total / cropRecords.length);
  }, [cropRecords]);

  // Generate historical data points
  const historyData = useMemo<PriceHistoryItem[]>(() => {
    return chartService.generatePriceHistory(commodity, 'All', avgModalPrice, activeTabDays, prices);
  }, [commodity, avgModalPrice, activeTabDays, prices]);

  // Load user profile / KYC to determine home coordinates
  useEffect(() => {
    const fetchFarmerLocation = async () => {
      if (!user?.id) return;
      try {
        const kyc = await api.getKyc(user.id, user.id);
        if (kyc && kyc.district && kyc.state) {
          setFarmerLocation({ district: kyc.district, state: kyc.state });
          const coords = await marketService.geocodeMandi(kyc.state, kyc.district, kyc.district);
          if (coords) {
            setFarmerCoords({ lat: coords.lat, lng: coords.lng });
          }
        }
      } catch (err) {
        console.warn('Could not determine farmer coords from KYC:', err);
      }
    };
    fetchFarmerLocation();
  }, [user]);

  // Check if commodity is in favorites
  useEffect(() => {
    const checkFavorite = async () => {
      const favs = await cacheRepository.getFavorites();
      setIsFavorite(favs.includes(commodity));
    };
    checkFavorite();
  }, [commodity]);

  // Toggle favorite
  const handleToggleFavorite = async () => {
    const updated = await cacheRepository.toggleFavorite(commodity);
    setIsFavorite(updated.includes(commodity));
  };

  // Fetch Gemini AI Insights
  useEffect(() => {
    const fetchInsights = async () => {
      setLoadingInsights(true);
      try {
        const bulletPoints = await aiInsightService.getMarketInsights(commodity, cropRecords, farmerLocation);
        setInsights(bulletPoints);
      } catch (err) {
        console.warn('Failed to load market insights:', err);
        setInsights([
          t('marketIntel.errorInsightsUnavailable', 'AI market insights are currently unavailable.'),
          t('marketIntel.errorCheckNetwork', 'Please check your internet connection and try again.')
        ]);
      } finally {
        setLoadingInsights(false);
      }
    };
    if (cropRecords.length > 0) {
      fetchInsights();
    }
  }, [commodity, cropRecords, farmerLocation]);

  // Haversine Distance Formula
  const calculateDistance = (lat1: number, lon1: number, lat2?: number, lon2?: number): number => {
    if (!lat2 || !lon2) return 999;
    const R = 6371; // Earth radius in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c);
  };

  // Mandi comparison list with distances
  const mandiRankingsWithDistance = useMemo(() => {
    return cropRecords
      .map((record: PriceRecord) => {
        const distance = calculateDistance(
          farmerCoords.lat,
          farmerCoords.lng,
          record.latitude,
          record.longitude
        );
        return { ...record, distance };
      })
      .sort((a: any, b: any) => b.modalPrice - a.modalPrice);
  }, [cropRecords, farmerCoords]);

  // Best Market Recommendation
  const bestMarketRecommendation = useMemo(() => {
    if (mandiRankingsWithDistance.length === 0) return null;
    const best = mandiRankingsWithDistance[0]; // highest price
    const worst = mandiRankingsWithDistance[mandiRankingsWithDistance.length - 1];
    const diff = best.modalPrice - worst.modalPrice;

    return {
      market: best.market,
      district: best.district,
      state: best.state,
      modalPrice: best.modalPrice,
      distance: best.distance,
      worstPrice: worst.modalPrice,
      margin: diff,
    };
  }, [mandiRankingsWithDistance]);

  if (loadingPrices) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loaderContainer}>
          <ActivityIndicator color={Colors.primary} size="large" />
          <Text style={styles.loadingText}>Loading price details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      
      {/* Header bar */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn}>
          <ArrowLeft size={22} color={Colors.text.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('marketIntel.commodityTrends', { commodity })}</Text>
        <TouchableOpacity onPress={handleToggleFavorite} style={styles.iconBtn}>
          <Heart size={22} color={isFavorite ? '#D32F2F' : Colors.text.primary} fill={isFavorite ? '#D32F2F' : 'none'} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* Detail Hero Section */}
        <View style={styles.heroSection}>
          <View style={styles.heroRow}>
            <View>
              <Text style={styles.heroLabel}>{t('marketIntel.avgModalPrice')}</Text>
              <Text style={styles.heroValue}>₹{avgModalPrice}<Text style={styles.heroUnit}>{t('marketIntel.perQuintal')}</Text></Text>
            </View>
            <View style={styles.statChip}>
              <Layers size={14} color={Colors.primary} style={{ marginRight: 4 }} />
              <Text style={styles.statChipText}>{t('marketIntel.listingsCount', { count: cropRecords.length })}</Text>
            </View>
          </View>
        </View>

        {/* Charts & Tabs Section */}
        <View style={styles.chartSection}>
          {historyData.some((h: any) => h.isSimulated) && (
            <Text style={styles.simulatedDataLabel}>
              {t('marketIntel.simulatedChartData', '(Simulated Demo Data)')}
            </Text>
          )}
          <View style={styles.tabContainer}>
            {[
              { label: '7D', value: 7 },
              { label: '15D', value: 15 },
              { label: '30D', value: 30 },
              { label: '90D', value: 90 },
              { label: '1Y', value: 365 },
            ].map((tab) => (
              <TouchableOpacity
                key={tab.label}
                style={[
                  styles.tabButton,
                  activeTabDays === tab.value && styles.activeTabButton,
                ]}
                onPress={() => setActiveTabDays(tab.value)}
              >
                <Text
                  style={[
                    styles.tabButtonText,
                    activeTabDays === tab.value && styles.activeTabButtonText,
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <PriceChart data={historyData} />
        </View>

        {/* Best Market Recommendation Card */}
        {bestMarketRecommendation && bestMarketRecommendation.margin > 0 && (
          <View style={styles.recommendationCard}>
            <View style={styles.recommendationHeader}>
              <View style={styles.recommendationTitleRow}>
                <Compass size={18} color="#FF8F00" style={{ marginRight: 6 }} />
                <Text style={styles.recommendationTitle}>{t('marketIntel.bestMarket')}</Text>
              </View>
              <View style={styles.profitBadge}>
                <TrendingUp size={12} color="#FFFFFF" style={{ marginRight: 2 }} />
                <Text style={styles.profitBadgeText}>{t('marketIntel.maxProfit')}</Text>
              </View>
            </View>

            <Text style={styles.recommendationMarket}>
              {t('marketIntel.mandiNameSuffix', { market: bestMarketRecommendation.market, defaultValue: `${bestMarketRecommendation.market} Mandi` })}
            </Text>
            <Text style={styles.recommendationLocation}>
              {bestMarketRecommendation.district}, {bestMarketRecommendation.state} {t('marketIntel.kmAway', { distance: bestMarketRecommendation.distance })}
            </Text>

            <View style={styles.divider} />

            <View style={styles.recommendationFooter}>
              <View>
                <Text style={styles.footerLabel}>{t('marketIntel.highestModalPrice')}</Text>
                <Text style={styles.footerPrice}>₹{bestMarketRecommendation.modalPrice}{t('marketIntel.perQ')}</Text>
              </View>
              <View style={styles.profitDiffContainer}>
                <Text style={styles.profitDiffLabel}>{t('marketIntel.estimatedProfit')}</Text>
                <Text style={styles.profitDiffValue}>+₹{bestMarketRecommendation.margin}{t('marketIntel.perQ')}</Text>
              </View>
            </View>
          </View>
        )}

        {/* Gemini AI Market Insights */}
        <View style={styles.sectionContainer}>
          <View style={styles.sectionHeader}>
            <Sparkles size={16} color={Colors.primary} style={{ marginRight: 6 }} />
            <Text style={styles.sectionTitle}>{t('marketIntel.aiMarketInsights')}</Text>
          </View>

          <View style={styles.insightsCard}>
            {loadingInsights ? (
              <View style={styles.loaderContainer}>
                <ActivityIndicator color={Colors.primary} />
                <Text style={styles.loadingText}>{t('marketIntel.generatingAiInsights')}</Text>
              </View>
            ) : (
              insights.map((bullet, idx) => (
                <View key={`bullet-${idx}`} style={styles.insightBullet}>
                  <View style={styles.bulletPoint} />
                  <Text style={styles.insightText}>{bullet}</Text>
                </View>
              ))
            )}
          </View>
        </View>

        {/* Variety Price Comparisons */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>{t('marketIntel.varietyPriceTable')}</Text>
          <View style={styles.varietyCard}>
            <View style={[styles.varietyRow, styles.varietyHeaderRow]}>
              <Text style={[styles.varietyCol, styles.varietyColBold]}>{t('marketIntel.variety')}</Text>
              <Text style={styles.varietyCol}>{t('marketIntel.min')}</Text>
              <Text style={styles.varietyCol}>{t('marketIntel.max')}</Text>
              <Text style={[styles.varietyCol, styles.varietyColBold]}>{t('marketIntel.modal')}</Text>
            </View>

            {cropRecords.slice(0, 4).map((rec: PriceRecord, idx: number) => (
              <View key={`var-${idx}`} style={styles.varietyRow}>
                <Text style={[styles.varietyCol, styles.varietyColBold]} numberOfLines={1}>
                  {rec.variety}
                </Text>
                <Text style={styles.varietyCol}>₹{rec.minPrice}</Text>
                <Text style={styles.varietyCol}>₹{rec.maxPrice}</Text>
                <Text style={[styles.varietyCol, styles.varietyColBold, { color: Colors.primary }]}>
                  ₹{rec.modalPrice}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Mandi Comparisons Chart */}
        <View style={[styles.sectionContainer, { marginBottom: 30 }]}>
          <Text style={styles.sectionTitle}>{t('marketIntel.mandiComparisonRankings')}</Text>
          <MandiCompareChart records={mandiRankingsWithDistance} commodity={commodity} />
        </View>

      </ScrollView>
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
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  iconBtn: {
    padding: 8,
    borderRadius: 8,
  },
  scrollContent: {
    padding: 16,
  },
  heroSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  heroRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroLabel: {
    fontSize: 12,
    color: Colors.text.secondary,
  },
  heroValue: {
    fontSize: 24,
    fontWeight: '800',
    color: Colors.text.primary,
    marginTop: 2,
  },
  heroUnit: {
    fontSize: 12,
    color: Colors.text.secondary,
    fontWeight: 'normal',
  },
  statChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary + '10',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  statChipText: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  chartSection: {
    marginBottom: 16,
  },
  tabContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#EEEEEE',
    borderRadius: 8,
    padding: 2,
    marginBottom: 12,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 6,
    alignItems: 'center',
    borderRadius: 6,
  },
  activeTabButton: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  tabButtonText: {
    fontSize: 12,
    color: Colors.text.secondary,
    fontWeight: '600',
  },
  activeTabButtonText: {
    color: Colors.primary,
    fontWeight: '700',
  },
  recommendationCard: {
    backgroundColor: '#FFF8E1',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FFE082',
  },
  recommendationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  recommendationTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  recommendationTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FF8F00',
    textTransform: 'uppercase',
  },
  profitBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF8F00',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  profitBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  recommendationMarket: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  recommendationLocation: {
    fontSize: 12,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#FFE082',
    marginVertical: 12,
  },
  recommendationFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerLabel: {
    fontSize: 10,
    color: Colors.text.secondary,
  },
  footerPrice: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text.primary,
    marginTop: 2,
  },
  profitDiffContainer: {
    alignItems: 'flex-end',
  },
  profitDiffLabel: {
    fontSize: 10,
    color: Colors.text.secondary,
  },
  profitDiffValue: {
    fontSize: 15,
    fontWeight: '800',
    color: '#2E7D32',
    marginTop: 2,
  },
  sectionContainer: {
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text.primary,
    marginBottom: 8,
  },
  insightsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  loaderContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  loadingText: {
    fontSize: 12,
    color: Colors.text.secondary,
    marginTop: 8,
  },
  insightBullet: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  bulletPoint: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
    marginTop: 6,
    marginRight: 10,
  },
  insightText: {
    flex: 1,
    fontSize: 13,
    color: Colors.text.primary,
    lineHeight: 18,
  },
  varietyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EEEEEE',
    overflow: 'hidden',
  },
  varietyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderColor: '#F0F0F0',
  },
  varietyHeaderRow: {
    backgroundColor: '#F9F9F9',
  },
  varietyCol: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    color: Colors.text.secondary,
  },
  varietyColBold: {
    fontWeight: '700',
    color: Colors.text.primary,
    textAlign: 'left',
  },
  simulatedDataLabel: {
    fontSize: 11,
    color: '#E65100',
    backgroundColor: '#FFF3E0',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginBottom: 8,
    fontWeight: '700',
  },
});

export default CommodityDetailScreen;

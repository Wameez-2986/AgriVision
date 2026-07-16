import React, { useState, useMemo } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TextInput, 
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
  Dimensions
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Search, MapPin, Users, ChevronRight, BadgeCheck, Sprout } from 'lucide-react-native';
import { Colors, Theme } from '../../constants/theme';
import { AppHeader } from '../../components/AppHeader';
import { EmptyState } from '../../components/EmptyState';
import { useFarmers } from '../../hooks/useQueries';
import { useTranslation } from 'react-i18next';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const FarmersListScreen = ({ navigation }: any) => {
  const { data: farmers, isLoading, refetch, isRefetching } = useFarmers();
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredFarmers = useMemo(() => {
    if (!farmers) return [];
    if (!searchQuery.trim()) return farmers;
    const q = searchQuery.toLowerCase();
    return farmers.filter((f: any) => 
      f.fullName.toLowerCase().includes(q) || 
      f.district.toLowerCase().includes(q) || 
      f.primaryCrop.toLowerCase().includes(q)
    );
  }, [farmers, searchQuery]);

  const handleFarmerPress = (farmer: any) => {
    navigation.navigate('FarmerDetail', { farmerId: farmer.id });
  };

  const renderFarmerItem = ({ item }: { item: any }) => (
    <TouchableOpacity 
      style={styles.farmerCard}
      onPress={() => handleFarmerPress(item)}
      activeOpacity={0.9}
    >
      <View style={styles.cardHeader}>
        <View style={styles.avatarWrap}>
          <Text style={styles.avatarTxt}>{item.fullName[0]}</Text>
          <View style={styles.statusDot} />
        </View>
        <View style={styles.headerInfo}>
          <View style={styles.nameRow}>
            <Text style={styles.farmerName}>{item.fullName}</Text>
            {item.verified && <BadgeCheck size={18} color={Colors.primary} />}
          </View>
          <Text style={styles.memberSince}>{t('buyer.memberSince')}</Text>
        </View>
        <View style={styles.chevron}>
          <ChevronRight size={22} color={Colors.border} />
        </View>
      </View>

      <View style={styles.cardBody}>
        <View style={styles.detailBox}>
          <View style={styles.iconCircle}>
            <Sprout size={16} color={Colors.primary} />
          </View>
          <View>
            <Text style={styles.detailLabel}>{t('buyer.primaryCrop')}</Text>
            <Text style={styles.detailVal}>{item.primaryCrop}</Text>
          </View>
        </View>
        <View style={styles.detailBox}>
          <View style={styles.iconCircle}>
            <MapPin size={16} color={Colors.accent} />
          </View>
          <View>
            <Text style={styles.detailLabel}>{t('buyer.district')}</Text>
            <Text style={styles.detailVal}>{item.district}</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.stickyHeader}>
        <AppHeader title={t('buyer.directory')} />
        <View style={styles.searchSection}>
          <View style={styles.searchBar}>
            <Search size={22} color={Colors.text.secondary} />
            <TextInput
              style={styles.searchInput}
              placeholder={t('buyer.searchFarmers')}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholderTextColor={Colors.text.secondary}
            />
          </View>
          <View style={styles.directoryStats}>
            <View style={styles.statChip}>
              <Users size={14} color={Colors.primary} />
              <Text style={styles.statTxt}>{filteredFarmers.length} {t('buyer.verifiedPartners')}</Text>
            </View>
          </View>
        </View>
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingMsg}>{t('buyer.loadingDirectory')}</Text>
        </View>
      ) : filteredFarmers.length === 0 ? (
        <EmptyState 
          title={t('buyer.emptyDirectory')} 
          message={t('buyer.emptyDirDesc')}
          onRetry={refetch}
          style={styles.emptyWrap}
        />
      ) : (
        <FlatList
          data={filteredFarmers}
          renderItem={renderFarmerItem}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listScroll}
          refreshControl={
            <RefreshControl refreshing={isRefetching} onRefresh={refetch} colors={[Colors.primary]} />
          }
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  stickyHeader: {
    backgroundColor: '#FFFFFF',
    paddingBottom: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    elevation: 8,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    zIndex: 10,
  },
  searchSection: { paddingHorizontal: 20, marginTop: 12 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F3F5',
    borderRadius: 18,
    paddingHorizontal: 16,
    height: 56,
    marginBottom: 16,
  },
  searchInput: { flex: 1, marginStart: 12, fontSize: 16, color: Colors.text.primary, fontWeight: '500' },
  directoryStats: { flexDirection: 'row', marginStart: 4 },
  statChip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.primary + '10', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
  statTxt: { fontSize: 13, color: Colors.primary, fontWeight: '700' },
  listScroll: { padding: 20, paddingTop: 24, paddingBottom: 160 },
  farmerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 20,
    marginBottom: 20,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  avatarWrap: { width: 60, height: 60, borderRadius: 20, backgroundColor: Colors.primary + '12', justifyContent: 'center', alignItems: 'center' },
  avatarTxt: { fontSize: 24, fontWeight: '900', color: Colors.primary },
  statusDot: { position: 'absolute', bottom: -2, end: -2, width: 14, height: 14, borderRadius: 7, backgroundColor: '#4CAF50', borderWidth: 2, borderColor: '#FFFFFF' },
  headerInfo: { flex: 1, marginStart: 16, gap: 4 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  farmerName: { fontSize: 20, fontWeight: '900', color: Colors.text.primary },
  memberSince: { fontSize: 12, color: Colors.text.secondary, fontWeight: '500' },
  chevron: { padding: 4 },
  cardBody: { flexDirection: 'row', backgroundColor: '#F8F9FA', borderRadius: 20, padding: 16, gap: 20 },
  detailBox: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconCircle: { width: 32, height: 32, borderRadius: 10, backgroundColor: '#FFFFFF', justifyContent: 'center', alignItems: 'center', elevation: 2 },
  detailLabel: { fontSize: 10, color: Colors.text.secondary, fontWeight: '800', textTransform: 'uppercase', marginBottom: 2 },
  detailVal: { fontSize: 14, fontWeight: '800', color: Colors.text.primary },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingMsg: { marginTop: 16, fontSize: 14, color: Colors.text.secondary, fontWeight: '600' },
  emptyWrap: { paddingTop: 120 }
});

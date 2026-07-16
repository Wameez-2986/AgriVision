import React from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  Image, 
  Linking,
  ActivityIndicator,
  FlatList,
  Dimensions
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
  Phone, 
  BadgeCheck, 
  MapPin, 
  User, 
  Package,
  ChevronLeft,
  Calendar,
  Layers
} from 'lucide-react-native';
import { Colors, Theme } from '../../constants/theme';
import { ProductCard } from '../../components/ProductCard';
import { useFarmerDetail, useFarmerProducts } from '../../hooks/useQueries';
import { useTranslation } from 'react-i18next';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const FarmerDetailScreen = ({ route, navigation }: any) => {
  const { farmerId } = route.params;
  const { data: farmer, isLoading: isFarmerLoading } = useFarmerDetail(farmerId);
  const { data: products, isLoading: isProductsLoading } = useFarmerProducts(farmerId);
  const { t } = useTranslation();

  const handleCall = (phone: string) => Linking.openURL(`tel:${phone}`);

  if (isFarmerLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  if (!farmer) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{t('buyer.farmerNotFound')}</Text>
        <TouchableOpacity style={styles.backLink} onPress={() => navigation.goBack()}>
          <Text style={styles.backLinkText}>{t('buyer.goBack')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeContainer}>
      <View style={styles.topHeader}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => navigation.goBack()}
          accessibilityLabel={t('accessibility.back_button')}
          accessibilityRole="button"
        >
          <ChevronLeft size={28} color={Colors.text.primary} />
        </TouchableOpacity>
        <Text style={styles.titleText}>{t('buyer.farmerDetails')}</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollBody}>
        {/* Profile Hero Section */}
        <View style={styles.heroSection}>
          <View style={styles.heroMain}>
            <View style={styles.profileAvatar}>
              <Text style={styles.avatarInitial}>{farmer.fullName[0]}</Text>
              <View style={styles.verifiedIconWrap}>
                <BadgeCheck size={20} color="#FFFFFF" fill={Colors.primary} />
              </View>
            </View>
            <View style={styles.heroInfo}>
              <Text style={styles.farmerNameText}>{farmer.fullName}</Text>
              <View style={styles.statusBadge}>
                <Text style={styles.statusLabel}>{t('buyer.goldPartner')}</Text>
              </View>
            </View>
          </View>

          <View style={styles.actionGrid}>
            <TouchableOpacity style={[styles.mainAction, styles.callBg]} onPress={() => handleCall(farmer.phoneNumber)}>
              <Phone size={20} color="#FFF" />
              <Text style={styles.actionLabel}>{t('buyer.callFarmer')}</Text>
            </TouchableOpacity>
          </View>
        </View>


        {/* Detail Sections */}
        <View style={styles.contentSections}>
          <Text style={styles.sectionHeader}>{t('buyer.farmerProfile')}</Text>
          
          <View style={styles.infoCard}>
             <View style={styles.infoRow}>
                <View style={[styles.iconBox, { backgroundColor: Colors.primary + '10' }]}>
                   <User size={18} color={Colors.primary} />
                </View>
                <View style={styles.infoTxt}>
                   <Text style={styles.infoLab}>{t('buyer.fullName')}</Text>
                   <Text style={styles.infoValText}>{farmer.fullName}</Text>
                </View>
             </View>
             <View style={styles.infoRow}>
                <View style={[styles.iconBox, { backgroundColor: Colors.accent + '10' }]}>
                   <Layers size={18} color={Colors.accent} />
                </View>
                <View style={styles.infoTxt}>
                   <Text style={styles.infoLab}>{t('buyer.primaryCrop')}</Text>
                   <Text style={styles.infoValText}>{farmer.primaryCrop}</Text>
                </View>
             </View>
             <View style={styles.infoRow}>
                <View style={[styles.iconBox, { backgroundColor: '#FFD70020' }]}>
                   <Calendar size={18} color="#DAA520" />
                </View>
                <View style={styles.infoTxt}>
                   <Text style={styles.infoLab}>{t('buyer.verificationDate')}</Text>
                   <Text style={styles.infoValText}>June 2024</Text>
                </View>
             </View>
          </View>

          <Text style={styles.sectionHeader}>{t('buyer.locationInfo')}</Text>
          <View style={styles.locSection}>
             <View style={styles.locIconBox}>
                <MapPin size={24} color={Colors.primary} />
             </View>
             <View style={styles.locDetails}>
                <Text style={styles.locPrimary}>{farmer.district}, {farmer.state}</Text>
                <Text style={styles.locSecondary}>{farmer.gramPanchayat} {t('buyer.panchayat')}</Text>
             </View>
          </View>

          <View style={styles.produceSection}>
             <View style={styles.produceHeaderRow}>
                <Text style={styles.sectionHeader}>{t('buyer.currentProduce')}</Text>
                <TouchableOpacity>
                   <Text style={styles.seeAllText}>{t('buyer.seeAll')}</Text>
                </TouchableOpacity>
             </View>

             {isProductsLoading ? (
                <ActivityIndicator color={Colors.primary} style={{ marginTop: 20 }} />
             ) : !products || products.length === 0 ? (
                <View style={styles.emptyList}>
                   <Package size={32} color={Colors.border} />
                   <Text style={styles.emptyListText}>{t('buyer.noProductsListed')}</Text>
                </View>
             ) : (
                <FlatList
                   horizontal
                   showsHorizontalScrollIndicator={false}
                   data={products}
                   keyExtractor={item => item.id}
                   renderItem={({ item }) => (
                      <View style={styles.productCardWrap}>
                         <ProductCard product={item} horizontal />
                      </View>
                   )}
                   contentContainerStyle={styles.horizontalListArea}
                />
             )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeContainer: { flex: 1, backgroundColor: '#F8F9FA' },
  topHeader: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    backgroundColor: '#FFFFFF',
    elevation: 4,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    zIndex: 10,
  },
  backButton: { padding: 12 },
  titleText: { fontSize: 18, fontWeight: '900', color: Colors.text.primary, letterSpacing: -0.5 },
  scrollBody: { paddingBottom: 160 },
  heroSection: { backgroundColor: '#FFFFFF', padding: 24, borderBottomLeftRadius: 40, borderBottomRightRadius: 40, elevation: 6, shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.05, shadowRadius: 20 },
  heroMain: { flexDirection: 'row', alignItems: 'center', marginBottom: 30 },
  profileAvatar: { width: 90, height: 90, borderRadius: 32, backgroundColor: Colors.primary + '10', justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: Colors.primary + '20' },
  avatarInitial: { fontSize: 42, fontWeight: '900', color: Colors.primary },
  verifiedIconWrap: { position: 'absolute', top: -8, end: -8, backgroundColor: '#FFFFFF', borderRadius: 14, padding: 2 },
  heroInfo: { marginStart: 20, flex: 1 },
  farmerNameText: { fontSize: 26, fontWeight: '900', color: Colors.text.primary, marginBottom: 8 },
  statusBadge: { backgroundColor: Colors.primary + '10', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, alignSelf: 'flex-start' },
  statusLabel: { color: Colors.primary, fontSize: 11, fontWeight: '800', textTransform: 'uppercase' },
  actionGrid: { flexDirection: 'row', gap: 12 },
  mainAction: { flex: 1, height: 56, borderRadius: 18, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, elevation: 4 },
  callBg: { backgroundColor: Colors.primary },
  actionLabel: { color: '#FFFFFF', fontSize: 15, fontWeight: '900' },
  contentSections: { padding: 24 },
  sectionHeader: { fontSize: 18, fontWeight: '900', color: Colors.text.primary, marginBottom: 16 },
  infoCard: { backgroundColor: '#FFFFFF', borderRadius: 28, padding: 20, gap: 16, marginBottom: 32, elevation: 2 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  iconBox: { width: 44, height: 44, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  infoTxt: { gap: 2 },
  infoLab: { fontSize: 11, color: Colors.text.secondary, fontWeight: '700', textTransform: 'uppercase' },
  infoValText: { fontSize: 16, fontWeight: '800', color: Colors.text.primary },
  locSection: { flexDirection: 'row', alignItems: 'center', gap: 20, backgroundColor: '#FFFFFF', padding: 20, borderRadius: 24, marginBottom: 32, elevation: 2 },
  locIconBox: { width: 56, height: 56, borderRadius: 18, backgroundColor: Colors.primary + '10', justifyContent: 'center', alignItems: 'center' },
  locDetails: { gap: 4 },
  locPrimary: { fontSize: 18, fontWeight: '900', color: Colors.text.primary },
  locSecondary: { fontSize: 14, color: Colors.text.secondary, fontWeight: '600' },
  produceSection: { marginTop: 8 },
  produceHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  seeAllText: { fontSize: 14, color: Colors.primary, fontWeight: '800' },
  horizontalListArea: { paddingEnd: 24, gap: 16 },
  productCardWrap: { width: 220 },
  emptyList: { padding: 40, alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 24, borderStyle: 'dashed', borderWidth: 1, borderColor: Colors.border },
  emptyListText: { color: Colors.text.secondary, marginTop: 12, fontWeight: '600' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorText: { fontSize: 16, color: Colors.text.secondary },
  backLink: { marginTop: 16 },
  backLinkText: { color: Colors.primary, fontWeight: '800' }
});

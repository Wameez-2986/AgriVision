import React, { useState, useMemo } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TextInput, 
  TouchableOpacity, 
  ScrollView,
  RefreshControl,
  Modal,
  Image,
  Dimensions,
  Animated,
  Linking
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Search, ShoppingCart, Phone, MessageCircle, X, MapPin, Tag, ArrowRight } from 'lucide-react-native';
import { Colors, Theme } from '../../constants/theme';
import { AppHeader } from '../../components/AppHeader';
import { LoadingSkeleton } from '../../components/LoadingSkeleton';
import { EmptyState } from '../../components/EmptyState';
import { useProducts } from '../../hooks/useQueries';
import { useTranslation } from 'react-i18next';

const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get('window');
const CATEGORIES = ['All', 'Vegetables', 'Grains', 'Fruits', 'Spices', 'Other'];
const DEFAULT_CROP_IMAGE = 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=400';

const SafeImage = ({ uri, style }: { uri?: string; style: any }) => {
  const [imgSrc, setImgSrc] = useState<string>(uri || DEFAULT_CROP_IMAGE);

  React.useEffect(() => {
    setImgSrc(uri || DEFAULT_CROP_IMAGE);
  }, [uri]);

  return (
    <Image 
      source={{ uri: imgSrc }} 
      style={style} 
      onError={() => setImgSrc(DEFAULT_CROP_IMAGE)} 
    />
  );
};

export const BuyerProductsScreen = () => {
  const { data: products, isLoading, refetch, isRefetching } = useProducts();
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [isSheetVisible, setIsSheetVisible] = useState(false);

  const sheetValue = React.useRef(new Animated.Value(SCREEN_HEIGHT)).current;

  const filteredProducts = useMemo(() => {
    if (!products) return [];
    let filtered = products;
    if (selectedCategory !== 'All') {
      filtered = filtered.filter((p: any) => p.category === selectedCategory);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter((p: any) => 
        p.name.toLowerCase().includes(q) || 
        p.category.toLowerCase().includes(q)
      );
    }
    return filtered;
  }, [products, searchQuery, selectedCategory]);

  const openProductDetail = (product: any) => {
    setSelectedProduct(product);
    setIsSheetVisible(true);
    Animated.spring(sheetValue, {
      toValue: 0,
      tension: 50,
      friction: 12,
      useNativeDriver: true,
    }).start();
  };

  const closeProductDetail = () => {
    Animated.timing(sheetValue, {
      toValue: SCREEN_HEIGHT,
      duration: 250,
      useNativeDriver: true,
    }).start(() => {
      setIsSheetVisible(false);
      setSelectedProduct(null);
    });
  };

  const handleCall = (phone: string) => Linking.openURL(`tel:${phone}`);
  const handleWhatsApp = (phone: string, productName: string) => {
    const msg = t('buyer.whatsappMessage', {
      defaultValue: `Namaste! I am interested in buying ${productName} through AgriVision. Is it still available?`,
      productName
    });
    Linking.openURL(`whatsapp://send?phone=91${phone}&text=${encodeURIComponent(msg)}`);
  };

  const renderProductItem = ({ item }: { item: any }) => (
    <View style={styles.cardContainer}>
      <TouchableOpacity 
        style={styles.productCard}
        onPress={() => openProductDetail(item)}
        activeOpacity={0.9}
      >
        <SafeImage uri={item.imageUrl} style={styles.productImage} />
        <View style={styles.productInfo}>
          <Text style={styles.productName} numberOfLines={1}>{item.name}</Text>
          <View style={styles.priceContainer}>
            <Text style={styles.productPrice}>₹{item.price}</Text>
            <Text style={styles.unitText}>/{t(`farmer.units.${item.unit}`, { defaultValue: item.unit })}</Text>
          </View>
          <View style={styles.locationWrapper}>
            <MapPin size={12} color={Colors.text.secondary} />
            <Text style={styles.locationLabel} numberOfLines={1}>{item.location}</Text>
          </View>
          <View style={styles.cardFooter}>
            <View style={styles.stockBadge}>
              <Text style={styles.stockBadgeText}>{item.quantity} {t(`farmer.units.${item.unit}`, { defaultValue: item.unit })} {t('buyer.left')}</Text>
            </View>
            <View style={styles.viewCircle}>
               <ArrowRight size={14} color="#FFF" strokeWidth={3} />
            </View>
          </View>
        </View>
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.stickyHeader}>
        <AppHeader 
          title={t('buyer.marketplace')} 
          rightAction={
            <TouchableOpacity style={styles.cartIcon}>
              <ShoppingCart size={24} color={Colors.primary} />
            </TouchableOpacity>
          }
        />
        
        <View style={styles.searchWrapper}>
          <View style={styles.searchBar}>
            <Search size={20} color={Colors.text.secondary} />
            <TextInput
              style={styles.searchInput}
              placeholder={t('buyer.searchProducts')}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholderTextColor={Colors.text.secondary}
            />
          </View>
          
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false} 
            contentContainerStyle={styles.categoryList}
            style={styles.categoryPicker}
          >
            {CATEGORIES.map(cat => (
              <TouchableOpacity 
                key={cat}
                style={[
                  styles.catChip,
                  selectedCategory === cat && styles.catChipActive
                ]}
                onPress={() => setSelectedCategory(cat)}
              >
                <Text style={[
                  styles.catText,
                  selectedCategory === cat && styles.catTextActive
                ]}>{t(`buyer.categories.${cat}`, { defaultValue: cat })}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>

      {isLoading ? (
        <ScrollView contentContainerStyle={styles.scrollPadding}>
          <View style={styles.grid}>
            {[1,2,3,4,5,6].map(i => (
              <View key={i} style={styles.skeletonInner}>
                <LoadingSkeleton height={150} borderRadius={20} />
                <LoadingSkeleton width="80%" height={24} style={{ marginTop: 12 }} />
                <LoadingSkeleton width="50%" height={18} style={{ marginTop: 6 }} />
              </View>
            ))}
          </View>
        </ScrollView>
      ) : filteredProducts.length === 0 ? (
        <EmptyState 
          title={t('buyer.emptyMarket')} 
          message={t('buyer.emptyDesc')}
          onRetry={refetch}
          style={styles.emptyWrap}
        />
      ) : (
        <FlatList
          data={filteredProducts}
          renderItem={renderProductItem}
          keyExtractor={item => item.id}
          numColumns={2}
          contentContainerStyle={styles.scrollPadding}
          refreshControl={
            <RefreshControl refreshing={isRefetching} onRefresh={refetch} colors={[Colors.primary]} />
          }
        />
      )}

      {/* Detail Bottom Sheet */}
      <Modal visible={isSheetVisible} transparent animationType="none" onRequestClose={closeProductDetail}>
        <View style={styles.overlay}>
          <TouchableOpacity style={styles.dimmer} activeOpacity={1} onPress={closeProductDetail} />
          <Animated.View style={[styles.sheet, { transform: [{ translateY: sheetValue }] }]}>
            {selectedProduct && (
              <>
                <View style={styles.sheetIndicatorWrapper}>
                  <View style={styles.sheetHandle} />
                </View>
                
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.sheetScroll}>
                  <SafeImage uri={selectedProduct.imageUrl} style={styles.sheetHero} />
                  
                  <View style={styles.sheetBody}>
                    <View style={styles.titleSec}>
                      <Text style={styles.sheetName}>{selectedProduct.name}</Text>
                      <View style={styles.sheetBadgeRow}>
                        <View style={styles.sheetCatTag}>
                          <Tag size={12} color={Colors.primary} />
                          <Text style={styles.catTagTxt}>{t(`buyer.categories.${selectedProduct.category}`, { defaultValue: selectedProduct.category })}</Text>
                        </View>
                      </View>
                    </View>

                    <View style={styles.priceBox}>
                      <View>
                        <Text style={styles.priceLabel}>{t('buyer.bestPrice')}</Text>
                        <Text style={styles.priceVal}>₹{selectedProduct.price}<Text style={styles.priceUnit}>/{t(`farmer.units.${selectedProduct.unit}`, { defaultValue: selectedProduct.unit })}</Text></Text>
                      </View>
                      <View style={styles.stockBox}>
                        <Text style={styles.stockLabel}>{t('buyer.stock')}</Text>
                        <Text style={styles.stockVal}>{selectedProduct.quantity} {t(`farmer.units.${selectedProduct.unit}`, { defaultValue: selectedProduct.unit })}</Text>
                      </View>
                    </View>

                    <View style={styles.locCard}>
                      <MapPin size={18} color={Colors.primary} />
                      <View>
                        <Text style={styles.locLabel}>{t('buyer.sourcing')}</Text>
                        <Text style={styles.locVal}>{selectedProduct.location}</Text>
                      </View>
                    </View>

                    <Text style={styles.aboutTitle}>{t('buyer.description')}</Text>
                    <Text style={styles.aboutText}>
                      {t('buyer.productDescriptionTemplate', {
                        defaultValue: `This premium ${selectedProduct.name} is grown using sustainable practices in ${selectedProduct.location}.`,
                        productName: selectedProduct.name,
                        location: selectedProduct.location
                      })}
                    </Text>

                    <View style={styles.sheetActions}>
                      <TouchableOpacity 
                        style={[styles.sheetBtn, styles.callAction]}
                        onPress={() => handleCall(selectedProduct.farmerPhone)}
                      >
                        <Phone size={22} color="#FFF" />
                        <Text style={styles.sheetBtnTxt}>{t('buyer.call')}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity 
                        style={[styles.sheetBtn, styles.waAction]}
                        onPress={() => handleWhatsApp(selectedProduct.farmerPhone, selectedProduct.name)}
                      >
                        <MessageCircle size={22} color="#FFF" />
                        <Text style={styles.sheetBtnTxt}>{t('buyer.whatsapp')}</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </ScrollView>
              </>
            )}
          </Animated.View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  stickyHeader: {
    backgroundColor: '#FFFFFF',
    paddingBottom: 20,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    elevation: 8,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  cartIcon: {
    padding: 8,
    backgroundColor: Colors.primary + '10',
    borderRadius: 12,
  },
  searchWrapper: { paddingHorizontal: 20, marginTop: 10 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F3F5',
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 52,
    marginBottom: 16,
  },
  searchInput: { flex: 1, marginStart: 12, fontSize: 15, color: Colors.text.primary, fontWeight: '500' },
  categoryPicker: { marginTop: 4 },
  categoryList: { gap: 12, paddingEnd: 20 },
  catChip: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: '#F1F3F5',
  },
  catChipActive: { backgroundColor: Colors.primary, elevation: 4 },
  catText: { fontSize: 13, fontWeight: '700', color: Colors.text.secondary },
  catTextActive: { color: '#FFFFFF' },
  scrollPadding: { padding: 12, paddingTop: 20, paddingBottom: 160 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  cardContainer: { width: '50%', padding: 6 },
  productCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
  },
  productImage: { width: '100%', height: 140, backgroundColor: '#EEE' },
  productInfo: { padding: 12 },
  productName: { fontSize: 15, fontWeight: '800', color: Colors.text.primary, marginBottom: 4 },
  priceContainer: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 8 },
  productPrice: { fontSize: 18, fontWeight: '900', color: Colors.primary },
  unitText: { fontSize: 12, color: Colors.text.secondary, marginStart: 2, marginBottom: 2 },
  locationWrapper: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 12 },
  locationLabel: { fontSize: 11, color: Colors.text.secondary, fontWeight: '600', flex: 1 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  stockBadge: { backgroundColor: Colors.primary + '10', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  stockBadgeText: { color: Colors.primary, fontSize: 10, fontWeight: '800' },
  viewCircle: { width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center' },
  skeletonInner: { width: '48%', marginBottom: 20 },
  emptyWrap: { paddingTop: 120 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  dimmer: { ...StyleSheet.absoluteFill as any },
  sheet: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 40, borderTopRightRadius: 40, height: SCREEN_HEIGHT * 0.85, elevation: 25 },
  sheetIndicatorWrapper: { alignItems: 'center', paddingVertical: 15 },
  sheetHandle: { width: 50, height: 5, backgroundColor: '#E9ECEF', borderRadius: 3 },
  sheetScroll: { paddingBottom: 40 },
  sheetHero: { width: SCREEN_WIDTH, height: 280, backgroundColor: '#FAFAFA' },
  sheetBody: { padding: 24 },
  titleSec: { marginBottom: 20 },
  sheetName: { fontSize: 32, fontWeight: '900', color: Colors.text.primary, marginBottom: 8 },
  sheetBadgeRow: { flexDirection: 'row' },
  sheetCatTag: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Colors.primary + '12', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
  catTagTxt: { color: Colors.primary, fontSize: 12, fontWeight: '800', textTransform: 'uppercase' },
  priceBox: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#F8F9FA', borderRadius: 24, padding: 24, marginBottom: 24 },
  priceLabel: { fontSize: 12, color: Colors.text.secondary, fontWeight: '700', marginBottom: 4 },
  priceVal: { fontSize: 26, fontWeight: '900', color: Colors.text.primary },
  priceUnit: { fontSize: 16, color: Colors.text.secondary, fontWeight: '600' },
  stockBox: { alignItems: 'flex-end' },
  stockLabel: { fontSize: 12, color: Colors.text.secondary, fontWeight: '700', marginBottom: 4 },
  stockVal: { fontSize: 20, fontWeight: '800', color: Colors.primary },
  locCard: { flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: Colors.primary + '08', padding: 20, borderRadius: 20, marginBottom: 24 },
  locLabel: { fontSize: 12, color: Colors.text.secondary, fontWeight: '700' },
  locVal: { fontSize: 16, fontWeight: '800', color: Colors.text.primary },
  aboutTitle: { fontSize: 18, fontWeight: '900', color: Colors.text.primary, marginBottom: 12 },
  aboutText: { fontSize: 16, color: Colors.text.secondary, lineHeight: 26, marginBottom: 32 },
  sheetActions: { flexDirection: 'row', gap: 16 },
  sheetBtn: { flex: 1, height: 64, borderRadius: 20, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 10, elevation: 6 },
  callAction: { backgroundColor: Colors.primary },
  waAction: { backgroundColor: '#25D366' },
  sheetBtnTxt: { color: '#FFFFFF', fontSize: 16, fontWeight: '900' }
});

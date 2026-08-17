import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, Alert, RefreshControl, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { Colors } from '../../constants/theme';
import { api } from '../../services/api';
import { ProductCard } from '../../components/ProductCard';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { showSuccess, showError } from '../../utils/errorHandler';

export const MyProductsScreen = ({ navigation }: any) => {
  const { t } = useTranslation();
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const { user } = useAuth();

  const loadProducts = async () => {
    try {
      if (!user?.id) return;
      const data = await api.getMyProducts(user.id);
      setProducts(data);
    } catch (err) {
      showError(err, undefined, t('errors.server', { defaultValue: 'Unable to load products. Please try again.' }));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadProducts();
    });
    return unsubscribe;
  }, [navigation]);

  const handleDelete = (id: string) => {
    if (!user?.id) return;
    Alert.alert(
      t('farmer.deleteTitle', { defaultValue: 'Delete Product' }),
      t('farmer.deleteConfirm', { defaultValue: 'Are you sure you want to delete this product?' }),
      [
        { text: t('common.cancel', { defaultValue: 'Cancel' }), style: 'cancel' },
        {
          text: t('common.delete', { defaultValue: 'Delete' }),
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              await api.deleteProduct(id, user.id);
              showSuccess(t('validation.product_deleted', { defaultValue: 'Product deleted successfully!' }));
              await loadProducts();
            } catch (err) {
              showError(err, undefined, t('validation.product_delete_failed', { defaultValue: 'Unable to delete product. Please try again.' }));
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const handleToggle = async (id: string) => {
    if (!user?.id) return;
    setLoading(true);
    try {
      await api.toggleProductStatus(id, user.id);
      showSuccess(t('validation.product_status_updated', { defaultValue: 'Product status updated successfully!' }));
      await loadProducts();
    } catch (err) {
      showError(err, undefined, t('errors.server', { defaultValue: 'Unable to update product status. Please try again.' }));
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (product: any) => {
    navigation.navigate('EditProductScreen', { product });
  };

  const renderHeader = () => (
    <View style={styles.topNav}>
      <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} accessibilityLabel={t('accessibility.back_button')}>
        <ArrowLeft size={24} color={Colors.text.primary} />
      </TouchableOpacity>
      <Text style={styles.navTitle}>{t('farmer.myProducts')}</Text>
      <View style={{ width: 40 }} />
    </View>
  );

  if (loading && !refreshing) {
    return (
      <SafeAreaView style={styles.container}>
        {renderHeader()}
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {renderHeader()}
      <FlatList
        data={products}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContainer}
        renderItem={({ item }) => (
          <ProductCard
            product={item}
            showActions
            onEdit={() => handleEdit(item)}
            onDelete={() => handleDelete(item.id)}
            onToggle={() => handleToggle(item.id)}
          />
        )}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadProducts(); }} colors={[Colors.primary]} />
        }
        ListEmptyComponent={
          <View style={styles.center}>
            <Text style={styles.emptyText}>{t('farmer.noProducts')}</Text>
          </View>
        }
      />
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
    padding: 16,
    backgroundColor: Colors.card,
  },
  backBtn: {
    padding: 4,
  },
  navTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 40,
  },
  listContainer: {
    padding: 16,
    paddingBottom: 140,
  },
  emptyText: {
    color: Colors.text.secondary,
    fontSize: 16,
  }
});

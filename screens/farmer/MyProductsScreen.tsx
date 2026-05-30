import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, Alert, RefreshControl, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { Colors } from '../../constants/theme';
import { api } from '../../services/api';
import { ProductCard } from '../../components/ProductCard';
import { useAuth } from '../../context/AuthContext';

export const MyProductsScreen = ({ navigation }: any) => {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const { user } = useAuth();

  const loadProducts = async () => {
    try {
      if (!user?.phoneNumber) return;
      const data = await api.getMyProducts(user.phoneNumber);
      setProducts(data);
    } catch (err) {
      console.warn('Error loading my products', err);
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
    Alert.alert('Delete Product', 'Are you sure you want to delete this product?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await api.deleteProduct(id);
          loadProducts();
        }
      }
    ]);
  };

  const handleToggle = async (id: string) => {
    await api.toggleProductStatus(id);
    loadProducts();
  };

  const handleEdit = (product: any) => {
    navigation.navigate('EditProductScreen', { product });
  };

  const renderHeader = () => (
    <View style={styles.topNav}>
      <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
        <ArrowLeft size={24} color={Colors.text.primary} />
      </TouchableOpacity>
      <Text style={styles.navTitle}>My Products</Text>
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
            onDelete={() => handleDelete(item)}
            onToggle={() => handleToggle(item.id)}
          />
        )}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadProducts(); }} colors={[Colors.primary]} />
        }
        ListEmptyComponent={
          <View style={styles.center}>
            <Text style={styles.emptyText}>You haven't listed any products yet.</Text>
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

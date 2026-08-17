import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { MapPin, Edit2, Trash2, Power } from 'lucide-react-native';
import { Colors } from '../constants/theme';
import { useTranslation } from 'react-i18next';

interface ProductCardProps {
  product: any;
  onPress?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onToggle?: () => void;
  showActions?: boolean;
  horizontal?: boolean;
}

const DEFAULT_CROP_IMAGE = 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=400';

export const ProductCard: React.FC<ProductCardProps> = ({ product, onPress, onEdit, onDelete, onToggle, showActions, horizontal }) => {
  const { t, i18n } = useTranslation();
  const [imageUri, setImageUri] = React.useState<string>(product.imageUrl || DEFAULT_CROP_IMAGE);

  React.useEffect(() => {
    setImageUri(product.imageUrl || DEFAULT_CROP_IMAGE);
  }, [product.imageUrl]);

  const formattedPrice = React.useMemo(() => {
    try {
      const localeMap: { [key: string]: string } = {
        en: 'en-IN',
        hi: 'hi-IN',
        te: 'te-IN',
        ta: 'ta-IN',
      };
      const activeLocale = localeMap[i18n.language] || 'en-IN';
      return new Intl.NumberFormat(activeLocale, {
        style: 'currency',
        currency: 'INR'
      }).format(product.price);
    } catch (e) {
      return `₹${product.price}`;
    }
  }, [product.price, i18n.language]);

  const translatedUnit = t(`farmer.units.${product.unit}`, { defaultValue: product.unit });

  return (
    <TouchableOpacity 
      style={[
        styles.card, 
        !product.isActive && styles.inactiveCard,
        horizontal && styles.horizontalCard
      ]} 
      onPress={onPress} 
      disabled={!onPress}
      accessibilityLabel={`${product.name}, ${formattedPrice}`}
      accessibilityRole={onPress ? "button" : undefined}
    >
      <Image 
        source={{ uri: imageUri }} 
        style={styles.image}
        onError={() => setImageUri(DEFAULT_CROP_IMAGE)}
      />
      {showActions && (
        <View style={[styles.statusBadge, { backgroundColor: product.isActive ? Colors.primary : Colors.text.secondary }]}>
          <Text style={styles.statusText}>{product.isActive ? t('farmer.active') : t('farmer.inactive')}</Text>
        </View>
      )}
      <View style={styles.content}>
        <Text style={styles.name} numberOfLines={1}>{product.name}</Text>
        <Text style={styles.price}>{formattedPrice} <Text style={styles.unit}>/ {translatedUnit}</Text></Text>
        <Text style={styles.quantity}>{t('farmer.stockLabel')} {product.quantity} {translatedUnit}</Text>
        
        <View style={styles.locationRow}>
          <MapPin size={14} color={Colors.text.secondary} />
          <Text style={styles.location} numberOfLines={1}>{product.location}</Text>
        </View>

        {showActions && (
          <View style={styles.actions}>
            <TouchableOpacity style={styles.actionBtn} onPress={onEdit} accessibilityLabel={t('farmer.editProduct')}>
              <Edit2 size={18} color={Colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity style={[styles.actionBtn, { borderColor: product.isActive ? Colors.accent : Colors.primary }]} onPress={onToggle} accessibilityLabel={t('farmer.toggleStatusTitle')}>
              <Power size={18} color={product.isActive ? Colors.accent : Colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity style={[styles.actionBtn, { borderColor: '#d32f2f' }]} onPress={onDelete} accessibilityLabel={t('farmer.deleteTitle')}>
              <Trash2 size={18} color="#d32f2f" />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  horizontalCard: {
    marginBottom: 0,
    width: 200,
  },
  inactiveCard: {
    opacity: 0.7,
  },
  image: {
    width: '100%',
    height: 120,
    backgroundColor: '#e0e0e0',
  },
  statusBadge: {
    position: 'absolute',
    top: 8,
    end: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  content: {
    padding: 12,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text.primary,
    marginBottom: 4,
  },
  price: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.primary,
    marginBottom: 4,
  },
  unit: {
    fontSize: 12,
    fontWeight: '400',
    color: Colors.text.secondary,
  },
  quantity: {
    fontSize: 13,
    color: Colors.text.secondary,
    marginBottom: 8,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  location: {
    fontSize: 12,
    color: Colors.text.secondary,
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  actionBtn: {
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    flex: 1,
    alignItems: 'center',
    marginHorizontal: 4,
  }
});

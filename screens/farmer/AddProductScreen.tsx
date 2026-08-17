import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, TouchableOpacity, Image, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { Camera, Image as ImageIcon, MapPin, Check, ArrowLeft } from 'lucide-react-native';
import { Picker } from '@react-native-picker/picker';
import { Colors } from '../../constants/theme';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { sendProductNotificationToBuyers } from '../../services/notificationService';
import { productSchema, sanitizeTextInput } from '../../utils/inputValidation';
import { showSuccess, showError } from '../../utils/errorHandler';

const CATEGORIES = ['Vegetables', 'Grains', 'Fruits', 'Spices', 'Other'];
const UNITS = ['kg', 'Quintal', 'Litre', 'Ton', 'Dozen', 'Piece'];

const normalizeUnit = (val?: string): string => {
  if (!val) return 'kg';
  const lower = val.toLowerCase();
  if (lower === 'kg') return 'kg';
  if (lower === 'quintal') return 'Quintal';
  if (lower === 'litre' || lower === 'liter' || lower === 'l') return 'Litre';
  if (lower === 'ton' || lower === 'tonne') return 'Ton';
  if (lower === 'dozen') return 'Dozen';
  if (lower === 'piece') return 'Piece';
  return 'kg';
};

const uiToSchemaUnit = (val: string): 'Quintal' | 'Kg' | 'Tonne' | 'Litre' | 'Dozen' | 'Piece' => {
  const lower = (val || '').toLowerCase();
  if (lower === 'kg') return 'Kg';
  if (lower === 'quintal') return 'Quintal';
  if (lower === 'tonne' || lower === 'ton') return 'Tonne';
  if (lower === 'litre' || lower === 'liter' || lower === 'l') return 'Litre';
  if (lower === 'dozen') return 'Dozen';
  if (lower === 'piece') return 'Piece';
  return 'Kg';
};

export const AddProductScreen = ({ navigation, route }: any) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const isEdit = route.params?.product != null;
  const product = route.params?.product;

  const [name, setName] = useState(product?.name || '');
  const [price, setPrice] = useState(product?.price ? String(product.price) : '');
  const [quantity, setQuantity] = useState(product?.quantity ? String(product.quantity) : '');
  const [unit, setUnit] = useState(normalizeUnit(product?.unit));
  const [category, setCategory] = useState(product?.category || 'Vegetables');
  const [locationStr, setLocationStr] = useState(product?.location || '');
  const [farmerPhone, setFarmerPhone] = useState(product?.farmerPhone || user?.phoneNumber || '');
  const [imageUri, setImageUri] = useState<string | null>(product?.imageUrl || null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLocating, setIsLocating] = useState(false);

  useEffect(() => {
    if (user?.phoneNumber && !farmerPhone) {
      setFarmerPhone(user.phoneNumber);
    }
  }, [user]);

  const handlePickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      showError(t('validation.media_library_permission', { defaultValue: 'Gallery permission is required to select images.' }));
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0].uri) {
      setImageUri(result.assets[0].uri);
    }
  };

  const handleTakePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      showError(t('validation.camera_permission', { defaultValue: 'Camera permission is required to select images.' }));
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0].uri) {
      setImageUri(result.assets[0].uri);
    }
  };

  const handleDetectLocation = async () => {
    setIsLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        showError(t('validation.location_permission', { defaultValue: 'Location permission is required to detect location.' }));
        return;
      }
      const loc = await Location.getCurrentPositionAsync({});
      const geocode = await Location.reverseGeocodeAsync({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude
      });
      if (geocode && geocode.length > 0) {
        const item = geocode[0];
        const locName = [item.district || item.subregion, item.region].filter(Boolean).join(', ');
        setLocationStr(locName || `${loc.coords.latitude.toFixed(2)}, ${loc.coords.longitude.toFixed(2)}`);
      }
    } catch (e) {
      showError(t('validation.location_error', { defaultValue: 'Unable to detect location. Please select manually.' }));
    } finally {
      setIsLocating(false);
    }
  };

  const handleSubmit = async () => {
    if (!user) {
      showError(t('validation.sign_in_required', { defaultValue: 'Session expired. Please sign in again.' }));
      return;
    }

    const sanitizedName = sanitizeTextInput(name, 100);
    const sanitizedLocation = sanitizeTextInput(locationStr, 150);
    const sanitizedPhone = farmerPhone ? farmerPhone.replace(/\D/g, '') : '';

    // Map UI unit value to schema enum value
    const mappedUnit = uiToSchemaUnit(unit);

    // Validate with Zod productSchema
    const validationResult = productSchema.safeParse({
      name: sanitizedName,
      price: Number(price),
      quantity: Number(quantity),
      unit: mappedUnit,
      category: sanitizeTextInput(category, 50),
      location: sanitizedLocation,
      farmerPhone: sanitizedPhone,
    });

    if (!validationResult.success) {
      const errorMsg = validationResult.error.issues.map((issue: any) => issue.message).join('\n• ');
      showError(null, undefined, `Validation Error:\n• ${errorMsg}`);
      return;
    }

    setIsSubmitting(true);
    try {
      const validatedData = validationResult.data;
      const payload = {
        ...(isEdit ? { id: product.id } : {}),
        name: validatedData.name,
        price: validatedData.price,
        quantity: validatedData.quantity,
        unit: mappedUnit,
        category: validatedData.category,
        location: validatedData.location,
        farmerPhone: validatedData.farmerPhone,
        farmerId: user.id,
        imageUrl: imageUri || 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=400'
      };
      
      await api.submitProduct(payload, user.id);

      // Fire-and-forget: notify all buyers about new produce
      if (!isEdit) {
        sendProductNotificationToBuyers({
          name: validatedData.name,
          location: validatedData.location,
          category: validatedData.category,
          price: validatedData.price,
          unit: mappedUnit,
        });
      }
      
      const successMsg = isEdit 
        ? t('validation.product_updated', { defaultValue: 'Product updated successfully!' })
        : t('validation.product_added', { defaultValue: 'Product added successfully!' });
      
      showSuccess(successMsg, undefined, () => navigation.goBack());
    } catch (err: any) {
      const fallback = isEdit 
        ? t('validation.product_update_failed', { defaultValue: 'Unable to update product. Please try again.' })
        : t('validation.product_add_failed', { defaultValue: 'Unable to add product. Please try again.' });
      showError(err, undefined, fallback);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topNav}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} accessibilityLabel={t('accessibility.back_button')}>
          <ArrowLeft size={24} color={Colors.text.primary} />
        </TouchableOpacity>
        <Text style={styles.navTitle}>{isEdit ? t('farmer.editProduct') : t('farmer.addProduct')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 140 }}>
      <View style={styles.imageSection}>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.previewImage} />
        ) : (
          <View style={styles.imagePlaceholder}>
            <ImageIcon size={48} color={Colors.text.secondary} />
            <Text style={styles.placeholderText}>{t('farmer.imagePlaceholder')}</Text>
          </View>
        )}
        <View style={styles.imageButtonsRow}>
          <TouchableOpacity style={styles.imgBtn} onPress={handleTakePhoto} accessibilityLabel={t('accessibility.camera_btn')} accessibilityRole="button">
            <Camera size={20} color={Colors.primary} />
            <Text style={styles.imgBtnText}>{t('farmer.takePhoto')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.imgBtn} onPress={handlePickImage} accessibilityLabel={t('accessibility.gallery_btn')} accessibilityRole="button">
            <ImageIcon size={20} color={Colors.primary} />
            <Text style={styles.imgBtnText}>{t('farmer.gallery')}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.formContainer}>
        <Text style={styles.label}>{t('farmer.productName')}</Text>
        <TextInput style={styles.input} value={name} onChangeText={setName} placeholder={t('farmer.productName')} />

        <View style={styles.row}>
          <View style={[styles.col, { flex: 1.2 }]}>
            <Text style={styles.label}>{t('farmer.price')} (₹)</Text>
            <TextInput style={styles.input} value={price} onChangeText={setPrice} keyboardType="numeric" placeholder="0" />
          </View>
          <View style={[styles.col, { flex: 1.2 }]}>
            <Text style={styles.label}>{t('farmer.quantity')}</Text>
            <TextInput style={styles.input} value={quantity} onChangeText={setQuantity} keyboardType="numeric" placeholder="0" />
          </View>
          <View style={[styles.col, { flex: 1.3 }]}>
            <Text style={styles.label}>{t('farmer.unit')}</Text>
            <View style={styles.pickerContainer}>
              <Picker
                selectedValue={unit}
                onValueChange={setUnit}
                style={styles.picker}
                dropdownIconColor={Colors.text.primary}
              >
                {UNITS.map(u => (
                  <Picker.Item
                    key={u}
                    label={t(`farmer.units.${u}`, { defaultValue: u })}
                    value={u}
                    color={Colors.text.primary}
                    style={{ color: Colors.text.primary }}
                  />
                ))}
              </Picker>
            </View>
          </View>
        </View>

        <Text style={styles.label}>{t('farmer.category')}</Text>
        <View style={styles.pickerContainer}>
          <Picker
            selectedValue={category}
            onValueChange={setCategory}
            style={styles.picker}
            dropdownIconColor={Colors.text.primary}
          >
            {CATEGORIES.map(c => (
              <Picker.Item
                key={c}
                label={t(`buyer.categories.${c}`, { defaultValue: c })}
                value={c}
                color={Colors.text.primary}
                style={{ color: Colors.text.primary }}
              />
            ))}
          </Picker>
        </View>

        <Text style={styles.label}>{t('farmer.location')}</Text>
        <View style={styles.locationInputContainer}>
          <TextInput style={[styles.input, { flex: 1, marginBottom: 0 }]} value={locationStr} onChangeText={setLocationStr} placeholder={t('farmer.location')} />
          <TouchableOpacity style={styles.gpsBtn} onPress={handleDetectLocation} accessibilityLabel={t('accessibility.use_current_location', { defaultValue: 'Use current GPS location button' })} accessibilityRole="button">
            <MapPin color="#fff" size={20} />
          </TouchableOpacity>
        </View>

        <Text style={styles.label}>{t('farmer.contactPhone')}</Text>
        <TextInput style={styles.input} value={farmerPhone} onChangeText={setFarmerPhone} keyboardType="phone-pad" />

        <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={isSubmitting} accessibilityRole="button">
          {isSubmitting ? <ActivityIndicator color="#fff" /> : (
            <>
              <Check color="#fff" size={24} />
              <Text style={styles.submitText}>{isEdit ? t('farmer.updateProduct') : t('farmer.addProduct')}</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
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
  imageSection: {
    padding: 24,
    backgroundColor: Colors.card,
  },
  previewImage: {
    width: '100%',
    height: 220,
    borderRadius: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  imagePlaceholder: {
    width: '100%',
    height: 220,
    backgroundColor: Colors.background,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: Colors.border,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  placeholderText: {
    marginTop: 8,
    color: Colors.text.secondary,
    fontSize: 16,
  },
  imageButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
  },
  imgBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Colors.primary + '15',
    gap: 8,
  },
  imgBtnText: {
    color: Colors.primary,
    fontWeight: '600',
  },
  formContainer: {
    padding: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text.primary,
    marginBottom: 8,
    marginStart: 4,
  },
  input: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 52,
    fontSize: 16,
    color: Colors.text.primary,
    marginBottom: 20,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  col: {},
  pickerContainer: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 16,
    height: 52,
    marginBottom: 20,
    justifyContent: 'center',
  },
  picker: {
    height: 48,
    color: Colors.text.primary,
  },
  locationInputContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  gpsBtn: {
    width: 52,
    height: 52,
    backgroundColor: Colors.primary,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 56,
    borderRadius: 12,
    marginTop: 20,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  submitText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  }
});

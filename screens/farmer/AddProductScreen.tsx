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

const CATEGORIES = ['Vegetables', 'Grains', 'Fruits', 'Spices', 'Other'];
const UNITS = ['kg', 'quintal', 'dozen', 'piece'];

export const AddProductScreen = ({ navigation, route }: any) => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const isEdit = route.params?.product != null;
  const product = route.params?.product;

  const [name, setName] = useState(isEdit ? product.name : '');
  const [price, setPrice] = useState(isEdit ? String(product.price) : '');
  const [quantity, setQuantity] = useState(isEdit ? String(product.quantity) : '');
  const [unit, setUnit] = useState(isEdit ? product.unit : 'kg');
  const [category, setCategory] = useState(isEdit ? product.category : 'Vegetables');
  const [locationStr, setLocationStr] = useState(isEdit ? product.location : '');
  const [farmerPhone, setFarmerPhone] = useState(isEdit ? product.farmerPhone : (user?.phoneNumber || '9876543210'));
  const [imageUri, setImageUri] = useState<string | null>(isEdit ? product.imageUrl : null);
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const handlePickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 1,
    });
    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
    }
  };

  const handleTakeImage = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(t('permissions.camera_needed'), t('permissions.camera_desc'));
      return;
    }
    let result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 1,
    });
    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
    }
  };

  const handleGetLocation = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(t('permissions.location_needed'), t('permissions.location_desc'));
      return;
    }
    const loc = await Location.getCurrentPositionAsync({});
    const geocode = await Location.reverseGeocodeAsync({
      latitude: loc.coords.latitude,
      longitude: loc.coords.longitude
    });
    if (geocode.length > 0) {
      setLocationStr(`${geocode[0].city || geocode[0].district}, ${geocode[0].region}`);
    }
  };

  const handleSubmit = async () => {
    if (!user) {
      Alert.alert(t('common.error'), t('validation.sign_in_required', { defaultValue: 'Session expired. Please sign in again.' }));
      return;
    }
    if (!name || !price || !quantity || !locationStr) {
      Alert.alert(t('common.error'), t('validation.fill_required'));
      return;
    }
    setIsSubmitting(true);
    try {
      const payload = {
        ...(isEdit ? { id: product.id } : {}),
        name,
        price: Number(price),
        quantity: Number(quantity),
        unit,
        category,
        location: locationStr,
        farmerPhone,
        farmerId: user.id,
        imageUrl: imageUri || 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=400'
      };
      
      await api.submitProduct(payload);

      // Fire-and-forget: notify all buyers about new produce (doesn't block the UI)
      if (!isEdit) {
        sendProductNotificationToBuyers({
          name,
          location: locationStr,
          category,
          price: Number(price),
          unit,
        });
      }
      
      Alert.alert(t('common.success'), t(isEdit ? 'validation.product_updated' : 'validation.product_added'), [
        { text: t('common.ok'), onPress: () => navigation.goBack() }
      ]);
    } catch (err) {
      Alert.alert(t('common.error'), t('validation.save_error'));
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
          <TouchableOpacity style={styles.imgBtn} onPress={handleTakeImage} accessibilityLabel={t('accessibility.camera_btn')} accessibilityRole="button">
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
          <View style={[styles.col, { flex: 1.5 }]}>
            <Text style={styles.label}>{t('farmer.price')} (₹)</Text>
            <TextInput style={styles.input} value={price} onChangeText={setPrice} keyboardType="numeric" placeholder="0" />
          </View>
          <View style={[styles.col, { flex: 1.5 }]}>
            <Text style={styles.label}>{t('farmer.quantity')}</Text>
            <TextInput style={styles.input} value={quantity} onChangeText={setQuantity} keyboardType="numeric" placeholder="0" />
          </View>
          <View style={[styles.col, { flex: 1 }]}>
            <Text style={styles.label}>{t('farmer.unit')}</Text>
            <View style={styles.pickerContainer}>
              <Picker selectedValue={unit} onValueChange={setUnit} style={styles.picker}>
                {UNITS.map(u => (
                  <Picker.Item key={u} label={t(`farmer.units.${u}`, { defaultValue: u })} value={u} />
                ))}
              </Picker>
            </View>
          </View>
        </View>

        <Text style={styles.label}>{t('farmer.category')}</Text>
        <View style={styles.pickerContainer}>
          <Picker selectedValue={category} onValueChange={setCategory} style={styles.picker}>
            {CATEGORIES.map(c => (
              <Picker.Item key={c} label={t(`buyer.categories.${c}`, { defaultValue: c })} value={c} />
            ))}
          </Picker>
        </View>

        <Text style={styles.label}>{t('farmer.location')}</Text>
        <View style={styles.locationInputContainer}>
          <TextInput style={[styles.input, { flex: 1, marginBottom: 0 }]} value={locationStr} onChangeText={setLocationStr} placeholder={t('farmer.location')} />
          <TouchableOpacity style={styles.gpsBtn} onPress={handleGetLocation} accessibilityLabel={t('accessibility.use_current_location', { defaultValue: 'Use current GPS location button' })} accessibilityRole="button">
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

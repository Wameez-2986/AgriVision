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

const CATEGORIES = ['Vegetables', 'Grains', 'Fruits', 'Spices', 'Other'];
const UNITS = ['kg', 'quintal', 'dozen', 'piece'];

export const AddProductScreen = ({ navigation, route }: any) => {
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
      Alert.alert('Permission needed', 'Camera permission is required to take photos');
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
      Alert.alert('Permission needed', 'Location permission is required');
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
    if (!name || !price || !quantity || !locationStr) {
      Alert.alert('Error', 'Please fill all required fields');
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
        farmerId: user?.id,
        imageUrl: imageUri || 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=400'
      };
      
      await api.submitProduct(payload);
      
      Alert.alert('Success', `Product ${isEdit ? 'updated' : 'added'} successfully!`, [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (err) {
      Alert.alert('Error', 'Failed to save product');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topNav}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <ArrowLeft size={24} color={Colors.text.primary} />
        </TouchableOpacity>
        <Text style={styles.navTitle}>{isEdit ? 'Edit Product' : 'Add New Product'}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 140 }}>
      <View style={styles.imageSection}>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.previewImage} />
        ) : (
          <View style={styles.imagePlaceholder}>
            <ImageIcon size={48} color={Colors.text.secondary} />
            <Text style={styles.placeholderText}>No Image Selected</Text>
          </View>
        )}
        <View style={styles.imageButtonsRow}>
          <TouchableOpacity style={styles.imgBtn} onPress={handleTakeImage}>
            <Camera size={20} color={Colors.primary} />
            <Text style={styles.imgBtnText}>Take Photo</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.imgBtn} onPress={handlePickImage}>
            <ImageIcon size={20} color={Colors.primary} />
            <Text style={styles.imgBtnText}>Gallery</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.formContainer}>
        <Text style={styles.label}>Product Name</Text>
        <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="e.g. Fresh Tomatoes" />

        <View style={styles.row}>
          <View style={[styles.col, { flex: 1.5 }]}>
            <Text style={styles.label}>Price (₹)</Text>
            <TextInput style={styles.input} value={price} onChangeText={setPrice} keyboardType="numeric" placeholder="0" />
          </View>
          <View style={[styles.col, { flex: 1.5 }]}>
            <Text style={styles.label}>Quantity</Text>
            <TextInput style={styles.input} value={quantity} onChangeText={setQuantity} keyboardType="numeric" placeholder="0" />
          </View>
          <View style={[styles.col, { flex: 1 }]}>
            <Text style={styles.label}>Unit</Text>
            <View style={styles.pickerContainer}>
              <Picker selectedValue={unit} onValueChange={setUnit} style={styles.picker}>
                {UNITS.map(u => <Picker.Item key={u} label={u} value={u} />)}
              </Picker>
            </View>
          </View>
        </View>

        <Text style={styles.label}>Category</Text>
        <View style={styles.pickerContainer}>
          <Picker selectedValue={category} onValueChange={setCategory} style={styles.picker}>
            {CATEGORIES.map(c => <Picker.Item key={c} label={c} value={c} />)}
          </Picker>
        </View>

        <Text style={styles.label}>Location</Text>
        <View style={styles.locationInputContainer}>
          <TextInput style={[styles.input, { flex: 1, marginBottom: 0 }]} value={locationStr} onChangeText={setLocationStr} placeholder="Farm location" />
          <TouchableOpacity style={styles.gpsBtn} onPress={handleGetLocation}>
            <MapPin color="#fff" size={20} />
          </TouchableOpacity>
        </View>

        <Text style={styles.label}>Contact Phone</Text>
        <TextInput style={styles.input} value={farmerPhone} onChangeText={setFarmerPhone} keyboardType="phone-pad" />

        <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} disabled={isSubmitting}>
          {isSubmitting ? <ActivityIndicator color="#fff" /> : (
            <>
              <Check color="#fff" size={24} />
              <Text style={styles.submitText}>{isEdit ? 'Update Product' : 'Add Product'}</Text>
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
    marginLeft: 4,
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

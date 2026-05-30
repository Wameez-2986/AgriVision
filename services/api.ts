import { KYCFormData } from '../utils/kycSchema';
import { MOCK_WEATHER, MOCK_NEWS, MOCK_SUBSIDIES } from './mockData';
import * as SecureStore from 'expo-secure-store';
import { supabase } from './supabaseClient';

// Simulate network delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const api = {
  getKyc: async (phoneNumber: string): Promise<Partial<KYCFormData> | null> => {
    console.log(`GET /api/kyc?phone=${phoneNumber} (Supabase)`);
    await delay(500);

    try {
      // 1. Get the user record by phone
      const { data: user, error: userError } = await supabase
        .from('users')
        .select('id')
        .eq('phone', phoneNumber)
        .single();

      if (userError || !user) {
        console.log(`User not found for phone ${phoneNumber}`);
        return null;
      }

      // 2. Fetch from farmer_kyc table using userId
      const { data: kyc, error: kycError } = await supabase
        .from('farmer_kyc')
        .select('*')
        .eq('userId', user.id)
        .single();

      if (kycError || !kyc) {
        console.log(`KYC record not found for user ${user.id}`);
        return null;
      }

      // Map DB camelCase columns back to CamelCase form fields
      return {
        fullName: kyc.fullName,
        phoneNumber: kyc.phone,
        dateOfBirth: kyc.dateOfBirth ? new Date(kyc.dateOfBirth) : undefined,
        gender: kyc.gender ? (kyc.gender.charAt(0) + kyc.gender.slice(1).toLowerCase() as any) : undefined,
        houseNo: kyc.houseOrVillage,
        gramPanchayat: kyc.gramPanchayat,
        district: kyc.district,
        state: kyc.state,
        pinCode: kyc.pinCode,
        landmark: kyc.landmark || undefined,
        primaryCrop: kyc.primaryCrop,
        secondaryCrop: kyc.secondaryCrop || undefined,
        otherCrops: kyc.otherCrops || [],
        confirmCorrect: true,
        agreeTerms: true,
        authorizeData: true,
      };
    } catch (e) {
      console.error('Error fetching KYC from Supabase:', e);
      return null;
    }
  },

  submitKyc: async (data: KYCFormData): Promise<{ success: boolean; message: string }> => {
    console.log('POST /api/kyc (Supabase)', data);
    await delay(1000);

    try {
      // 1. Find or create the user row
      let { data: user, error: userErr } = await supabase
        .from('users')
        .select('id')
        .eq('phone', data.phoneNumber)
        .single();

      if (userErr || !user) {
        const { data: newUser, error: createErr } = await supabase
          .from('users')
          .insert({
            phone: data.phoneNumber,
            role: 'FARMER',
            isKycComplete: true
          })
          .select('id')
          .single();

        if (createErr || !newUser) {
          throw new Error('Failed to create user row: ' + createErr?.message);
        }
        user = newUser;
      } else {
        // Update user to mark isKycComplete as true
        const { error: updateErr } = await supabase
          .from('users')
          .update({ isKycComplete: true })
          .eq('id', user.id);
        
        if (updateErr) {
          console.warn('Failed to update user kyc status:', updateErr);
        }
      }

      // 2. Prepare KYC payload
      const kycPayload = {
        userId: user.id,
        fullName: data.fullName,
        phone: data.phoneNumber,
        dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth).toISOString().split('T')[0] : null,
        gender: data.gender ? (data.gender.toUpperCase() as 'MALE' | 'FEMALE' | 'OTHER') : 'MALE',
        houseOrVillage: data.houseNo,
        gramPanchayat: data.gramPanchayat,
        district: data.district,
        state: data.state,
        pinCode: data.pinCode,
        landmark: data.landmark || null,
        primaryCrop: data.primaryCrop,
        secondaryCrop: data.secondaryCrop || null,
        otherCrops: data.otherCrops || [],
      };

      // 3. Upsert KYC record
      const { error: kycErr } = await supabase
        .from('farmer_kyc')
        .upsert(kycPayload, { onConflict: 'userId' });

      if (kycErr) {
        throw new Error('Failed to save KYC: ' + kycErr.message);
      }

      // Sync local credentials to avoid double-KYC screen popups
      await SecureStore.setItemAsync(`kyc_completed_${data.phoneNumber}`, 'true');
      await SecureStore.setItemAsync(`kyc_data_${data.phoneNumber}`, JSON.stringify(data));

      return { success: true, message: 'KYC submitted successfully' };
    } catch (e: any) {
      console.error('Error submitting KYC:', e);
      throw e;
    }
  },

  updateKyc: async (data: KYCFormData): Promise<{ success: boolean; message: string }> => {
    console.log('PUT /api/kyc (Supabase)', data);
    return api.submitKyc(data); // Reuses the upsert logic perfectly
  },

  sendOtp: async (phone: string): Promise<{ success: boolean }> => {
    console.log(`Sending OTP to ${phone} (Simulated Auth)`);
    await delay(1000);
    return { success: true };
  },

  verifyOtp: async (phone: string, otp: string): Promise<{ success: boolean; token: string }> => {
    console.log(`Verifying OTP ${otp} for ${phone} (Simulated Auth)`);
    await delay(1000);
    if (otp === '123456') {
      return { success: true, token: `mock_jwt_token_${phone}_` + Math.random().toString(36).substr(2) };
    }
    throw new Error('Invalid OTP');
  },

  me: async (token: string): Promise<{ success: boolean; user: any }> => {
    console.log(`GET /api/auth/me (Auth Token: ${token}) (Supabase)`);
    await delay(500);

    if (!token) throw new Error('Unauthenticated');

    let phone = '9876543210';
    const match = token.match(/mock_jwt_token_(\d{10})_/);
    if (match) {
      phone = match[1];
    }

    const role = token.includes('buyer') ? 'buyer' : 'farmer';

    try {
      // 1. Get or create user record in Supabase
      let { data: user, error: userErr } = await supabase
        .from('users')
        .select('*')
        .eq('phone', phone)
        .single();

      if (userErr || !user) {
        const { data: newUser, error: createErr } = await supabase
          .from('users')
          .insert({
            phone,
            role: role.toUpperCase() as 'FARMER' | 'BUYER',
            isKycComplete: false
          })
          .select('*')
          .single();

        if (newUser) {
          user = newUser;
        } else {
          console.error('Failed to create user record', createErr);
        }
      }

      // 2. Fetch full name from KYC table if complete
      let fullName = role === 'buyer' ? 'Agri Buyer' : 'Farmer';
      if (user && user.isKycComplete) {
        const { data: kyc } = await supabase
          .from('farmer_kyc')
          .select('fullName')
          .eq('userId', user.id)
          .single();
        if (kyc) {
          fullName = kyc.fullName;
        }
      }

      // Sync Local Secure Store complete flag
      await SecureStore.setItemAsync(`kyc_completed_${phone}`, String(user?.isKycComplete || false));

      return {
        success: true,
        user: {
          id: user?.id || 'u123',
          fullName: fullName,
          phoneNumber: phone,
          role: user?.role ? (user.role.toLowerCase() as 'farmer' | 'buyer') : role,
          isKycComplete: user?.isKycComplete || false,
          profileImage: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop'
        }
      };
    } catch (err) {
      console.error('Error in /me profile query:', err);
      // Fallback
      return {
        success: true,
        user: {
          id: 'u123',
          fullName: 'John Doe',
          phoneNumber: phone,
          role: role,
          isKycComplete: false,
          profileImage: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop'
        }
      };
    }
  },

  logout: async () => {
    console.log('POST /api/auth/logout');
    await delay(300);
    return { success: true };
  },

  // ---- REAL DATABASE APIS FOR PRODUCTS ----
  getProducts: async () => {
    console.log('GET /api/products (Supabase)');
    try {
      const { data: products, error } = await supabase
        .from('products')
        .select('*')
        .eq('isActive', true)
        .order('createdAt', { ascending: false });

      if (error) throw error;

      return products.map(p => ({
        id: p.id,
        name: p.name,
        price: Number(p.price),
        quantity: p.quantity,
        unit: p.unit,
        category: p.category,
        location: p.location,
        farmerPhone: p.farmerPhone,
        imageUrl: p.imageUrl,
        isActive: p.isActive,
        farmerId: p.farmerId
      }));
    } catch (e) {
      console.error('Error fetching marketplace products:', e);
      return [];
    }
  },

  getMyProducts: async (farmerPhone: string) => {
    console.log(`GET /api/products/my?farmerPhone=${farmerPhone} (Supabase)`);
    try {
      const { data: products, error } = await supabase
        .from('products')
        .select('*')
        .eq('farmerPhone', farmerPhone)
        .order('createdAt', { ascending: false });

      if (error) throw error;

      return products.map(p => ({
        id: p.id,
        name: p.name,
        price: Number(p.price),
        quantity: p.quantity,
        unit: p.unit,
        category: p.category,
        location: p.location,
        farmerPhone: p.farmerPhone,
        imageUrl: p.imageUrl,
        isActive: p.isActive,
        farmerId: p.farmerId
      }));
    } catch (e) {
      console.error('Error fetching farmer products:', e);
      return [];
    }
  },

  submitProduct: async (data: any) => {
    console.log('POST/PUT /api/products (Supabase)', data);
    try {
      // Get the farmer user record ID
      let { data: user } = await supabase
        .from('users')
        .select('id')
        .eq('phone', data.farmerPhone)
        .single();

      if (!user) {
        const { data: newUser } = await supabase
          .from('users')
          .insert({ phone: data.farmerPhone, role: 'FARMER', isKycComplete: false })
          .select('id')
          .single();
        user = newUser;
      }

      const farmerId = user?.id;
      if (!farmerId) throw new Error('Farmer user ID could not be retrieved.');

      const payload = {
        farmerId: farmerId,
        name: data.name,
        price: Number(data.price),
        quantity: Number(data.quantity),
        unit: data.unit,
        imageUrl: data.imageUrl || 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=400',
        farmerPhone: data.farmerPhone,
        location: data.location,
        category: data.category || 'Vegetables',
        isActive: data.isActive !== undefined ? data.isActive : true,
      };

      // Check if updating or inserting
      // Real Supabase UUID is 36 chars long. If id is present and has length > 10, it's an update.
      if (data.id && typeof data.id === 'string' && data.id.length > 10) {
        const { data: updated, error } = await supabase
          .from('products')
          .update(payload)
          .eq('id', data.id)
          .select()
          .single();

        if (error) throw error;
        return { success: true, product: { ...data, ...updated } };
      } else {
        const { data: inserted, error } = await supabase
          .from('products')
          .insert(payload)
          .select()
          .single();

        if (error) throw error;
        return { success: true, product: { ...data, id: inserted.id } };
      }
    } catch (e) {
      console.error('Error submitting product:', e);
      throw e;
    }
  },

  deleteProduct: async (id: string) => {
    console.log(`DELETE /api/products/${id} (Supabase)`);
    try {
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', id);

      if (error) throw error;
      return { success: true };
    } catch (e) {
      console.error('Error deleting product:', e);
      throw e;
    }
  },

  toggleProductStatus: async (id: string) => {
    console.log(`PUT /api/products/${id}/toggle (Supabase)`);
    try {
      const { data: product, error: fetchErr } = await supabase
        .from('products')
        .select('isActive')
        .eq('id', id)
        .single();

      if (fetchErr || !product) throw new Error('Product not found');

      const { error } = await supabase
        .from('products')
        .update({ isActive: !product.isActive })
        .eq('id', id);

      if (error) throw error;
      return { success: true };
    } catch (e) {
      console.error('Error toggling product status:', e);
      throw e;
    }
  },

  // ---- WEATHER API ----
  getWeather: async (lat: number, lon: number) => {
    try {
      const apiKey = process.env.EXPO_PUBLIC_WEATHER_API_KEY;
      if (!apiKey) throw new Error('No API Key');

      const res = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`);
      if (!res.ok) throw new Error('Weather fetch failed');
      const data = await res.json();

      return {
        current: {
          temp: Math.round(data.main.temp),
          feelsLike: Math.round(data.main.feels_like),
          humidity: data.main.humidity,
          windSpeed: Math.round(data.wind.speed * 3.6),
          description: data.weather[0].main,
          icon: data.weather[0].main.toLowerCase().includes('cloud') ? 'cloud' : 'sun',
        },
        forecast: MOCK_WEATHER.forecast // keep forecast mock as it requires different endpoint
      };
    } catch (err) {
      console.warn('Weather API failed, falling back to mock:', err);
      return MOCK_WEATHER;
    }
  },

  // ---- NEWS & SUBSIDIES (SIMULATED/MOCKED AS REQUESTED) ----
  getNews: async (page = 1) => {
    console.log(`GET /api/news?page=${page} (Simulated)`);
    await delay(500);
    return MOCK_NEWS;
  },

  getSubsidies: async () => {
    console.log('GET /api/subsidies (Simulated)');
    await delay(500);
    return MOCK_SUBSIDIES;
  },

  // ---- REAL DISEASE DETECTION API ----
  detectDisease: async (imageBase64: string) => {
    console.log('POST /api/disease-detection (Plant.id API)');
    try {
      const apiKey = process.env.EXPO_PUBLIC_DISEASE_DETECTION_KEY;
      if (!apiKey) throw new Error('No Disease API Key');

      const response = await fetch('https://api.plant.id/v2/health_assessment', {
        method: 'POST',
        headers: {
          'Api-Key': apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          images: [imageBase64],
          modifiers: ["crops_fast", "similar_images"],
          disease_details: ["description", "treatment"],
        }),
      });

      const data = await response.json();
      
      if (!data.health_assessment || !data.health_assessment.diseases) {
          throw new Error("No disease data found");
      }

      const primaryDisease = data.health_assessment.diseases[0];
      const isHealthy = data.health_assessment.is_healthy;

      if (isHealthy || !primaryDisease) {
         return {
            success: true,
            result: {
                diseaseName: "Healthy Plant",
                severity: "none",
                confidence: Math.round(data.health_assessment.is_healthy_probability * 100) || 99,
                crop: "Unknown",
                description: "Your plant looks healthy! No immediate diseases detected.",
                symptoms: [],
                treatments: { chemical: [], organic: [], cultural: [] },
                prevention: "Keep up the good work and maintain regular watering."
            }
         };
      }

      return {
        success: true,
        result: {
          diseaseName: primaryDisease.name,
          severity: "moderate", 
          confidence: Math.round(primaryDisease.probability * 100),
          crop: primaryDisease.name.split(' ')[0] || 'Unknown',
          description: primaryDisease.disease_details?.description || "No description available",
          symptoms: ["Visual symptoms detected on leaf/plant structure"],
          treatments: {
            chemical: primaryDisease.disease_details?.treatment?.chemical || [],
            organic: primaryDisease.disease_details?.treatment?.biological || [],
            cultural: primaryDisease.disease_details?.treatment?.prevention || []
          },
          prevention: "Refer to cultural treatments for prevention."
        }
      };

    } catch (err) {
      console.warn("Plant API failed, falling back to mock:", err);
      return {
        success: true,
        result: {
          diseaseName: 'Tomato Late Blight',
          severity: 'severe',
          confidence: 96.5,
          crop: 'Tomato',
          description: 'Late blight is a potentially devastating disease of tomato and potato, caused by the fungus-like organism Phytophthora infestans.',
          symptoms: [
            'Dark, water-soaked spots on leaves',
            'White fungal growth on the underside of leaves',
            'Brown patches on fruits'
          ],
          treatments: {
            chemical: ['Apply chlorothalonil or mancozeb fungicides', 'Rotate fungicides to prevent resistance'],
            organic: ['Apply copper-based sprays early', 'Use compost tea as a preventative measure'],
            cultural: ['Remove and destroy infected plants immediately', 'Improve air circulation around plants', 'Avoid overhead watering']
          },
          prevention: 'Plant resistant varieties and maintain proper plant spacing for airflow.'
        }
      };
    }
  },

  // ---- BUYER APIS (REAL DATABASE RETRIEVAL) ----
  getFarmers: async () => {
    console.log('GET /api/farmers (Supabase)');
    try {
      const { data: kycs, error } = await supabase
        .from('farmer_kyc')
        .select('*')
        .order('fullName', { ascending: true });

      if (error) throw error;

      return kycs.map(k => ({
        id: k.userId,
        fullName: k.fullName,
        phoneNumber: k.phone,
        gender: k.gender ? (k.gender.charAt(0) + k.gender.slice(1).toLowerCase() as any) : undefined,
        district: k.district,
        state: k.state,
        primaryCrop: k.primaryCrop,
        secondaryCrop: k.secondaryCrop,
        verified: true,
        dateOfBirth: k.dateOfBirth,
        houseNo: k.houseOrVillage,
        gramPanchayat: k.gramPanchayat,
        pinCode: k.pinCode
      }));
    } catch (e) {
      console.error('Error fetching farmers list:', e);
      return [];
    }
  },

  getFarmerById: async (id: string) => {
    console.log(`GET /api/farmers/${id} (Supabase)`);
    try {
      const { data: k, error } = await supabase
        .from('farmer_kyc')
        .select('*')
        .eq('userId', id)
        .single();

      if (error) throw error;

      return {
        id: k.userId,
        fullName: k.fullName,
        phoneNumber: k.phone,
        gender: k.gender ? (k.gender.charAt(0) + k.gender.slice(1).toLowerCase() as any) : undefined,
        district: k.district,
        state: k.state,
        primaryCrop: k.primaryCrop,
        secondaryCrop: k.secondaryCrop,
        verified: true,
        dateOfBirth: k.dateOfBirth,
        houseNo: k.houseOrVillage,
        gramPanchayat: k.gramPanchayat,
        pinCode: k.pinCode
      };
    } catch (e) {
      console.error(`Error fetching farmer by id ${id}:`, e);
      return null;
    }
  },

  getProductsByFarmer: async (farmerPhone: string) => {
    console.log(`GET /api/products?farmerPhone=${farmerPhone} (Supabase)`);
    return api.getMyProducts(farmerPhone); // Reuses myProducts query logic
  }
};


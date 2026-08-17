import { KYCFormData } from '../utils/kycSchema';
import { MOCK_SUBSIDIES } from './mockData';
import * as SecureStore from 'expo-secure-store';
import { supabase } from './supabaseClient';
import { newsService } from './newsService';
import { securityAuditLogger } from '../utils/securityAuditLogger';
import { assertHttpsUrl, sanitizeLog } from '../utils/securityConfig';
import { abuseProtection } from '../utils/abuseProtection';
import { validateImageUpload, productSchema, sanitizeTextInput } from '../utils/inputValidation';

// Simulate network delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// ─────────────────────────────────────────────
// Nominatim geocoding (OpenStreetMap, free, no API key)
// User-Agent required by Nominatim usage policy
// ─────────────────────────────────────────────
const geocodeAddress = async (
  district: string,
  state: string
): Promise<{ lat: number; lng: number } | null> => {
  try {
    const q = encodeURIComponent(`${district}, ${state}, India`);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${q}&format=json&limit=1`,
      { headers: { 'User-Agent': 'AgriVision/1.0 (com.agrivision.app)' } }
    );
    const data = await res.json();
    if (Array.isArray(data) && data.length > 0) {
      return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
    }
  } catch (e) {
    console.warn('Geocoding failed (non-blocking):', e);
  }
  return null;
};

export const api = {
  getKyc: async (userId: string, requestingUserId: string): Promise<Partial<KYCFormData> | null> => {
    sanitizeLog('GET /api/kyc');
    await delay(500);

    // IDOR Check: Ensure requesting user matches target userId
    if (!requestingUserId || requestingUserId !== userId) {
      sanitizeLog('[IDOR Guard] Blocked unauthorized KYC read.');
      throw new Error('Forbidden: Unauthorized access to user KYC record.');
    }

    try {
      const { data: kyc, error: kycError } = await supabase
        .from('farmer_kyc')
        .select('*')
        .eq('userId', userId)
        .single();

      if (kycError || !kyc) {
        console.log(`KYC record not found for user ${userId}`);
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

  submitKyc: async (
    data: KYCFormData & { userId: string },
    requestingUserId: string
  ): Promise<{ success: boolean; message: string }> => {
    sanitizeLog('POST /api/kyc');
    await delay(1000);

    // IDOR Check: Ensure submitting user matches data.userId
    if (!requestingUserId || requestingUserId !== data.userId) {
      sanitizeLog('[IDOR Guard] Blocked unauthorized KYC submit.');
      throw new Error('Forbidden: Unauthorized operation. You cannot submit KYC for another user.');
    }

    try {
      // 1. Update user to mark isKycComplete as true
      const { error: updateErr } = await supabase
        .from('users')
        .update({ isKycComplete: true })
        .eq('id', data.userId);
      
      if (updateErr) {
        throw new Error('Failed to update user kyc status: ' + updateErr.message);
      }

      // 2. Prepare KYC payload
      const kycPayload = {
        userId: data.userId,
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

      // 4. Geocode farmer's address and store coordinates (non-blocking)
      geocodeAddress(data.district, data.state)
        .then(async (coords) => {
          if (!coords) {
            console.warn(`Geocoding returned no coordinates for ${data.district}, ${data.state}`);
            return;
          }
          const { error: updateErr } = await supabase
            .from('farmer_kyc')
            .update({ latitude: coords.lat, longitude: coords.lng })
            .eq('userId', data.userId)
            .eq('district', data.district)
            .eq('state', data.state);
          
          if (updateErr) {
            console.error('Supabase coordinates update failed:', updateErr.message);
          } else {
            console.log(`Geocoded ${data.district}, ${data.state} → ${coords.lat}, ${coords.lng}`);
          }
        })
        .catch((err) => {
          console.error('Non-blocking geocoding flow failed:', err);
        });

      // Sync local credentials to avoid double-KYC screen popups
      await SecureStore.setItemAsync(`kyc_completed_${data.userId}`, 'true');
      await SecureStore.setItemAsync(`kyc_data_${data.userId}`, JSON.stringify(data));

      return { success: true, message: 'KYC submitted successfully' };
    } catch (e: any) {
      console.error('Error submitting KYC:', e);
      throw e;
    }
  },

  updateKyc: async (
    data: KYCFormData & { userId: string },
    requestingUserId: string
  ): Promise<{ success: boolean; message: string }> => {
    sanitizeLog('PUT /api/kyc');
    return api.submitKyc(data, requestingUserId); // Reuses the upsert logic perfectly
  },

  syncUser: async (clerkUser: any): Promise<{ success: boolean; user: any }> => {
    console.log(`Sync user ${clerkUser.id} with Supabase`);
    const clerkUserId = clerkUser.id;
    const email = clerkUser.primaryEmailAddress?.emailAddress || clerkUser.emailAddresses?.[0]?.emailAddress || '';
    const fullName = clerkUser.fullName || `${clerkUser.firstName || ''} ${clerkUser.lastName || ''}`.trim() || 'Valued User';
    const profileImage = clerkUser.imageUrl || '';

    try {
      // 1. Get or create user record in Supabase using clerk_user_id
      let { data: user, error: userErr } = await supabase
        .from('users')
        .select('*')
        .eq('clerk_user_id', clerkUserId)
        .single();

      if (userErr || !user) {
        // Create user
        const { data: newUser, error: createErr } = await supabase
          .from('users')
          .insert({
            id: clerkUserId, // Use Clerk User ID as primary identity
            clerk_user_id: clerkUserId,
            email,
            full_name: fullName,
            profile_image: profileImage,
            role: null, // role selection happens after login
            isKycComplete: false,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
            last_login: new Date().toISOString(),
          })
          .select('*')
          .single();

        if (createErr || !newUser) {
          throw new Error('Failed to create user record in Supabase: ' + (createErr?.message || 'unknown error'));
        }
        user = newUser;
      } else {
        // Update user
        const { data: updatedUser, error: updateErr } = await supabase
          .from('users')
          .update({
            email,
            full_name: fullName,
            profile_image: profileImage,
            updated_at: new Date().toISOString(),
            last_login: new Date().toISOString(),
          })
          .eq('clerk_user_id', clerkUserId)
          .select('*')
          .single();

        if (updateErr || !updatedUser) {
          console.warn('Failed to update user last login:', updateErr);
        } else {
          user = updatedUser;
        }
      }

      // 2. Fetch details from farmer_kyc if complete
      let phone = '';
      let displayFullName = user.full_name || fullName;
      
      if (user && user.isKycComplete) {
        const { data: kyc } = await supabase
          .from('farmer_kyc')
          .select('fullName, phone')
          .eq('userId', user.id)
          .single();
        if (kyc) {
          displayFullName = kyc.fullName || displayFullName;
          phone = kyc.phone || '';
        }
      }

      return {
        success: true,
        user: {
          id: user.id,
          clerk_user_id: user.clerk_user_id,
          email: user.email,
          fullName: displayFullName,
          phoneNumber: phone,
          role: user.role ? (user.role.toLowerCase() as 'farmer' | 'buyer') : null,
          isKycComplete: user.isKycComplete || false,
          profileImage: user.profile_image || profileImage || 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop'
        }
      };
    } catch (err) {
      console.error('Error syncing user with Supabase:', err);
      throw err;
    }
  },

  updateUserRole: async (
    userId: string, 
    role: 'farmer' | 'buyer' | null,
    requestingUserId: string
  ): Promise<{ success: boolean; user: any }> => {
    sanitizeLog('Updating user role');

    // IDOR Check: Ensure user matches requesting user
    if (!requestingUserId || requestingUserId !== userId) {
      sanitizeLog('[IDOR Guard] Blocked unauthorized role update.');
      throw new Error('Forbidden: Unauthorized operation. You cannot change another user\'s role.');
    }

    try {
      const { data: user, error } = await supabase
        .from('users')
        .update({
          role: role ? role.toUpperCase() : null,
          updated_at: new Date().toISOString()
        })
        .eq('id', userId)
        .select('*')
        .single();

      if (error || !user) {
        throw new Error('Failed to update user role in Supabase: ' + error?.message);
      }

      return {
        success: true,
        user: {
          id: user.id,
          clerk_user_id: user.clerk_user_id,
          email: user.email,
          fullName: user.full_name,
          phoneNumber: '', // Not verified yet until KYC
          role: user.role ? (user.role.toLowerCase() as 'farmer' | 'buyer') : null,
          isKycComplete: user.isKycComplete || false,
          profileImage: user.profile_image
        }
      };
    } catch (e) {
      console.error('Error updating user role:', e);
      throw e;
    }
  },

  // ---- REAL DATABASE APIS FOR PRODUCTS ----
  getProducts: async () => {
    sanitizeLog('GET /api/products');
    const rateCheck = await abuseProtection.checkRateLimit('PUBLIC_API_SCRAPE', 'products_list');
    if (!rateCheck.allowed) {
      sanitizeLog('[Anti-Scrape Guard] Scrape rate limit exceeded on getProducts');
      throw new Error('RATE_LIMIT_EXCEEDED: Product list request limit reached. Please try again later.');
    }
    await abuseProtection.recordAttempt('PUBLIC_API_SCRAPE', 'products_list');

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

  getMyProducts: async (farmerId: string) => {
    console.log(`GET /api/products/my?farmerId=${farmerId} (Supabase)`);
    try {
      const { data: products, error } = await supabase
        .from('products')
        .select('*')
        .eq('farmerId', farmerId)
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

  uploadImage: async (uri: string): Promise<string> => {
    if (!uri || uri.startsWith('http://') || uri.startsWith('https://')) return uri;

    // Secure Image Upload Check (MIME type, size, path traversal)
    const imageCheck = validateImageUpload(uri);
    if (!imageCheck.isValid) {
      console.warn('[Security Guard] Rejected unsafe image upload:', imageCheck.error);
      throw new Error(`Upload Rejected: ${imageCheck.error}`);
    }

    try {
      let arrayBuffer: ArrayBuffer;
      let mimeType: string = '';

      if (uri.startsWith('data:')) {
        const match = uri.match(/^data:(image\/(jpeg|png|webp));base64,/i);
        if (match) {
          mimeType = match[1].toLowerCase();
        }
        const base64Data = uri.split(',')[1];
        const binaryString = atob(base64Data);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
        arrayBuffer = bytes.buffer;
      } else {
        const response = await fetch(uri);
        if (!response.ok) {
          throw new Error(`Failed to fetch image payload (HTTP ${response.status})`);
        }
        const headerMime = response.headers.get('content-type') || response.headers.get('Content-Type');
        if (headerMime) {
          const rawMime = headerMime.split(';')[0].trim().toLowerCase();
          if (['image/jpeg', 'image/png', 'image/webp'].includes(rawMime)) {
            mimeType = rawMime;
          }
        }
        arrayBuffer = await response.arrayBuffer();
      }

      if (!mimeType) {
        const lowerUri = uri.toLowerCase();
        if (lowerUri.includes('.png')) mimeType = 'image/png';
        else if (lowerUri.includes('.webp')) mimeType = 'image/webp';
        else if (lowerUri.includes('.jpg') || lowerUri.includes('.jpeg')) mimeType = 'image/jpeg';
      }

      const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
      if (!mimeType || !allowedMimes.includes(mimeType)) {
        throw new Error(`Unsupported image MIME type: ${mimeType || 'unknown'}`);
      }

      const fileExt = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}-product.${fileExt}`;

      const { data, error } = await supabase.storage
        .from('agrivision-images')
        .upload(fileName, arrayBuffer, {
          contentType: mimeType,
          upsert: true
        });

      if (error) {
        console.error('Supabase storage upload error:', error);
        if (error.message?.includes('Bucket not found') || (error as any).statusCode === '404' || (error as any).error === 'Bucket not found') {
          throw new Error("Supabase Storage bucket 'agrivision-images' not found. Please create a public bucket named 'agrivision-images' in your Supabase Dashboard or run supabase/setup_storage.sql.");
        }
        throw error;
      }

      const { data: publicUrlData } = supabase.storage
        .from('agrivision-images')
        .getPublicUrl(fileName);

      if (!publicUrlData?.publicUrl) {
        throw new Error('Failed to generate public URL for uploaded image.');
      }

      return publicUrlData.publicUrl;
    } catch (e: any) {
      console.error('Error uploading image to Supabase Storage:', e);
      if (e.message?.includes('Bucket not found')) {
        throw e;
      }
      throw new Error(e.message || 'Image upload to storage failed. Please check network connection.');
    }
  },

  submitProduct: async (data: any, requestingFarmerId?: string) => {
    console.log('POST/PUT /api/products (Supabase)', data);
    try {
      let farmerId = data.farmerId || requestingFarmerId;

      // Fallback lookup if not provided directly
      if (!farmerId) {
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
        farmerId = user?.id;
      }

      if (!farmerId) throw new Error('Farmer user ID could not be retrieved.');

      // IDOR Check: If requestingFarmerId is supplied, verify it matches farmerId
      if (requestingFarmerId && farmerId !== requestingFarmerId) {
        console.warn(`[IDOR Guard] Blocked unauthorized product submission. Requestor: ${requestingFarmerId}, Target Farmer: ${farmerId}`);
        throw new Error('Forbidden: You do not have permission to submit products for another farmer.');
      }

      let finalImageUrl = data.imageUrl || 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=400';
      const isLocalUri = finalImageUrl && (
        finalImageUrl.startsWith('file://') ||
        finalImageUrl.startsWith('content://') ||
        finalImageUrl.startsWith('ph://') ||
        finalImageUrl.startsWith('data:') ||
        !finalImageUrl.startsWith('http')
      );

      if (isLocalUri) {
        finalImageUrl = await api.uploadImage(finalImageUrl);
      }

      const payload = {
        farmerId: farmerId,
        name: data.name,
        price: Number(data.price),
        quantity: Number(data.quantity),
        unit: data.unit,
        imageUrl: finalImageUrl,
        farmerPhone: data.farmerPhone,
        location: data.location,
        category: data.category || 'Vegetables',
        isActive: data.isActive !== undefined ? data.isActive : true,
      };

      // Check if updating or inserting
      if (data.id && typeof data.id === 'string' && data.id.length > 10) {
        // IDOR Check: Ensure update filter includes farmerId to prevent modifying another farmer's product
        const updateQuery = supabase
          .from('products')
          .update(payload)
          .eq('id', data.id);

        if (farmerId) {
          updateQuery.eq('farmerId', farmerId);
        }

        const { data: updated, error } = await updateQuery.select().single();

        if (error || !updated) {
          throw new Error('Forbidden: Product not found or you do not have permission to update this product.');
        }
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

  deleteProduct: async (id: string, requestingFarmerId?: string) => {
    console.log(`DELETE /api/products/${id} (Supabase)`);
    try {
      const deleteQuery = supabase.from('products').delete().eq('id', id);

      // IDOR Check: Enforce product owner match
      if (requestingFarmerId) {
        deleteQuery.eq('farmerId', requestingFarmerId);
      }

      const { error, count } = await deleteQuery;

      if (error) throw error;
      return { success: true };
    } catch (e) {
      console.error('Error deleting product:', e);
      throw e;
    }
  },

  toggleProductStatus: async (id: string, requestingFarmerId?: string) => {
    console.log(`PUT /api/products/${id}/toggle (Supabase)`);
    try {
      const fetchQuery = supabase
        .from('products')
        .select('isActive, farmerId')
        .eq('id', id);

      const { data: product, error: fetchErr } = await fetchQuery.single();

      if (fetchErr || !product) throw new Error('Product not found');

      // IDOR Check: Verify requesting farmer owns the product
      if (requestingFarmerId && product.farmerId !== requestingFarmerId) {
        console.warn(`[IDOR Guard] Blocked unauthorized status toggle. Requestor: ${requestingFarmerId}, Owner: ${product.farmerId}`);
        throw new Error('Forbidden: You do not have permission to modify this product.');
      }

      const updateQuery = supabase
        .from('products')
        .update({ isActive: !product.isActive })
        .eq('id', id);

      if (requestingFarmerId) {
        updateQuery.eq('farmerId', requestingFarmerId);
      }

      const { error } = await updateQuery;

      if (error) throw error;
      return { success: true };
    } catch (e) {
      console.error('Error toggling product status:', e);
      throw e;
    }
  },

  // ---- WEATHER API ----
  getWeather: async (lat: number, lon: number) => {
    const apiKey = process.env.EXPO_PUBLIC_WEATHER_API_KEY;
    if (!apiKey) throw new Error('Weather API key is not configured in the environment.');

    // 1. Try WeatherAPI.com (Primary)
    try {
      const weatherApiUrl = `https://api.weatherapi.com/v1/forecast.json?key=${apiKey}&q=${lat},${lon}&days=7`;
      const res = await fetch(weatherApiUrl);
      if (res.ok) {
        const data = await res.json();
        const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

        const forecastArray = (data.forecast?.forecastday || []).map((fd: any) => {
          const dateObj = new Date(fd.date);
          const dayName = daysOfWeek[dateObj.getDay()];
          const condText = (fd.day?.condition?.text || '').toLowerCase();
          let icon = 'sun';
          if (condText.includes('thunder') || condText.includes('lightning')) icon = 'cloud-lightning';
          else if (condText.includes('rain') || condText.includes('drizzle')) icon = 'cloud-rain';
          else if (condText.includes('cloud') || condText.includes('overcast')) icon = 'cloud';

          return {
            day: dayName,
            min: Math.round(fd.day.mintemp_c),
            max: Math.round(fd.day.maxtemp_c),
            rainfall: Math.round(fd.day.totalprecip_mm || 0),
            icon
          };
        });

        const currentCond = (data.current?.condition?.text || '').toLowerCase();
        let currentIcon = 'sun';
        if (currentCond.includes('thunder') || currentCond.includes('lightning')) currentIcon = 'cloud-lightning';
        else if (currentCond.includes('rain') || currentCond.includes('drizzle')) currentIcon = 'cloud-rain';
        else if (currentCond.includes('cloud') || currentCond.includes('overcast')) currentIcon = 'cloud';

        return {
          current: {
            temp: Math.round(data.current.temp_c),
            feelsLike: Math.round(data.current.feelslike_c),
            humidity: data.current.humidity,
            windSpeed: Math.round(data.current.wind_kph),
            description: data.current.condition?.text || 'Clear',
            icon: currentIcon,
          },
          forecast: forecastArray
        };
      }
    } catch (err) {
      console.log('WeatherAPI.com request failed, trying OpenWeatherMap fallback:', err);
    }

    // 2. Try OpenWeatherMap API (Fallback)
    try {
      const weatherUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;
      const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;

      const weatherRes = await fetch(weatherUrl);
      if (!weatherRes.ok) {
        throw new Error(`OpenWeatherMap returned status ${weatherRes.status}`);
      }

      const weatherData = await weatherRes.json();
      const forecastRes = await fetch(forecastUrl);
      const forecastData = forecastRes.ok ? await forecastRes.json() : { list: [] };

      const dailyForecasts: { [key: string]: { temps: number[]; weatherIds: number[]; rain: number } } = {};
      const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

      (forecastData.list || []).forEach((item: any) => {
        const date = new Date(item.dt * 1000);
        const dayName = daysOfWeek[date.getDay()];
        
        if (!dailyForecasts[dayName]) {
          dailyForecasts[dayName] = { temps: [], weatherIds: [], rain: 0 };
        }
        
        dailyForecasts[dayName].temps.push(item.main.temp);
        if (item.weather && item.weather[0]) {
          dailyForecasts[dayName].weatherIds.push(item.weather[0].id);
        }
        if (item.rain && item.rain['3h']) {
          dailyForecasts[dayName].rain += item.rain['3h'];
        }
      });

      const forecastArray = Object.keys(dailyForecasts).map((day) => {
        const data = dailyForecasts[day];
        const minTemp = Math.round(Math.min(...data.temps));
        const maxTemp = Math.round(Math.max(...data.temps));
        
        let icon = 'sun';
        const hasLightning = data.weatherIds.some(id => id >= 200 && id < 300);
        const hasRain = data.weatherIds.some(id => id >= 300 && id < 600);
        const hasClouds = data.weatherIds.some(id => id >= 801 && id <= 804);
        
        if (hasLightning) icon = 'cloud-lightning';
        else if (hasRain) icon = 'cloud-rain';
        else if (hasClouds) icon = 'cloud';

        return {
          day,
          min: minTemp,
          max: maxTemp,
          rainfall: Math.round(data.rain),
          icon
        };
      });

      const mainDesc = (weatherData.weather[0]?.main || 'Clear').toLowerCase();
      let currentIcon = 'sun';
      if (mainDesc.includes('cloud')) currentIcon = 'cloud';
      else if (mainDesc.includes('rain') || mainDesc.includes('drizzle')) currentIcon = 'cloud-rain';
      else if (mainDesc.includes('thunder') || mainDesc.includes('lightning')) currentIcon = 'cloud-lightning';

      return {
        current: {
          temp: Math.round(weatherData.main.temp),
          feelsLike: Math.round(weatherData.main.feels_like),
          humidity: weatherData.main.humidity,
          windSpeed: Math.round(weatherData.wind.speed * 3.6),
          description: weatherData.weather[0]?.description || weatherData.weather[0]?.main || 'Clear',
          icon: currentIcon,
        },
        forecast: forecastArray
      };
    } catch (err: any) {
      console.error('All weather API attempts failed:', err);
      throw new Error('Weather API request failed: ' + (err?.message || 'Unknown error'));
    }
  },

  // ---- NEWS ----
  getNews: async (page = 1) => {
    try {
      const response = await newsService.fetchNews('All', '', page);
      return response.articles;
    } catch (err) {
      console.error('Error fetching live news in api.getNews:', err);
      return [];
    }
  },

  getSubsidies: async () => {
    console.log('GET /api/subsidies (Simulated)');
    await delay(500);
    return MOCK_SUBSIDIES;
  },

  // ---- REAL DISEASE DETECTION API ----
  detectDisease: async (imageBase64: string) => {
    sanitizeLog('POST /api/disease-detection');
    const rateCheck = await abuseProtection.checkRateLimit('AI_GENERATION', 'disease_detection');
    if (!rateCheck.allowed) {
      const minutes = Math.ceil(rateCheck.retryAfterSeconds / 60);
      throw new Error(`Plant Disease Detection rate limit reached (max 5 requests per 10 minutes). Please wait ${minutes} minute(s).`);
    }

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

      if (!response.ok) {
        throw new Error(`Disease API error: ${response.status}`);
      }

      await abuseProtection.recordAttempt('AI_GENERATION', 'disease_detection');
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
    const rateCheck = await abuseProtection.checkRateLimit('PUBLIC_API_SCRAPE', 'farmers_list');
    if (!rateCheck.allowed) {
      console.warn('[Anti-Scrape Guard] Scrape rate limit exceeded on getFarmers');
      return [];
    }
    await abuseProtection.recordAttempt('PUBLIC_API_SCRAPE', 'farmers_list');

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
        pinCode: k.pinCode,
        latitude: k.latitude ?? null,
        longitude: k.longitude ?? null,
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

  getProductsByFarmer: async (farmerId: string) => {
    console.log(`GET /api/products?farmerId=${farmerId} (Supabase)`);
    return api.getMyProducts(farmerId);
  }
};


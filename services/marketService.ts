import { PriceRecord } from './marketModels';
import { cacheRepository } from './cacheRepository';
import { marketConfigRepository } from './marketConfigRepository';

const DEFAULT_AGMARKNET_BASE_URL = 'https://api.data.gov.in/resource';
const DEFAULT_DAILY_RESOURCE = '9ef84a2f-2a54-4608-a471-2ed225f90d74';
const DEFAULT_VARIETY_RESOURCE = '10a5d401-447a-471a-a035-77987e02584b';

// Rich fallback dataset of standard Mandis in Chhattisgarh and nearby regions
const MOCK_MANDI_DATA: PriceRecord[] = [
  // Tomatoes in Raipur
  {
    id: 'cg_raipur_raipur_tomato_local_17072026',
    state: 'Chhattisgarh',
    district: 'Raipur',
    market: 'Raipur',
    commodity: 'Tomato',
    variety: 'Local',
    arrivalDate: '17/07/2026',
    minPrice: 1600,
    maxPrice: 2200,
    modalPrice: 1900,
    latitude: 21.2514,
    longitude: 81.6296,
  },
  {
    id: 'cg_raipur_raipur_tomato_hybrid_17072026',
    state: 'Chhattisgarh',
    district: 'Raipur',
    market: 'Raipur',
    commodity: 'Tomato',
    variety: 'Hybrid',
    arrivalDate: '17/07/2026',
    minPrice: 2000,
    maxPrice: 2800,
    modalPrice: 2400,
    latitude: 21.2514,
    longitude: 81.6296,
  },
  // Tomatoes in Durg (near Raipur)
  {
    id: 'cg_durg_durg_tomato_local_17072026',
    state: 'Chhattisgarh',
    district: 'Durg',
    market: 'Durg',
    commodity: 'Tomato',
    variety: 'Local',
    arrivalDate: '17/07/2026',
    minPrice: 1500,
    maxPrice: 2100,
    modalPrice: 1800,
    latitude: 21.1904,
    longitude: 81.2849,
  },
  // Potatoes in Raipur
  {
    id: 'cg_raipur_raipur_potato_jyoti_17072026',
    state: 'Chhattisgarh',
    district: 'Raipur',
    market: 'Raipur',
    commodity: 'Potato',
    variety: 'Jyoti',
    arrivalDate: '17/07/2026',
    minPrice: 1200,
    maxPrice: 1600,
    modalPrice: 1400,
    latitude: 21.2514,
    longitude: 81.6296,
  },
  {
    id: 'cg_raipur_raipur_potato_local_17072026',
    state: 'Chhattisgarh',
    district: 'Raipur',
    market: 'Raipur',
    commodity: 'Potato',
    variety: 'Local',
    arrivalDate: '17/07/2026',
    minPrice: 1000,
    maxPrice: 1400,
    modalPrice: 1200,
    latitude: 21.2514,
    longitude: 81.6296,
  },
  // Potatoes in Dhamtari
  {
    id: 'cg_dhamtari_dhamtari_potato_local_17072026',
    state: 'Chhattisgarh',
    district: 'Dhamtari',
    market: 'Dhamtari',
    commodity: 'Potato',
    variety: 'Local',
    arrivalDate: '17/07/2026',
    minPrice: 900,
    maxPrice: 1300,
    modalPrice: 1100,
    latitude: 20.7070,
    longitude: 81.5498,
  },
  // Onions in Raipur
  {
    id: 'cg_raipur_raipur_onion_nasik_17072026',
    state: 'Chhattisgarh',
    district: 'Raipur',
    market: 'Raipur',
    commodity: 'Onion',
    variety: 'Nasik',
    arrivalDate: '17/07/2026',
    minPrice: 2200,
    maxPrice: 3000,
    modalPrice: 2600,
    latitude: 21.2514,
    longitude: 81.6296,
  },
  {
    id: 'cg_raipur_raipur_onion_local_17072026',
    state: 'Chhattisgarh',
    district: 'Raipur',
    market: 'Raipur',
    commodity: 'Onion',
    variety: 'Local',
    arrivalDate: '17/07/2026',
    minPrice: 1800,
    maxPrice: 2400,
    modalPrice: 2100,
    latitude: 21.2514,
    longitude: 81.6296,
  },
  // Onions in Bilaspur
  {
    id: 'cg_bilaspur_bilaspur_onion_local_17072026',
    state: 'Chhattisgarh',
    district: 'Bilaspur',
    market: 'Bilaspur',
    commodity: 'Onion',
    variety: 'Local',
    arrivalDate: '17/07/2026',
    minPrice: 1700,
    maxPrice: 2300,
    modalPrice: 2000,
    latitude: 22.0790,
    longitude: 82.1391,
  },
  // Rice in Raipur
  {
    id: 'cg_raipur_raipur_rice_fine_17072026',
    state: 'Chhattisgarh',
    district: 'Raipur',
    market: 'Raipur',
    commodity: 'Rice',
    variety: 'Fine',
    arrivalDate: '17/07/2026',
    minPrice: 3200,
    maxPrice: 4000,
    modalPrice: 3600,
    latitude: 21.2514,
    longitude: 81.6296,
  },
  {
    id: 'cg_raipur_raipur_rice_common_17072026',
    state: 'Chhattisgarh',
    district: 'Raipur',
    market: 'Raipur',
    commodity: 'Rice',
    variety: 'Common',
    arrivalDate: '17/07/2026',
    minPrice: 2400,
    maxPrice: 3000,
    modalPrice: 2700,
    latitude: 21.2514,
    longitude: 81.6296,
  },
  // Rice in Mahasamund
  {
    id: 'cg_mahasamund_mahasamund_rice_common_17072026',
    state: 'Chhattisgarh',
    district: 'Mahasamund',
    market: 'Mahasamund',
    commodity: 'Rice',
    variety: 'Common',
    arrivalDate: '17/07/2026',
    minPrice: 2300,
    maxPrice: 2900,
    modalPrice: 2600,
    latitude: 21.0967,
    longitude: 82.0223,
  },
  // Wheat in Raipur
  {
    id: 'cg_raipur_raipur_wheat_sharbati_17072026',
    state: 'Chhattisgarh',
    district: 'Raipur',
    market: 'Raipur',
    commodity: 'Wheat',
    variety: 'Sharbati',
    arrivalDate: '17/07/2026',
    minPrice: 2600,
    maxPrice: 3200,
    modalPrice: 2900,
    latitude: 21.2514,
    longitude: 81.6296,
  },
  {
    id: 'cg_raipur_raipur_wheat_local_17072026',
    state: 'Chhattisgarh',
    district: 'Raipur',
    market: 'Raipur',
    commodity: 'Wheat',
    variety: 'Local',
    arrivalDate: '17/07/2026',
    minPrice: 2100,
    maxPrice: 2500,
    modalPrice: 2300,
    latitude: 21.2514,
    longitude: 81.6296,
  },
  // Wheat in Bilaspur
  {
    id: 'cg_bilaspur_bilaspur_wheat_local_17072026',
    state: 'Chhattisgarh',
    district: 'Bilaspur',
    market: 'Bilaspur',
    commodity: 'Wheat',
    variety: 'Local',
    arrivalDate: '17/07/2026',
    minPrice: 2000,
    maxPrice: 2450,
    modalPrice: 2250,
    latitude: 22.0790,
    longitude: 82.1391,
  },
  // Chickpeas (Chana) in Raipur
  {
    id: 'cg_raipur_raipur_chana_deshi_17072026',
    state: 'Chhattisgarh',
    district: 'Raipur',
    market: 'Raipur',
    commodity: 'Chana',
    variety: 'Deshi',
    arrivalDate: '17/07/2026',
    minPrice: 4800,
    maxPrice: 5600,
    modalPrice: 5200,
    latitude: 21.2514,
    longitude: 81.6296,
  }
];

export const marketService = {
  // Geocode address via OSM Nominatim with a static fallback for Raipur region
  async geocodeMandi(state: string, district: string, market: string): Promise<{ lat: number; lng: number } | null> {
    const cache = await cacheRepository.getGeocodeCache();
    const key = `${state}_${district}_${market}`.toLowerCase().trim().replace(/\s+/g, '_');
    
    if (cache[key]) {
      return { lat: cache[key].lat, lng: cache[key].lng };
    }

    try {
      const query = encodeURIComponent(`${market}, ${district}, ${state}, India`);
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${query}&format=json&limit=1`,
        { headers: { 'User-Agent': 'KisanSeva/1.0 (com.kisanseva.app)' } }
      );
      const data = await response.json();
      if (Array.isArray(data) && data.length > 0) {
        const coords = { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
        cache[key] = { ...coords, timestamp: Date.now() };
        await cacheRepository.saveGeocodeCache(cache);
        return coords;
      }
    } catch (e) {
      console.warn(`OSM Nominatim geocoding failed for ${market}, ${district}:`, e);
    }

    // Static coordinates map for popular cities in Chhattisgarh
    const staticMap: { [key: string]: { lat: number; lng: number } } = {
      raipur: { lat: 21.2514, lng: 81.6296 },
      durg: { lat: 21.1904, lng: 81.2849 },
      bhilai: { lat: 21.1938, lng: 81.3509 },
      bilaspur: { lat: 22.0790, lng: 82.1391 },
      dhamtari: { lat: 20.7070, lng: 81.5498 },
      mahasamund: { lat: 21.0967, lng: 82.0223 },
      raigarh: { lat: 21.8974, lng: 83.3950 },
      korba: { lat: 22.3597, lng: 82.7501 },
      janjgir: { lat: 22.0152, lng: 82.5701 },
      chhattisgarh: { lat: 21.2787, lng: 81.8661 },
    };

    const marketKey = market.toLowerCase().trim();
    const districtKey = district.toLowerCase().trim();
    const resultCoords = staticMap[marketKey] || staticMap[districtKey] || null;

    if (resultCoords) {
      // Cache static coordinate so we don't query it again
      cache[key] = { ...resultCoords, timestamp: Date.now() };
      await cacheRepository.saveGeocodeCache(cache);
      return resultCoords;
    }

    return null;
  },

  // Map AGMARKNET API record format to our PriceRecord format
  mapRecord(raw: any): PriceRecord | null {
    const getVal = (keys: string[], fallback: string = ''): string => {
      for (const k of keys) {
        if (raw[k] !== undefined && raw[k] !== null) return String(raw[k]);
        if (raw[k.toLowerCase()] !== undefined && raw[k.toLowerCase()] !== null) return String(raw[k.toLowerCase()]);
        if (raw[k.toUpperCase()] !== undefined && raw[k.toUpperCase()] !== null) return String(raw[k.toUpperCase()]);
      }
      return fallback;
    };

    const getNum = (keys: string[], fallback: number = 0): number => {
      for (const k of keys) {
        if (raw[k] !== undefined && raw[k] !== null) return Number(raw[k]);
        if (raw[k.toLowerCase()] !== undefined && raw[k.toLowerCase()] !== null) return Number(raw[k.toLowerCase()]);
        if (raw[k.toUpperCase()] !== undefined && raw[k.toUpperCase()] !== null) return Number(raw[k.toUpperCase()]);
      }
      return fallback;
    };

    const state = getVal(['state', 'State']);
    const district = getVal(['district', 'District']);
    const market = getVal(['market', 'Market']);
    const commodity = getVal(['commodity', 'Commodity']);
    const variety = getVal(['variety', 'Variety']);

    const arrivalDate = getVal(['arrival_date', 'Arrival_Date', 'arrivalDate'], '');
    if (!arrivalDate) return null; // require arrivalDate to be present

    // Check parseable date
    const parts = arrivalDate.split('/');
    let parseable = false;
    if (parts.length === 3) {
      const day = Number(parts[0]);
      const month = Number(parts[1]) - 1; // 0-indexed month
      const year = Number(parts[2]);
      
      const d = new Date(year, month, day);
      if (!isNaN(d.getTime())) {
        parseable = d.getFullYear() === year && d.getMonth() === month && d.getDate() === day;
      }
    } else {
      const d = new Date(arrivalDate);
      parseable = !isNaN(d.getTime());
    }
    if (!parseable) return null; // require arrivalDate to be parseable

    const minPrice = getNum(['min_price', 'Min_Price', 'minPrice'], -1);
    const maxPrice = getNum(['max_price', 'Max_Price', 'maxPrice'], -1);
    const modalPrice = getNum(['modal_price', 'Modal_Price', 'modalPrice'], -1);

    // Ensure minPrice, maxPrice, and modalPrice are finite and non-negative
    if (!isFinite(minPrice) || minPrice < 0) return null;
    if (!isFinite(maxPrice) || maxPrice < 0) return null;
    if (!isFinite(modalPrice) || modalPrice < 0) return null;

    return {
      id: `${state}_${district}_${market}_${commodity}_${variety}_${arrivalDate}`
        .toLowerCase()
        .replace(/\s+/g, '_')
        .replace(/\//g, ''),
      state: state || 'N/A',
      district: district || 'N/A',
      market: market || 'N/A',
      commodity: commodity || 'N/A',
      variety: variety || 'N/A',
      arrivalDate,
      minPrice,
      maxPrice,
      modalPrice,
    };
  },

  // Helper method to fetch pages recursively using limit and offset pagination parameters
  async fetchAllPages(
    baseUrl: string,
    resourceId: string,
    apiKey: string,
    maxRecords = 1000
  ): Promise<any[]> {
    let allRecords: any[] = [];
    let offset = 0;
    const limit = 200; // sensible limit for paging requests
    
    while (allRecords.length < maxRecords) {
      const url = `${baseUrl}/${resourceId}?api-key=${apiKey}&format=json&limit=${limit}&offset=${offset}`;
      const redactedUrl = `${baseUrl}/${resourceId}?api-key=REDACTED&format=json&limit=${limit}&offset=${offset}`;
      
      console.log(`[Debug] Requesting API URL: ${redactedUrl}`);
      
      const response = await fetch(url);
      console.log(`[Debug] HTTP Status Code for resource ${resourceId}: ${response.status}`);
      
      if (response.status !== 200) {
        throw new Error(`HTTP error ${response.status} returned by data.gov.in resource ${resourceId}`);
      }
      
      const data = await response.json();
      if (!data || !Array.isArray(data.records)) {
        console.warn(`[Debug] Resource ${resourceId} returned no records array:`, data);
        break;
      }
      
      allRecords = allRecords.concat(data.records);
      console.log(`[Debug] Retrieved ${data.records.length} records. Total fetched for resource ${resourceId} is ${allRecords.length}.`);
      
      // If we received fewer records than the limit or have reached the platform's reported total, break
      if (data.records.length < limit || allRecords.length >= (data.total || 0)) {
        break;
      }
      
      offset += limit;
    }
    
    return allRecords;
  },

  // Fetches prices from AGMARKNET APIs and normalizes/merges them
  async fetchMarketPrices(config?: {
    baseUrl?: string;
    dailyResourceId?: string;
    varietyResourceId?: string;
    apiKey?: string;
  }): Promise<PriceRecord[]> {
    const configData = await marketConfigRepository.getConfig();
    const baseUrl = config?.baseUrl || configData.baseUrl;
    const dailyId = config?.dailyResourceId || configData.dailyResourceId;
    const varietyId = config?.varietyResourceId || configData.varietyResourceId;
    
    const apiKey = config?.apiKey || configData.mandiKey;

    if (!apiKey) {
      console.log('[Debug] Mock Dataset: Active (API key is missing).');
      return this.addCoordinatesToMockData();
    }

    try {
      console.log('[Debug] Starting paginated retrieval of AGMARKNET datasets...');
      
      // Fetch both pages concurrently (if one throws, the whole try-catch will fall back)
      const dailyPromise = this.fetchAllPages(baseUrl, dailyId, apiKey);
      const varietyPromise = this.fetchAllPages(baseUrl, varietyId, apiKey);

      const [dailyRecords, varietyRecords] = await Promise.all([dailyPromise, varietyPromise]);

      console.log(`[Debug] Records fetched: Daily API returned ${dailyRecords.length} records, Variety API returned ${varietyRecords.length} records.`);

      const recordsMap = new Map<string, PriceRecord>();

      const processRecordsList = (recordsList: any[]) => {
        if (!Array.isArray(recordsList)) return;
        for (const item of recordsList) {
          const record = this.mapRecord(item);
          if (!record) continue; // Skip/quarantine malformed records
          // Key to avoid duplication
          const key = `${record.state}_${record.district}_${record.market}_${record.commodity}_${record.variety}_${record.arrivalDate}`.toLowerCase();
          
          // Merge or overwrite independently
          if (!recordsMap.has(key)) {
            recordsMap.set(key, record);
          } else {
            const existing = recordsMap.get(key)!;
            recordsMap.set(key, {
              ...existing,
              modalPrice: existing.modalPrice > 0 ? existing.modalPrice : record.modalPrice,
              minPrice: existing.minPrice > 0 ? existing.minPrice : record.minPrice,
              maxPrice: existing.maxPrice > 0 ? existing.maxPrice : record.maxPrice,
            });
          }
        }
      };

      processRecordsList(dailyRecords);
      processRecordsList(varietyRecords);

      const mergedList = Array.from(recordsMap.values());
      console.log(`[Debug] Merged total of ${mergedList.length} unique market price records.`);

      if (mergedList.length === 0) {
        console.log('[Debug] Mock Dataset: Active (Both datasets returned zero records).');
        return this.addCoordinatesToMockData();
      }

      // Log list of unique states returned
      const uniqueStates = new Set<string>();
      mergedList.forEach(r => {
        if (r.state) uniqueStates.add(r.state);
      });
      console.log(`[Debug] Unique States returned [${uniqueStates.size}]:`, Array.from(uniqueStates));

      console.log('[Debug] Live API: Successfully fetched and merged data from AGMARKNET REST API.');

      // Add coordinates to records asynchronously (non-blocking)
      const listWithCoords = await Promise.all(
        mergedList.map(async (record) => {
          try {
            const coords = await this.geocodeMandi(record.state, record.district, record.market);
            return {
              ...record,
              latitude: coords?.lat || undefined,
              longitude: coords?.lng || undefined,
              source: 'api' as const,
              isMock: false,
            };
          } catch (err) {
            return {
              ...record,
              source: 'api' as const,
              isMock: false,
            };
          }
        })
      );

      return listWithCoords;
    } catch (err) {
      console.error('[Debug] Error fetching/parsing market prices from AGMARKNET API:', err);
      console.log('[Debug] Mock Dataset: Active (API endpoints returned errors or connection failed).');
      return this.addCoordinatesToMockData();
    }
  },

  async addCoordinatesToMockData(): Promise<PriceRecord[]> {
    const list = [...MOCK_MANDI_DATA];
    return Promise.all(
      list.map(async (record) => {
        const coords = await this.geocodeMandi(record.state, record.district, record.market);
        return {
          ...record,
          latitude: coords?.lat || undefined,
          longitude: coords?.lng || undefined,
          source: 'mock' as const,
          isMock: true,
        };
      })
    );
  }
};

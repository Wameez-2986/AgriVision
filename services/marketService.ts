import { PriceRecord } from './marketModels';
import { cacheRepository } from './cacheRepository';
import { marketConfigRepository } from './marketConfigRepository';

const DEFAULT_AGMARKNET_BASE_URL = 'https://api.data.gov.in/resource';
const DEFAULT_DAILY_RESOURCE = '9ef84a2f-2a54-4608-a471-2ed225f90d74';
const DEFAULT_VARIETY_RESOURCE = '10a5d401-447a-471a-a035-77987e02584b';



export const marketService = {
  // Geocode address via OSM Nominatim with a static fallback for Raipur region
  // Failed lookups are cached for 24h to prevent hammering the API on every restart.
  async geocodeMandi(state: string, district: string, market: string): Promise<{ lat: number; lng: number } | null> {
    const FAILURE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

    const cache = await cacheRepository.getGeocodeCache();
    const key = `${state}_${district}_${market}`.toLowerCase().trim().replace(/\s+/g, '_');

    if (cache[key]) {
      // Skip re-querying recently failed locations
      if (cache[key].failed && Date.now() - cache[key].timestamp < FAILURE_TTL_MS) {
        return null;
      }
      // Return valid cached coords
      if (!cache[key].failed) {
        return { lat: cache[key].lat, lng: cache[key].lng };
      }
    }

    try {
      const query = encodeURIComponent(`${market}, ${district}, ${state}, India`);
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${query}&format=json&limit=1`,
        { headers: { 'User-Agent': 'AgriVision/1.0 (com.agrivision.app)' } }
      );

      // Guard against HTML error pages (rate-limit / ToS block) before calling .json()
      const contentType = response.headers.get('Content-Type') ?? '';
      if (!contentType.includes('application/json') && !contentType.includes('text/json')) {
        console.warn(`Nominatim returned non-JSON for "${market}, ${district}" (status ${response.status}). Caching failure.`);
        cache[key] = { lat: 0, lng: 0, timestamp: Date.now(), failed: true };
        await cacheRepository.saveGeocodeCache(cache);
        return null;
      }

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

    // Cache the failure so we don't retry this location for 24 hours
    cache[key] = { lat: 0, lng: 0, timestamp: Date.now(), failed: true };
    await cacheRepository.saveGeocodeCache(cache);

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

    // Normalize spacing and parenthesis formatting cleanly (e.g. Paddy(Common) -> Paddy (Common))
    const normalizeName = (str: string): string => {
      if (!str) return 'N/A';
      return str
        .trim()
        .replace(/\s+/g, ' ')
        .replace(/\s*\(\s*/g, ' (')
        .replace(/\s*\)\s*/g, ')')
        .trim();
    };

    const normState = normalizeName(state);
    const normDistrict = normalizeName(district);
    const normMarket = normalizeName(market);
    const normCommodity = normalizeName(commodity);
    const normVariety = normalizeName(variety);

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
      id: `${normState}_${normDistrict}_${normMarket}_${normCommodity}_${normVariety}_${arrivalDate}`
        .toLowerCase()
        .replace(/\s+/g, '_')
        .replace(/\//g, ''),
      state: normState,
      district: normDistrict,
      market: normMarket,
      commodity: normCommodity,
      variety: normVariety,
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
      console.log('[Debug] API key is missing or unconfigured. Returning empty records list.');
      return [];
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
        console.log('[Debug] Both AGMARKNET datasets returned zero records.');
        return [];
      }

      // Log list of unique states returned
      const uniqueStates = new Set<string>();
      mergedList.forEach(r => {
        if (r.state) uniqueStates.add(r.state);
      });
      console.log(`[Debug] Unique States returned [${uniqueStates.size}]:`, Array.from(uniqueStates));

      console.log('[Debug] Live API: Successfully fetched and merged data from AGMARKNET REST API.');

      // Return prices immediately — don't block on geocoding.
      // Geocoding runs in the background and patches coords into the saved cache.
      const listWithSource = mergedList.map((record) => ({
        ...record,
        source: 'api' as const,
        isMock: false,
      }));

      // Fire-and-forget: geocode unique locations in background, update cache when done.
      this.geocodeAndPatchCache(listWithSource).catch(() => {});

      return listWithSource;
    } catch (err) {
      console.error('[Debug] Error fetching/parsing market prices from AGMARKNET API:', err);
      return [];
    }
  },

  // Runs entirely in the background after fetchMarketPrices returns.
  // Geocodes unique market locations at 1 req/sec and patches coords into the price cache.
  async geocodeAndPatchCache(prices: PriceRecord[]): Promise<void> {
    // Collect unique (state, district, market) combos
    const uniqueKeys = new Map<string, { state: string; district: string; market: string }>();
    for (const record of prices) {
      const key = `${record.state}_${record.district}_${record.market}`.toLowerCase().trim().replace(/\s+/g, '_');
      if (!uniqueKeys.has(key)) {
        uniqueKeys.set(key, { state: record.state, district: record.district, market: record.market });
      }
    }

    const uniqueEntries = Array.from(uniqueKeys.entries());
    console.log(`[Debug] Background geocoder: ${uniqueEntries.length} unique locations to resolve.`);

    const coordsLookup = new Map<string, { lat: number; lng: number } | null>();
    for (let i = 0; i < uniqueEntries.length; i++) {
      const [key, { state, district, market }] = uniqueEntries[i];
      try {
        const coords = await this.geocodeMandi(state, district, market);
        coordsLookup.set(key, coords);
      } catch {
        coordsLookup.set(key, null);
      }
      if (i < uniqueEntries.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 1100));
      }
    }

    // Patch resolved coords back into the saved price cache
    const { cacheRepository } = await import('./cacheRepository');
    const cached = await cacheRepository.getPrices();
    if (cached.length === 0) return;

    const patched = cached.map((record) => {
      const key = `${record.state}_${record.district}_${record.market}`.toLowerCase().trim().replace(/\s+/g, '_');
      const coords = coordsLookup.get(key) ?? null;
      if (!coords) return record;
      return { ...record, latitude: coords.lat, longitude: coords.lng };
    });

    await cacheRepository.savePrices(patched);
    console.log('[Debug] Background geocoder: coords patched into cache.');
  }
};

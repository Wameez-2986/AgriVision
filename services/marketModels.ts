export interface PriceRecord {
  id: string; // combination of state_district_market_commodity_variety_arrivalDate
  state: string;
  district: string;
  market: string;
  commodity: string;
  variety: string;
  arrivalDate: string; // DD/MM/YYYY or YYYY-MM-DD
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
  latitude?: number;
  longitude?: number;
  isMock?: boolean;
  isFromCache?: boolean;
  source?: 'api' | 'mock';
}

export interface CommodityStats {
  commodity: string;
  minPrice: number;
  maxPrice: number;
  avgModalPrice: number;
  varietyCount: number;
  mandiCount: number;
  priceChangePercent: number | null; // calculated relative trend or mock
  sparklineData: number[] | null; // array of recent price points for sparkline render
}

export interface Mandi {
  id: string; // state_district_market
  name: string;
  district: string;
  state: string;
  latitude?: number;
  longitude?: number;
  distanceKm?: number;
}

export interface PriceAlert {
  id: string;
  commodity: string;
  variety: string;
  condition: 'greater_than' | 'less_than';
  targetPrice: number;
  isActive: boolean;
  createdAt: string;
}

export interface PriceHistoryItem {
  date: string;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
}

export interface GeocodeCache {
  [key: string]: {
    lat: number;
    lng: number;
    timestamp: number;
    failed?: boolean; // true if geocoding failed — prevents re-querying on next session
  };
}

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface SavedFarm {
  id: string;
  name: string;
  lat: number;
  lng: number;
  areaHa?: number | null;
  crop: string;
  stage: string;
  address?: string;
  savedAt: number;
}

export interface FarmHistoryEntry {
  id: string;
  farmKey: string; // farmId or "loc_lat_lng"
  timestamp: number;
  healthScore: number | null;
  statusLabel: string;
  soilMoisture: number | null;
  airTemp: number | null;
  pctHealthy: number | null;
  stressLikelihood: number | null;
  yieldEstimate: number | null;
}

const STORAGE_KEY_FARMS = '@agrivision_saved_farms_v1';
const STORAGE_KEY_HISTORY = '@agrivision_crop_history_v1';

export async function getSavedFarms(): Promise<SavedFarm[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY_FARMS);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.warn('Error reading saved farms:', err);
    return [];
  }
}

export async function saveFarm(farm: Omit<SavedFarm, 'id' | 'savedAt'>): Promise<SavedFarm> {
  const existing = await getSavedFarms();
  const newFarm: SavedFarm = {
    ...farm,
    id: `farm_${Date.now()}`,
    savedAt: Date.now(),
  };
  const updated = [newFarm, ...existing];
  await AsyncStorage.setItem(STORAGE_KEY_FARMS, JSON.stringify(updated));
  return newFarm;
}

export async function deleteFarm(id: string): Promise<void> {
  const existing = await getSavedFarms();
  const filtered = existing.filter((f) => f.id !== id);
  await AsyncStorage.setItem(STORAGE_KEY_FARMS, JSON.stringify(filtered));
}

export async function getFarmHistory(farmKey: string): Promise<FarmHistoryEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY_HISTORY);
    const all: FarmHistoryEntry[] = raw ? JSON.parse(raw) : [];
    return all.filter((entry) => entry.farmKey === farmKey).sort((a, b) => a.timestamp - b.timestamp);
  } catch (err) {
    console.warn('Error reading farm history:', err);
    return [];
  }
}

export async function logFarmReading(entry: Omit<FarmHistoryEntry, 'id' | 'timestamp'>): Promise<FarmHistoryEntry> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY_HISTORY);
    const all: FarmHistoryEntry[] = raw ? JSON.parse(raw) : [];
    const newEntry: FarmHistoryEntry = {
      ...entry,
      id: `hist_${Date.now()}`,
      timestamp: Date.now(),
    };
    all.push(newEntry);
    await AsyncStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(all));
    return newEntry;
  } catch (err) {
    console.warn('Error logging farm reading:', err);
    throw err;
  }
}

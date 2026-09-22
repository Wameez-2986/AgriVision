export interface DailyForecast {
  time: string[];
  precipitation_sum: number[];
  temperature_2m_max: number[];
  temperature_2m_min: number[];
}

export interface WeatherAndSoilData {
  temp: number;
  humidity: number;
  windSpeed: number;
  rainNow: number;
  soilMoisture0to1cm: number; // 0..1 scale from Open-Meteo
  soilMoisturePct: number; // converted to percentage 0..100%
  soilTemp: number;
  daily: DailyForecast;
  rainSum3Days: number;
}

export interface ReverseGeoAddress {
  village?: string;
  town?: string;
  suburb?: string;
  county?: string;
  district?: string;
  state?: string;
  country?: string;
  postcode?: string;
  displayName?: string;
}

/**
 * Fetch live agronomic weather and soil parameters from Open-Meteo (free, keyless).
 */
export async function fetchFieldAgriData(lat: number, lng: number): Promise<WeatherAndSoilData> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}` +
    `&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m` +
    `&hourly=soil_moisture_0_to_1cm,soil_moisture_1_to_3cm,soil_temperature_0cm,et0_fao_evapotranspiration` +
    `&daily=precipitation_sum,temperature_2m_max,temperature_2m_min` +
    `&timezone=auto&forecast_days=7`;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);

  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) throw new Error(`Open-Meteo error: ${res.status}`);
    const data = await res.json();

    const cur = data.current || {};
    const soilM01 = data.hourly?.soil_moisture_0_to_1cm?.[0] ?? 0.25;
    const soilT = data.hourly?.soil_temperature_0cm?.[0] ?? cur.temperature_2m ?? 25;
    const dailyPrec = data.daily?.precipitation_sum || [];
    const rainSum3Days = dailyPrec.slice(0, 3).reduce((a: number, b: number) => a + b, 0);

    return {
      temp: cur.temperature_2m ?? 0,
      humidity: cur.relative_humidity_2m ?? 0,
      windSpeed: cur.wind_speed_10m ?? 0,
      rainNow: cur.precipitation ?? 0,
      soilMoisture0to1cm: soilM01,
      soilMoisturePct: Number((soilM01 * 100).toFixed(1)),
      soilTemp: Number(soilT.toFixed(1)),
      daily: {
        time: data.daily?.time || [],
        precipitation_sum: dailyPrec,
        temperature_2m_max: data.daily?.temperature_2m_max || [],
        temperature_2m_min: data.daily?.temperature_2m_min || [],
      },
      rainSum3Days: Number(rainSum3Days.toFixed(1)),
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Reverse geocode field coordinates to human-readable address using OpenStreetMap Nominatim.
 */
export async function reverseGeocodeNominatim(lat: number, lng: number): Promise<ReverseGeoAddress> {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=16&addressdetails=1`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 10000);

  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'AgriVision-MobileApp/1.0' },
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`Nominatim error: ${res.status}`);
    const data = await res.json();
    const addr = data.address || {};

    return {
      village: addr.village || addr.hamlet || addr.town || addr.suburb,
      district: addr.state_district || addr.county,
      state: addr.state,
      country: addr.country,
      postcode: addr.postcode,
      displayName: data.display_name,
    };
  } catch (err) {
    return {
      displayName: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
    };
  } finally {
    clearTimeout(timer);
  }
}

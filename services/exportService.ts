import { Share } from 'react-native';

export interface FieldExportData {
  lat: number;
  lng: number;
  areaHa?: number | null;
  crop: string;
  stage: string;
  healthScore: number | null;
  statusLabel?: string;
  ndviEstimate?: number | null;
  soilMoisturePct?: number | null;
  airTemp?: number | null;
  yieldEstimatePerHa?: number | null;
  stressLikelihood?: number | null;
  generatedAt?: string;
}

export function buildGeoJson(data: FieldExportData): string {
  const geojson = {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [data.lng, data.lat],
        },
        properties: {
          crop: data.crop,
          stage: data.stage,
          areaHectares: data.areaHa || null,
          healthScore: data.healthScore,
          status: data.statusLabel || '',
          ndviEstimate: data.ndviEstimate || null,
          soilMoisturePct: data.soilMoisturePct || null,
          airTempC: data.airTemp || null,
          yieldPerHa: data.yieldEstimatePerHa || null,
          stressLikelihoodPct: data.stressLikelihood || null,
          generatedAt: data.generatedAt || new Date().toISOString(),
        },
      },
    ],
  };
  return JSON.stringify(geojson, null, 2);
}

export function buildKml(data: FieldExportData): string {
  const now = data.generatedAt || new Date().toISOString();
  return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
  <Document>
    <Placemark>
      <name>AgriVision Field — ${data.crop}</name>
      <description>Health Score: ${data.healthScore ?? '--'}/100. Status: ${data.statusLabel || 'N/A'}. Soil Moisture: ${data.soilMoisturePct ?? '--'}%. Generated: ${now}.</description>
      <Point>
        <coordinates>${data.lng},${data.lat},0</coordinates>
      </Point>
    </Placemark>
  </Document>
</kml>`;
}

export function buildCsv(data: FieldExportData): string {
  const headers = [
    'latitude',
    'longitude',
    'area_ha',
    'crop',
    'stage',
    'health_score',
    'status',
    'soil_moisture_pct',
    'air_temp_c',
    'yield_t_per_ha',
    'stress_likelihood_pct',
    'generated_at',
  ];
  const values = [
    data.lat,
    data.lng,
    data.areaHa ?? '',
    data.crop,
    data.stage,
    data.healthScore ?? '',
    `"${data.statusLabel || ''}"`,
    data.soilMoisturePct ?? '',
    data.airTemp ?? '',
    data.yieldEstimatePerHa ?? '',
    data.stressLikelihood ?? '',
    data.generatedAt || new Date().toISOString(),
  ];

  return `${headers.join(',')}\n${values.join(',')}`;
}

export async function shareFieldReport(format: 'geojson' | 'kml' | 'csv', data: FieldExportData): Promise<void> {
  let content = '';
  let title = '';

  if (format === 'geojson') {
    content = buildGeoJson(data);
    title = `AgriVision_Field_${data.crop}.geojson`;
  } else if (format === 'kml') {
    content = buildKml(data);
    title = `AgriVision_Field_${data.crop}.kml`;
  } else {
    content = buildCsv(data);
    title = `AgriVision_Field_${data.crop}.csv`;
  }

  await Share.share({
    title,
    message: content,
  });
}

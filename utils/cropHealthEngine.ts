export interface CropProfile {
  name: string;
  idealNdvi: [number, number];
  floodTolerant: boolean;
  waterNeed: 'high' | 'medium' | 'low';
  baseYield: number; // typical attainable yield in tons/hectare
}

export const CROP_PROFILES: Record<string, CropProfile> = {
  rice: {
    name: 'Rice / Paddy',
    idealNdvi: [0.55, 0.9],
    floodTolerant: true,
    waterNeed: 'high',
    baseYield: 4.5,
  },
  wheat: {
    name: 'Wheat',
    idealNdvi: [0.45, 0.85],
    floodTolerant: false,
    waterNeed: 'medium',
    baseYield: 3.5,
  },
  maize: {
    name: 'Maize / Corn',
    idealNdvi: [0.5, 0.9],
    floodTolerant: false,
    waterNeed: 'medium',
    baseYield: 5.5,
  },
  cotton: {
    name: 'Cotton',
    idealNdvi: [0.4, 0.8],
    floodTolerant: false,
    waterNeed: 'medium',
    baseYield: 2.0,
  },
  sugarcane: {
    name: 'Sugarcane',
    idealNdvi: [0.55, 0.9],
    floodTolerant: false,
    waterNeed: 'high',
    baseYield: 70.0,
  },
  vegetable: {
    name: 'Vegetables (General)',
    idealNdvi: [0.4, 0.85],
    floodTolerant: false,
    waterNeed: 'medium',
    baseYield: 20.0,
  },
  other: {
    name: 'General Crop',
    idealNdvi: [0.4, 0.85],
    floodTolerant: false,
    waterNeed: 'medium',
    baseYield: 3.0,
  },
};

export interface ProblemFlag {
  sev: 'high' | 'med' | 'low';
  title: string;
  text: string;
}

export interface CropHealthInput {
  cropKey: string;
  stage?: string;
  areaHa?: number | null;
  // Vegetation measurements (from photo or satellite)
  vegScore?: number | null; // 0..100
  pctHealthy?: number | null;
  pctStressed?: number | null;
  pctBare?: number | null;
  pctWater?: number | null;
  ndviEstimate?: number | null; // 0..1
  // Soil & weather data
  soilMoisturePct?: number | null; // topsoil moisture %
  rain3DaysMm?: number | null; // forecast rainfall in mm next 3 days
}

export interface CropHealthResult {
  healthScore: number | null;
  statusLabel: string;
  statusColor: string;
  stressLikelihood: number | null;
  yieldEstimate: {
    perHa: number;
    total: number | null;
    baseYield: number;
  } | null;
  flags: ProblemFlag[];
  recommendations: string[];
}

/**
 * Agronomic rule-based scoring engine directly ported from AgriVision AI.
 * Computes multi-factor crop health score, transparent yield estimation,
 * stress-pattern likelihood, and severity-coded problem flags & recommendations.
 */
export function computeCropHealth(input: CropHealthInput): CropHealthResult {
  const profile = CROP_PROFILES[input.cropKey] || CROP_PROFILES.rice;
  const flags: ProblemFlag[] = [];
  const recs: string[] = [];
  const scoreParts: number[] = [];

  // 1. Vegetation score part
  let vegScore = input.vegScore;
  if (input.pctHealthy != null && input.pctBare != null) {
    const rawVeg = input.pctHealthy - input.pctBare * 0.5;
    vegScore = Math.max(0, Math.min(100, rawVeg));
    scoreParts.push(vegScore);

    if (input.pctStressed != null && input.pctStressed > 25) {
      flags.push({
        sev: 'med',
        title: 'Stress/yellowing detected in canopy photo',
        text: `${input.pctStressed.toFixed(0)}% of the photographed area shows yellowing/stressed vegetation — consistent with nutrient deficiency, early disease, or water stress.`,
      });
      recs.push('Inspect the stressed patches in person; consider a tissue/soil nitrogen test before fertilizing.');
    }

    if (input.pctBare > 20) {
      flags.push({
        sev: 'med',
        title: 'Significant bare soil / canopy gaps',
        text: `${input.pctBare.toFixed(0)}% bare soil detected — could indicate poor germination, weed-free gaps, or crop loss.`,
      });
      recs.push('Check germination rate and consider gap-filling/replanting if in early growth stage.');
    }

    if (input.pctWater != null && input.pctWater > 15 && !profile.floodTolerant) {
      flags.push({
        sev: 'high',
        title: 'Waterlogging in canopy photo',
        text: `${input.pctWater.toFixed(0)}% standing water detected — risky for flood-intolerant ${profile.name}.`,
      });
      recs.push('Improve field drainage immediately; check for blocked channels.');
    }
  } else if (input.ndviEstimate != null) {
    vegScore = input.ndviEstimate * 100;
    scoreParts.push(vegScore);

    const [lo, hi] = profile.idealNdvi;
    if (input.ndviEstimate < lo) {
      flags.push({
        sev: 'high',
        title: 'Low vegetation index (satellite estimate)',
        text: `Estimated NDVI ≈ ${input.ndviEstimate.toFixed(2)}, below the healthy range (${lo}–${hi}) for ${profile.name}. May indicate sparse canopy, stress, or stunted growth.`,
      });
      recs.push('Conduct a field visit or drone survey to confirm cause (water, nutrient, pest, or disease).');
    } else if (input.ndviEstimate > hi) {
      flags.push({
        sev: 'low',
        title: 'Very dense canopy',
        text: `Estimated NDVI ≈ ${input.ndviEstimate.toFixed(2)}, above typical range — dense healthy growth. Watch for lodging risk if tall crop.`,
      });
      recs.push('Growth is strong — consider timely lodging-prevention measures and planned harvest timing.');
    }
  }

  // 2. Soil moisture part
  if (input.soilMoisturePct != null) {
    let moistScore = 60;
    const m = input.soilMoisturePct;
    if (m < 15) {
      moistScore = 25;
      flags.push({
        sev: 'high',
        title: 'Drought / low soil moisture',
        text: `Topsoil moisture ≈ ${m.toFixed(0)}% — low. ${profile.name} (water need: ${profile.waterNeed}) is at risk of water stress.`,
      });
      recs.push('Irrigate within the next 1–2 days if no significant rain is forecast.');
    } else if (m < 25) {
      moistScore = 55;
      flags.push({
        sev: 'med',
        title: 'Moisture trending low',
        text: `Topsoil moisture ≈ ${m.toFixed(0)}%. Monitor closely, especially during flowering/reproductive stage.`,
      });
      recs.push('Check soil moisture again in 2–3 days; be ready to irrigate sooner if flowering.');
    } else if (m > 45 && !profile.floodTolerant) {
      moistScore = 45;
      flags.push({
        sev: 'med',
        title: 'Soil close to saturation',
        text: `Topsoil moisture ≈ ${m.toFixed(0)}% — high for flood-sensitive crop. Watch drainage.`,
      });
      recs.push('Hold off on irrigation and inspect drainage channels so the field can shed excess water.');
    } else {
      moistScore = 90;
    }
    scoreParts.push(moistScore);
  }

  // 3. Rainfall outlook part
  if (input.rain3DaysMm != null) {
    let rainScore = 70;
    const r = input.rain3DaysMm;
    if (r > 60 && !profile.floodTolerant) {
      rainScore = 40;
      flags.push({
        sev: 'high',
        title: 'Heavy rain forecast',
        text: `${r.toFixed(0)} mm rain expected over next 3 days — flood/waterlogging risk for ${profile.name}.`,
      });
      recs.push('Do not irrigate; clear drainage channels ahead of heavy rainfall.');
    } else if (r < 2 && input.soilMoisturePct != null && input.soilMoisturePct < 25) {
      rainScore = 45;
      flags.push({
        sev: 'med',
        title: 'Dry spell ahead',
        text: 'Little to no rain expected in the next 3 days while soil moisture is already low.',
      });
      recs.push('Plan irrigation proactively rather than waiting for visible wilting.');
    } else {
      rainScore = 85;
    }
    scoreParts.push(rainScore);
  }

  // 4. Overall score
  const overall = scoreParts.length
    ? Math.round(scoreParts.reduce((a, b) => a + b, 0) / scoreParts.length)
    : null;

  let statusLabel = 'Select field to begin';
  let statusColor = '#9aa8a0';
  if (overall != null) {
    if (overall >= 75) {
      statusLabel = 'Healthy';
      statusColor = '#1e7a3d';
    } else if (overall >= 55) {
      statusLabel = 'Moderate Stress';
      statusColor = '#c98a1a';
    } else {
      statusLabel = 'High Stress — Attention Needed';
      statusColor = '#c1362b';
    }
  }

  // 5. Stress-pattern likelihood
  let stressLikelihood: number | null = null;
  if (overall != null) {
    const stressedPct = input.pctStressed ?? 0;
    stressLikelihood = Math.max(0, Math.min(100, (100 - overall) * 0.7 + stressedPct * 0.4));
    if (stressLikelihood > 55) {
      flags.push({
        sev: stressLikelihood > 75 ? 'high' : 'med',
        title: 'Elevated stress-pattern likelihood',
        text: `Computed as 0.7×(100−health score) + 0.4×(stressed-pixel %) = ${stressLikelihood.toFixed(0)}%. Flags pattern consistent with physiological stress — in-person field check advised.`,
      });
      recs.push(
        stressLikelihood > 75
          ? 'Prioritize an in-person or drone inspection of this field within the next few days.'
          : 'Keep an eye on this field on your next routine visit — the pattern is mild but worth confirming.'
      );
    }
  }

  // 6. Yield heuristic
  let yieldEstimate = null;
  if (overall != null) {
    const perHa = Number((profile.baseYield * (overall / 100)).toFixed(2));
    const total = input.areaHa ? Number((perHa * input.areaHa).toFixed(1)) : null;
    yieldEstimate = {
      perHa,
      total,
      baseYield: profile.baseYield,
    };
  }

  // Default recommendation if none triggered
  const uniqRecs = Array.from(new Set(recs));
  if (!uniqRecs.length && overall != null) {
    uniqRecs.push('Continue routine monitoring — field indicators look healthy.');
  }

  return {
    healthScore: overall,
    statusLabel,
    statusColor,
    stressLikelihood: stressLikelihood != null ? Math.round(stressLikelihood) : null,
    yieldEstimate,
    flags,
    recommendations: uniqRecs,
  };
}

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '../../constants/theme';
import { ImageAnalysisResult } from '../../services/imageAnalysisService';

interface Props {
  analysis: ImageAnalysisResult | null;
  yieldEstimate: {
    perHa: number;
    total: number | null;
    baseYield: number;
  } | null;
  stressLikelihood: number | null;
}

export const CanopyAnalysisCard: React.FC<Props> = ({
  analysis,
  yieldEstimate,
  stressLikelihood,
}) => {
  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <Text style={styles.cardTitle}>AI CANOPY ANALYSIS (COMPUTED)</Text>
        <Text style={styles.badge}>
          {analysis ? `Confidence ${analysis.confidence}%` : 'Awaiting image'}
        </Text>
      </View>

      <View style={styles.grid}>
        <View style={styles.box}>
          <Text style={styles.label}>Vegetation coverage</Text>
          <Text style={[styles.value, { color: Colors.primary }]}>
            {analysis ? `${analysis.pctHealthy}%` : '--'}
          </Text>
        </View>

        <View style={styles.box}>
          <Text style={styles.label}>Stressed / yellowing</Text>
          <Text style={[styles.value, { color: Colors.accent }]}>
            {analysis ? `${analysis.pctStressed}%` : '--'}
          </Text>
        </View>

        <View style={styles.box}>
          <Text style={styles.label}>Bare soil coverage</Text>
          <Text style={[styles.value, { color: '#8A5A32' }]}>
            {analysis ? `${analysis.pctBare}%` : '--'}
          </Text>
        </View>

        <View style={styles.box}>
          <Text style={styles.label}>Standing water</Text>
          <Text style={[styles.value, { color: Colors.info }]}>
            {analysis ? `${analysis.pctWater}%` : '--'}
          </Text>
        </View>

        <View style={styles.box}>
          <Text style={styles.label}>Canopy blob count</Text>
          <Text style={styles.value}>
            {analysis ? analysis.blobCount : '--'}
          </Text>
        </View>

        <View style={styles.box}>
          <Text style={styles.label}>Yield projection</Text>
          <Text style={[styles.value, { color: Colors.primaryDark }]}>
            {yieldEstimate ? `${yieldEstimate.perHa} t/ha` : '--'}
          </Text>
          {yieldEstimate?.total != null && (
            <Text style={styles.subValue}>({yieldEstimate.total} t total)</Text>
          )}
        </View>
      </View>

      <View style={styles.noteBox}>
        <Text style={styles.noteText}>
          {analysis
            ? `Mean VARI index = ${analysis.avgVari} (Visible Atmospherically Resistant Index). Canopy texture score = ${analysis.textureScore}/100. Yield is a linear heuristic (${yieldEstimate?.baseYield || '--'} t/ha base × health score), not a certified insurance model.`
            : 'Capture or upload a canopy photo to run instant client-side pixel segmentation (VARI, k-means, and canopy edge detection).'}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    paddingBottom: 8,
  },
  cardTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: Colors.primaryDark,
  },
  badge: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.text.muted,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  box: {
    width: '48.5%',
    backgroundColor: Colors.background,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  label: {
    fontSize: 11,
    color: Colors.text.muted,
    marginBottom: 4,
  },
  value: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  subValue: {
    fontSize: 11,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  noteBox: {
    marginTop: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
  },
  noteText: {
    fontSize: 11,
    color: Colors.text.muted,
    lineHeight: 15,
  },
});

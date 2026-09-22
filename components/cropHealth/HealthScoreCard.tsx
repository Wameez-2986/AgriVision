import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '../../constants/theme';
import { ShieldAlert, ShieldCheck, AlertTriangle } from 'lucide-react-native';

interface Props {
  score: number | null;
  statusLabel: string;
  statusColor: string;
  cropName: string;
  stressLikelihood?: number | null;
}

export const HealthScoreCard: React.FC<Props> = ({
  score,
  statusLabel,
  statusColor,
  cropName,
  stressLikelihood,
}) => {
  const getIcon = () => {
    if (score == null) return null;
    if (score >= 75) return <ShieldCheck size={20} color="#fff" />;
    if (score >= 55) return <AlertTriangle size={20} color="#fff" />;
    return <ShieldAlert size={20} color="#fff" />;
  };

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <Text style={styles.cardTitle}>CROP HEALTH SCORE</Text>
        <Text style={styles.cropBadge}>{cropName}</Text>
      </View>

      <View style={styles.contentRow}>
        <View style={[styles.circle, { backgroundColor: statusColor }]}>
          <Text style={styles.scoreText}>{score != null ? score : '--'}</Text>
          {getIcon() && <View style={styles.iconWrap}>{getIcon()}</View>}
        </View>

        <View style={styles.metaCol}>
          <Text style={[styles.statusText, { color: statusColor }]}>
            {statusLabel}
          </Text>
          <Text style={styles.descText}>
            Combines canopy vegetation index, live topsoil moisture, and 3-day rainfall outlook.
          </Text>
          {stressLikelihood != null && (
            <View style={styles.stressRow}>
              <Text style={styles.stressLabel}>Stress-pattern likelihood: </Text>
              <Text
                style={[
                  styles.stressVal,
                  { color: stressLikelihood > 55 ? Colors.error : Colors.primary },
                ]}
              >
                {stressLikelihood}%
              </Text>
            </View>
          )}
        </View>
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
  cropBadge: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text.secondary,
    backgroundColor: Colors.background,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  circle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
    elevation: 3,
  },
  scoreText: {
    fontSize: 26,
    fontWeight: '800',
    color: '#fff',
  },
  iconWrap: {
    position: 'absolute',
    bottom: 4,
  },
  metaCol: {
    flex: 1,
  },
  statusText: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  descText: {
    fontSize: 12,
    color: Colors.text.muted,
    lineHeight: 16,
  },
  stressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  stressLabel: {
    fontSize: 12,
    color: Colors.text.secondary,
  },
  stressVal: {
    fontSize: 12,
    fontWeight: '700',
  },
});

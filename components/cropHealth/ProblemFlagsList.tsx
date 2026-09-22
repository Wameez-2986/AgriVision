import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '../../constants/theme';
import { ProblemFlag } from '../../utils/cropHealthEngine';
import { AlertCircle, CheckCircle2, AlertTriangle } from 'lucide-react-native';

interface Props {
  flags: ProblemFlag[];
  recommendations: string[];
}

export const ProblemFlagsList: React.FC<Props> = ({ flags, recommendations }) => {
  const getFlagIcon = (sev: string) => {
    if (sev === 'high') return <AlertCircle size={18} color={Colors.error} />;
    if (sev === 'med') return <AlertTriangle size={18} color={Colors.accent} />;
    return <CheckCircle2 size={18} color={Colors.primary} />;
  };

  return (
    <View style={styles.container}>
      {/* Problems Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>⚠️ PROBLEMS DETECTED</Text>
        {flags.length === 0 ? (
          <View style={[styles.flagItem, styles.flagLow]}>
            <CheckCircle2 size={18} color={Colors.primary} />
            <View style={styles.flagTextWrap}>
              <Text style={styles.flagTitle}>No major problems detected</Text>
              <Text style={styles.flagBody}>Field indicators look normal based on current satellite & sensor data.</Text>
            </View>
          </View>
        ) : (
          flags.map((flag, idx) => {
            const flagStyle =
              flag.sev === 'high'
                ? styles.flagHigh
                : flag.sev === 'med'
                ? styles.flagMed
                : styles.flagLow;
            return (
              <View key={idx} style={[styles.flagItem, flagStyle]}>
                {getFlagIcon(flag.sev)}
                <View style={styles.flagTextWrap}>
                  <Text style={styles.flagTitle}>{flag.title}</Text>
                  <Text style={styles.flagBody}>{flag.text}</Text>
                </View>
              </View>
            );
          })
        )}
      </View>

      {/* Recommendations Card */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>✅ RECOMMENDATIONS</Text>
        {recommendations.length === 0 ? (
          <Text style={styles.emptyText}>—</Text>
        ) : (
          recommendations.map((rec, idx) => (
            <View key={idx} style={styles.recItem}>
              <Text style={styles.recNumber}>{idx + 1}.</Text>
              <Text style={styles.recBody}>{rec}</Text>
            </View>
          ))
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 4,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 16,
    marginVertical: 6,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: Colors.primaryDark,
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    paddingBottom: 8,
  },
  flagItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 10,
    borderRadius: 10,
    marginBottom: 8,
    borderLeftWidth: 4,
  },
  flagHigh: {
    backgroundColor: '#FDECEA',
    borderLeftColor: Colors.error,
  },
  flagMed: {
    backgroundColor: '#FFF6E6',
    borderLeftColor: Colors.accent,
  },
  flagLow: {
    backgroundColor: Colors.primaryLight,
    borderLeftColor: Colors.primary,
  },
  flagTextWrap: {
    flex: 1,
  },
  flagTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text.primary,
    marginBottom: 2,
  },
  flagBody: {
    fontSize: 12,
    color: Colors.text.secondary,
    lineHeight: 16,
  },
  recItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
    gap: 8,
  },
  recNumber: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primary,
    minWidth: 16,
  },
  recBody: {
    fontSize: 13,
    color: Colors.text.primary,
    flex: 1,
    lineHeight: 18,
  },
  emptyText: {
    fontSize: 13,
    color: Colors.text.muted,
  },
});

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { PriceRecord } from '../services/marketModels';
import { Colors } from '../constants/theme';

interface MandiCompareChartProps {
  records: PriceRecord[];
  commodity: string;
}

export const MandiCompareChart: React.FC<MandiCompareChartProps> = ({ records, commodity }) => {
  if (records.length === 0) {
    return (
      <View style={styles.fallback}>
        <Text style={styles.fallbackText}>No regional mandi comparisons available</Text>
      </View>
    );
  }

  // Get the absolute maximum modal price to represent 100% of the bar width
  const maxPrice = Math.max(...records.map((r) => r.modalPrice), 1);

  return (
    <View style={styles.container}>
      {records.slice(0, 5).map((item, index) => {
        const percentage = Math.max(15, (item.modalPrice / maxPrice) * 100);
        const isBestMandi = index === 0;

        return (
          <View key={item.id || `comp-${index}`} style={styles.row}>
            <View style={styles.labelRow}>
              <Text style={styles.mandiName} numberOfLines={1}>
                {item.market} <Text style={styles.districtText}>({item.district}, {item.state})</Text>
              </Text>
              <Text style={[styles.priceText, isBestMandi && styles.bestPriceText]}>
                ₹{item.modalPrice}
              </Text>
            </View>

            <View style={styles.barContainer}>
              <View
                style={[
                  styles.barFill,
                  {
                    width: `${percentage}%`,
                    backgroundColor: isBestMandi ? Colors.primary : Colors.secondary,
                  },
                ]}
              />
            </View>

            <View style={styles.metaRow}>
              <Text style={styles.varietyLabel}>{item.variety}</Text>
              <Text style={styles.arrivalDateLabel}>Date: {item.arrivalDate}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  row: {
    marginBottom: 16,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  mandiName: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text.primary,
    flex: 1,
    marginRight: 10,
  },
  districtText: {
    fontSize: 11,
    color: Colors.text.secondary,
    fontWeight: 'normal',
  },
  priceText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text.secondary,
  },
  bestPriceText: {
    color: Colors.primary,
  },
  barContainer: {
    height: 8,
    backgroundColor: '#F5F5F5',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 4,
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  varietyLabel: {
    fontSize: 11,
    color: Colors.text.secondary,
    fontStyle: 'italic',
  },
  arrivalDateLabel: {
    fontSize: 11,
    color: Colors.text.secondary,
  },
  fallback: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#F9F9F9',
    borderRadius: 16,
  },
  fallbackText: {
    color: '#888888',
    fontSize: 14,
  },
});

export default MandiCompareChart;

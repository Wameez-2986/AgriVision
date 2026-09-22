import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '../../constants/theme';
import { Thermometer, Droplets, Wind, CloudRain, Sprout } from 'lucide-react-native';
import { WeatherAndSoilData } from '../../services/cropHealthService';

interface Props {
  data: WeatherAndSoilData | null;
  isLoading?: boolean;
}

export const WeatherSoilCard: React.FC<Props> = ({ data, isLoading }) => {
  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <Text style={styles.cardTitle}>LIVE WEATHER & SOIL (OPEN-METEO)</Text>
        <Text style={styles.liveTag}>{isLoading ? 'Updating…' : '● Live'}</Text>
      </View>

      <View style={styles.grid}>
        <View style={styles.box}>
          <View style={styles.boxHeader}>
            <Thermometer size={14} color={Colors.text.muted} />
            <Text style={styles.label}>Air temp</Text>
          </View>
          <Text style={styles.value}>{data ? `${data.temp.toFixed(1)}°C` : '--'}</Text>
        </View>

        <View style={styles.box}>
          <View style={styles.boxHeader}>
            <Droplets size={14} color={Colors.text.muted} />
            <Text style={styles.label}>Humidity</Text>
          </View>
          <Text style={styles.value}>{data ? `${data.humidity}%` : '--'}</Text>
        </View>

        <View style={styles.box}>
          <View style={styles.boxHeader}>
            <Wind size={14} color={Colors.text.muted} />
            <Text style={styles.label}>Wind speed</Text>
          </View>
          <Text style={styles.value}>{data ? `${data.windSpeed} km/h` : '--'}</Text>
        </View>

        <View style={styles.box}>
          <View style={styles.boxHeader}>
            <CloudRain size={14} color={Colors.text.muted} />
            <Text style={styles.label}>Rain now</Text>
          </View>
          <Text style={styles.value}>{data ? `${data.rainNow} mm` : '--'}</Text>
        </View>

        <View style={[styles.box, styles.highlightBox]}>
          <View style={styles.boxHeader}>
            <Sprout size={14} color={Colors.primary} />
            <Text style={[styles.label, { color: Colors.primaryDark, fontWeight: '600' }]}>
              Soil moisture (0–7cm)
            </Text>
          </View>
          <Text style={[styles.value, { color: Colors.primaryDark }]}>
            {data ? `${data.soilMoisturePct}%` : '--'}
          </Text>
        </View>

        <View style={styles.box}>
          <View style={styles.boxHeader}>
            <Thermometer size={14} color={Colors.accent} />
            <Text style={styles.label}>Soil temp</Text>
          </View>
          <Text style={styles.value}>{data ? `${data.soilTemp}°C` : '--'}</Text>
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
  liveTag: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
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
  highlightBox: {
    backgroundColor: Colors.primaryLight + '70',
    borderColor: Colors.primary + '30',
  },
  boxHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  label: {
    fontSize: 11,
    color: Colors.text.muted,
  },
  value: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text.primary,
  },
});

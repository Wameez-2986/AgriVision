import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Cloud, Sun, CloudRain, CloudLightning } from 'lucide-react-native';
import { Colors } from '../constants/theme';

import { useTranslation } from 'react-i18next';

export const WeatherIcon = ({ icon, size = 24, color = Colors.primary }: { icon: string, size?: number, color?: string }) => {
  switch (icon) {
    case 'sun': return <Sun size={size} color={color} />;
    case 'cloud-rain': return <CloudRain size={size} color={color} />;
    case 'cloud-lightning': return <CloudLightning size={size} color={color} />;
    case 'cloud-sun':
    case 'cloud':
    default: return <Cloud size={size} color={color} />;
  }
};

export const WeatherDayCard = ({ item }: { item: any }) => {
  const { t } = useTranslation();
  const translatedDay = t(`weather.days.${item.day}`, { defaultValue: item.day });

  return (
    <View style={styles.card}>
      <Text style={styles.day}>{translatedDay}</Text>
      <WeatherIcon icon={item.icon} size={32} color={Colors.primary} />
      <View style={styles.temps}>
        <Text style={styles.max}>{item.max}°</Text>
        <Text style={styles.min}>{item.min}°</Text>
      </View>
      <Text style={styles.rain}>{item.rainfall}mm</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginRight: 12,
    minWidth: 80,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  day: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text.secondary,
    marginBottom: 8,
  },
  temps: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
    marginBottom: 4,
  },
  max: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  min: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.text.secondary,
    marginTop: 2,
  },
  rain: {
    fontSize: 12,
    color: '#0288D1',
    fontWeight: '600',
  }
});

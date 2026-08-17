import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, FlatList, Alert, TouchableOpacity } from 'react-native';
import * as Location from 'expo-location';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../../constants/theme';
import { api } from '../../services/api';
import { WeatherIcon, WeatherDayCard } from '../../components/WeatherCard';
import { Wind, Droplets, ThermometerSun, MapPin, ArrowLeft } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

export const WeatherScreen = ({ navigation }: any) => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [locationName, setLocationName] = useState(t('common.loading'));
  const [weatherData, setWeatherData] = useState<any>(null);

  useEffect(() => {
    (async () => {
      try {
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setErrorMsg('location_permission');
          setLoading(false);
          return;
        }

        let location = await Location.getCurrentPositionAsync({});
        const lat = location.coords.latitude;
        const lon = location.coords.longitude;

        let geoCode = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lon });
        if (geoCode.length > 0) {
          setLocationName(`${geoCode[0].city || geoCode[0].district}, ${geoCode[0].region}`);
        }

        const data = await api.getWeather(lat, lon);
        setWeatherData(data);
      } catch (err: any) {
        setErrorMsg('network');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const renderHeader = () => (
    <View style={styles.topNav}>
      <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} accessibilityLabel={t('accessibility.back_button')}>
        <ArrowLeft size={24} color={Colors.text.primary} />
      </TouchableOpacity>
      <Text style={styles.navTitle}>{t('weather.weatherForecast')}</Text>
      <View style={{ width: 40 }} />
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        {renderHeader()}
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>{t('weather.fetchingWeatherData')}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (errorMsg || !weatherData) {
    const renderedError =
      errorMsg === 'location_permission'
        ? t('permissions.location_needed', { defaultValue: 'Location permission is required to fetch local weather.' })
        : errorMsg === 'network'
        ? t('errors.network', { defaultValue: 'Unable to fetch weather data. Please check your connection and try again.' })
        : (errorMsg || t('errors.network', { defaultValue: 'Unable to load weather forecast.' }));

    return (
      <SafeAreaView style={styles.container}>
        {renderHeader()}
        <View style={styles.center}>
          <Text style={styles.errorText}>{renderedError}</Text>
        </View>
      </SafeAreaView>
    );
  }

  const { current, forecast } = weatherData;

  return (
    <SafeAreaView style={styles.container}>
      {renderHeader()}
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 140 }}>
      <View style={styles.heroCard}>
        <View style={styles.locationRow}>
          <MapPin color="#fff" size={20} />
          <Text style={styles.locationText}>{locationName}</Text>
        </View>
        
        <View style={styles.heroMain}>
          <WeatherIcon icon={current.icon} size={84} color="#fff" />
          <View style={styles.heroTemp}>
            <Text style={styles.tempLarge}>{current.temp}°</Text>
            <Text style={styles.descLarge}>{current.description}</Text>
          </View>
        </View>

        <View style={styles.heroStats}>
          <View style={styles.statItem}>
            <View style={{ marginBottom: 4 }}><ThermometerSun color="#fff" size={24} /></View>
            <Text style={styles.statLabel}>{t('weather.feelsLike')}</Text>
            <Text style={styles.statValue}>{current.feelsLike}°</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <View style={{ marginBottom: 4 }}><Droplets color="#fff" size={24} /></View>
            <Text style={styles.statLabel}>{t('weather.humidity')}</Text>
            <Text style={styles.statValue}>{current.humidity}%</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <View style={{ marginBottom: 4 }}><Wind color="#fff" size={24} /></View>
            <Text style={styles.statLabel}>{t('weather.wind')}</Text>
            <Text style={styles.statValue}>{current.windSpeed} {t('weather.speedUnit', { defaultValue: 'km/h' })}</Text>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('weather.sevenDayForecast')}</Text>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={forecast}
          keyExtractor={(item) => item.day}
          renderItem={({ item }) => <WeatherDayCard item={item} />}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}
        />
      </View>
    </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: Colors.card,
  },
  backBtn: {
    padding: 4,
  },
  navTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  loadingText: {
    marginTop: 16,
    color: Colors.text.secondary,
    fontSize: 16,
  },
  errorText: {
    color: '#F44336',
    fontSize: 16,
    fontWeight: '600',
  },
  heroCard: {
    margin: 16,
    padding: 24,
    borderRadius: 24,
    backgroundColor: Colors.primary,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 24,
  },
  locationText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  heroMain: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 32,
    paddingHorizontal: 16,
  },
  heroTemp: {
    alignItems: 'flex-end',
  },
  tempLarge: {
    fontSize: 64,
    fontWeight: 'bold',
    color: '#fff',
    lineHeight: 70,
  },
  descLarge: {
    fontSize: 18,
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '500',
  },
  heroStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 16,
    padding: 16,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statDivider: {
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  statLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
    marginTop: 8,
    marginBottom: 4,
  },
  statValue: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  section: {
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.text.primary,
    marginHorizontal: 16,
    marginBottom: 16,
  }
});

import React from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
  ShoppingCart, 
  Building2, 
  Sun, 
  Newspaper, 
  Scan, 
  Box, 
  TrendingUp,
  Sprout
} from 'lucide-react-native';
import { Colors } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useWeather } from '../../hooks/useQueries';
import { WeatherIcon } from '../../components/WeatherCard';
import { useTranslation } from 'react-i18next';

const DASHBOARD_MENU = [
  { id: '1', titleKey: 'dashboard.marketplace', icon: ShoppingCart, screen: 'Market' },
  { id: '2', titleKey: 'dashboard.subsidies', icon: Building2, screen: 'Subsidies' },
  { id: '3', titleKey: 'dashboard.weather', icon: Sun, screen: 'Weather' },
  { id: '4', titleKey: 'dashboard.agriNews', icon: Newspaper, screen: 'News' },
  { id: '5', titleKey: 'dashboard.diseaseDetection', icon: Scan, screen: 'DiseaseDetection' },
  { id: '8', titleKey: 'dashboard.cropHealth', icon: Sprout, screen: 'CropHealthMonitor' },
  { id: '6', titleKey: 'dashboard.myProducts', icon: Box, screen: 'MyProducts' },
  { id: '7', titleKey: 'dashboard.marketIntelligence', icon: TrendingUp, screen: 'MarketIntelligence' },
];

const getMiddleName = (fullName?: string, fallback: string = 'Farmer'): string => {
  if (!fullName) return fallback;
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 3) {
    return parts[1];
  }
  return parts[0] || fallback;
};

export const DashboardScreen = ({ navigation }: any) => {
  const { user } = useAuth();
  const { t } = useTranslation();
  const { data: weatherData, isLoading: isWeatherLoading } = useWeather(21.2514, 81.6296); // Raipur coords

  const renderCard = ({ item }: { item: typeof DASHBOARD_MENU[0] }) => {
    const IconComponent = item.icon;
    return (
      <TouchableOpacity 
        style={styles.card} 
        onPress={() => navigation.navigate(item.screen)}
      >
        <View style={styles.iconContainer}>
          <IconComponent size={32} color={Colors.primary} />
        </View>
        <Text style={styles.cardTitle}>{t(item.titleKey)}</Text>
      </TouchableOpacity>
    );
  };

  const currentWeather = weatherData?.current;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.greetingContainer} 
          onPress={() => navigation.navigate('Profile')}
        >
          <Text style={styles.greeting}>{t('dashboard.greeting')},</Text>
          <Text style={styles.name} numberOfLines={1} ellipsizeMode="tail">
            {getMiddleName(user?.fullName, t('profile.roles.farmer', { defaultValue: 'Farmer' }))} 👋
          </Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.weatherWidget}
          onPress={() => navigation.navigate('Weather')}
        >
          {isWeatherLoading ? (
            <ActivityIndicator color={Colors.primary} />
          ) : (
            <>
              <WeatherIcon icon={currentWeather?.icon || '01d'} size={28} color={Colors.primary} />
              <View style={styles.weatherInfo}>
                <Text style={styles.temp}>{currentWeather?.temp || '--'}°C</Text>
                <Text style={styles.weatherDesc} numberOfLines={1}>{currentWeather?.description || 'N/A'}</Text>
              </View>
            </>
          )}
        </TouchableOpacity>
      </View>

      <FlatList
        data={DASHBOARD_MENU}
        keyExtractor={item => item.id}
        numColumns={2}
        contentContainerStyle={[styles.grid, { paddingBottom: 140 }]}
        columnWrapperStyle={styles.columnWrapper}
        renderItem={renderCard}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    backgroundColor: Colors.card,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 5,
    marginBottom: 20,
  },
  greetingContainer: {
    flex: 1,
    marginRight: 12,
  },
  greeting: {
    fontSize: 16,
    color: Colors.text.secondary,
    marginBottom: 4,
  },
  name: {
    fontSize: 22,
    fontWeight: 'bold',
    color: Colors.text.primary,
  },
  weatherWidget: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    padding: 10,
    borderRadius: 16,
    gap: 8,
    minWidth: 100,
    flexShrink: 0,
  },
  weatherInfo: {
    alignItems: 'center',
  },
  temp: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Colors.text.primary,
  },
  weatherDesc: {
    fontSize: 10,
    color: Colors.text.secondary,
    maxWidth: 60,
  },
  grid: {
    padding: 16,
  },
  columnWrapper: {
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  card: {
    width: '48%',
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
    aspectRatio: 1,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text.primary,
    textAlign: 'center',
  }
});

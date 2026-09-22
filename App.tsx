import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import './i18n'; // Import i18n before everything else
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Colors } from './constants/theme';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Home, ShoppingBag, Users, User, Newspaper, MapPin } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { SplashScreen } from './components/SplashScreen';

// Screens
import { RoleSelectionScreen } from './screens/auth/RoleSelectionScreen';
import { LoginScreen } from './screens/auth/LoginScreen';
import { SignUpScreen } from './screens/auth/SignUpScreen';
import { ForgotPasswordScreen } from './screens/auth/ForgotPasswordScreen';
import { ResetPasswordScreen } from './screens/auth/ResetPasswordScreen';
import { ClerkProvider } from '@clerk/clerk-expo';
import * as SecureStore from 'expo-secure-store';

const tokenCache = {
  async getToken(key: string) {
    try {
      return SecureStore.getItemAsync(key);
    } catch (err) {
      return null;
    }
  },
  async saveToken(key: string, value: string) {
    try {
      return SecureStore.setItemAsync(key, value);
    } catch (err) {
      return;
    }
  },
};
import { KYCForm } from './screens/farmer/KYCForm';
import { DashboardScreen } from './screens/farmer/DashboardScreen';
import { MarketplaceScreen } from './screens/farmer/MarketplaceScreen';
import { NewsScreen } from './screens/farmer/NewsScreen';
import { ProfileScreen } from './screens/farmer/ProfileScreen';
import { BuyerProductsScreen } from './screens/buyer/BuyerProductsScreen';
import { FarmersListScreen } from './screens/buyer/FarmersListScreen';
import { FarmerDetailScreen } from './screens/buyer/FarmerDetailScreen';
import { MapScreen } from './screens/buyer/MapScreen';

// Missing Farmer Screens
import { DiseaseDetectionScreen } from './screens/farmer/DiseaseDetectionScreen';
import { CropHealthMonitorScreen } from './screens/farmer/CropHealthMonitorScreen';
import { MyProductsScreen } from './screens/farmer/MyProductsScreen';
import { AddProductScreen } from './screens/farmer/AddProductScreen';
import { EditProductScreen } from './screens/farmer/EditProductScreen';
import { WeatherScreen } from './screens/farmer/WeatherScreen';
import { SubsidiesScreen } from './screens/farmer/SubsidiesScreen';
import { SubsidyDetailScreen } from './screens/farmer/SubsidyDetailScreen';
import { PrivacyPolicyScreen } from './screens/legal/PrivacyPolicyScreen';
import { TermsOfUseScreen } from './screens/legal/TermsOfUseScreen';

// Market Intelligence Feature Screens
import { MarketIntelligenceDashboard } from './screens/farmer/MarketIntelligenceDashboard';
import { CommodityDetailScreen } from './screens/farmer/CommodityDetailScreen';
import { PriceAlertsScreen } from './screens/farmer/PriceAlertsScreen';
import { MandiMapViewScreen } from './screens/farmer/MandiMapViewScreen';
import {
  setupForegroundNotificationHandler,
  setupNotificationResponseHandler,
} from './services/notificationService';

const Stack = createNativeStackNavigator();
const Tab = createMaterialTopTabNavigator();
const queryClient = new QueryClient();

const TAB_BAR_STYLE = {
  position: 'absolute' as const,
  bottom: 40, // Moved up as requested
  left: 20,
  right: 20,
  elevation: 12,
  backgroundColor: '#ffffff',
  borderRadius: 24,
  height: 80,
  paddingBottom: 12,
  paddingTop: 8,
  shadowColor: Colors.primary,
  shadowOffset: { width: 0, height: 8 },
  shadowOpacity: 0.15,
  shadowRadius: 15,
  borderWidth: 1,
  borderColor: Colors.border + '30',
};

const TAB_SCREEN_OPTIONS = {
  tabBarIndicatorStyle: { display: 'none' as const },
  tabBarLabelStyle: { fontSize: 11, fontWeight: '700' as const, textTransform: 'none' as const, marginTop: 4 },
  tabBarActiveTintColor: Colors.primary,
  tabBarInactiveTintColor: Colors.text.secondary,
  tabBarStyle: TAB_BAR_STYLE,
};

// Farmer Bottom Tabs
const FarmerTabs = () => {
  const { t } = useTranslation();
  return (
    <Tab.Navigator tabBarPosition="bottom" screenOptions={TAB_SCREEN_OPTIONS}>
      <Tab.Screen 
        name="Home" 
        component={DashboardScreen} 
        options={{ 
          tabBarLabel: t('Home'),
          tabBarIcon: ({ color }: any) => <Home size={22} color={color} />
        }} 
      />
      <Tab.Screen 
        name="Profile" 
        component={ProfileScreen} 
        options={{ 
          tabBarLabel: t('Profile'),
          tabBarIcon: ({ color }: any) => <User size={22} color={color} />
        }} 
      />
    </Tab.Navigator>
  );
};

// Buyer Bottom Tabs
const BuyerTabs = () => {
  const { t } = useTranslation();
  return (
    <Tab.Navigator tabBarPosition="bottom" screenOptions={TAB_SCREEN_OPTIONS}>
      <Tab.Screen 
        name="Products" 
        component={BuyerProductsScreen} 
        options={{ 
          tabBarLabel: 'Products',
          tabBarIcon: ({ color }: any) => <ShoppingBag size={22} color={color} />
        }} 
      />
      <Tab.Screen 
        name="Farmers" 
        component={FarmersListScreen} 
        options={{ 
          tabBarLabel: 'Farmers',
          tabBarIcon: ({ color }: any) => <Users size={22} color={color} />
        }} 
      />
      <Tab.Screen 
        name="Map" 
        component={MapScreen} 
        options={{ 
          tabBarLabel: 'Map',
          tabBarIcon: ({ color }: any) => <MapPin size={22} color={color} />
        }} 
      />
      <Tab.Screen 
        name="Profile" 
        component={ProfileScreen} 
        options={{ 
          tabBarLabel: t('Profile'),
          tabBarIcon: ({ color }: any) => <User size={22} color={color} />
        }} 
      />
    </Tab.Navigator>
  );
};

const RootNavigator = () => {
  const { user, isLoading, token } = useAuth();
  const [isSplashFinished, setIsSplashFinished] = useState(false);

  if (isLoading || !isSplashFinished) {
    return <SplashScreen isLoading={isLoading} onFinish={() => setIsSplashFinished(true)} />;
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!token ? (
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="SignUp" component={SignUpScreen} />
          <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
          <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
        </>
      ) : !user?.role ? (
        <Stack.Screen name="RoleSelection" component={RoleSelectionScreen} />
      ) : user?.role === 'buyer' ? (
        <>
          <Stack.Screen name="BuyerTabs" component={BuyerTabs} />
          <Stack.Screen name="FarmerDetail" component={FarmerDetailScreen} />
        </>
      ) : (
        <>
          {!user?.isKycComplete ? (
            <Stack.Screen name="KYCForm" component={KYCForm} />
          ) : (
            <>
              <Stack.Screen name="FarmerTabs" component={FarmerTabs} />
              <Stack.Screen name="Market" component={MarketplaceScreen} />
              <Stack.Screen name="News" component={NewsScreen} />
              <Stack.Screen name="DiseaseDetection" component={DiseaseDetectionScreen} />
              <Stack.Screen name="CropHealthMonitor" component={CropHealthMonitorScreen} />
              <Stack.Screen name="MyProducts" component={MyProductsScreen} />
              <Stack.Screen name="AddProduct" component={AddProductScreen} />
              <Stack.Screen name="AddProductScreen" component={AddProductScreen} />
              <Stack.Screen name="EditProduct" component={EditProductScreen} />
              <Stack.Screen name="EditProductScreen" component={EditProductScreen} />
              <Stack.Screen name="Weather" component={WeatherScreen} />
              <Stack.Screen name="WeatherScreen" component={WeatherScreen} />
              <Stack.Screen name="Subsidies" component={SubsidiesScreen} />
              <Stack.Screen name="SubsidiesScreen" component={SubsidiesScreen} />
              <Stack.Screen name="SubsidyDetail" component={SubsidyDetailScreen} />
              <Stack.Screen name="SubsidyDetailScreen" component={SubsidyDetailScreen} />
              
              <Stack.Screen name="MarketIntelligence" component={MarketIntelligenceDashboard} />
              <Stack.Screen name="CommodityDetail" component={CommodityDetailScreen} />
              <Stack.Screen name="PriceAlerts" component={PriceAlertsScreen} />
              <Stack.Screen name="MandiMapView" component={MandiMapViewScreen} />
            </>
          )}
        </>
      )}
      <Stack.Screen name="PrivacyPolicy" component={PrivacyPolicyScreen} />
      <Stack.Screen name="TermsOfUse" component={TermsOfUseScreen} />
    </Stack.Navigator>
  );
};

import * as Notifications from 'expo-notifications';

const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY!;

if (!publishableKey) {
  throw new Error('EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY is not defined in your environment variables.');
}

// Helper to defer and handle launch notifications alongside regular notifications
const NotificationSetup = ({ navigationRef }: { navigationRef: any }) => {
  const { user, token } = useAuth();

  useEffect(() => {
    // Show notifications as banners when app is in the foreground
    setupForegroundNotificationHandler();

    // Navigate to the correct screen when user taps a notification
    const responseSub = setupNotificationResponseHandler(navigationRef.current);

    let isCancelled = false;
    const checkLaunchNotification = async () => {
      // Defer until navigation is ready and auth state shows buyer routes are mounted
      while (!navigationRef.current?.isReady() || !token || user?.role !== 'buyer') {
        if (isCancelled) return;
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      if (isCancelled) return;

      const lastResponse = await Notifications.getLastNotificationResponseAsync();
      if (lastResponse) {
        console.log('[Debug] Processing launch notification response:', lastResponse);
        const screen = lastResponse.notification.request.content.data?.screen;
        if (screen === 'Products' && navigationRef.current) {
          try {
            navigationRef.current.navigate('BuyerTabs', { screen: 'Products' });
          } catch (err) {
            console.warn('Launch notification navigation failed:', err);
          }
        }
      }
    };

    checkLaunchNotification();

    return () => {
      isCancelled = true;
      responseSub.remove();
    };
  }, [user, token]);

  return null;
};

export default function App() {
  const navigationRef = useRef<any>(null);

  return (
    <SafeAreaProvider>
      <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <NavigationContainer ref={navigationRef}>
              <NotificationSetup navigationRef={navigationRef} />
              <RootNavigator />
            </NavigationContainer>
          </AuthProvider>
        </QueryClientProvider>
      </ClerkProvider>
    </SafeAreaProvider>
  );
}

import React from 'react';
import './i18n'; // Import i18n before everything else
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Colors } from './constants/theme';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Home, ShoppingBag, Users, User, Newspaper } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

// Screens
import { SplashScreen } from './screens/SplashScreen';
import { RoleSelectionScreen } from './screens/auth/RoleSelectionScreen';
import { PhoneScreen } from './screens/auth/PhoneScreen';
import { OTPScreen } from './screens/auth/OTPScreen';
import { KYCForm } from './screens/farmer/KYCForm';
import { DashboardScreen } from './screens/farmer/DashboardScreen';
import { MarketplaceScreen } from './screens/farmer/MarketplaceScreen';
import { NewsScreen } from './screens/farmer/NewsScreen';
import { ProfileScreen } from './screens/farmer/ProfileScreen';
import { BuyerProductsScreen } from './screens/buyer/BuyerProductsScreen';
import { FarmersListScreen } from './screens/buyer/FarmersListScreen';
import { FarmerDetailScreen } from './screens/buyer/FarmerDetailScreen';

// Missing Farmer Screens
import { DiseaseDetectionScreen } from './screens/farmer/DiseaseDetectionScreen';
import { MyProductsScreen } from './screens/farmer/MyProductsScreen';
import { AddProductScreen } from './screens/farmer/AddProductScreen';
import { EditProductScreen } from './screens/farmer/EditProductScreen';
import { WeatherScreen } from './screens/farmer/WeatherScreen';
import { SubsidiesScreen } from './screens/farmer/SubsidiesScreen';
import { SubsidyDetailScreen } from './screens/farmer/SubsidyDetailScreen';
import { PrivacyPolicyScreen } from './screens/legal/PrivacyPolicyScreen';
import { TermsOfUseScreen } from './screens/legal/TermsOfUseScreen';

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

  if (isLoading) {
    return <SplashScreen />;
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {!token ? (
        <>
          <Stack.Screen name="RoleSelection" component={RoleSelectionScreen} />
          <Stack.Screen name="Phone" component={PhoneScreen} />
          <Stack.Screen name="OTP" component={OTPScreen} />
        </>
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
            </>
          )}
        </>
      )}
      <Stack.Screen name="PrivacyPolicy" component={PrivacyPolicyScreen} />
      <Stack.Screen name="TermsOfUse" component={TermsOfUseScreen} />
    </Stack.Navigator>
  );
};

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <NavigationContainer>
          <RootNavigator />
        </NavigationContainer>
      </AuthProvider>
    </QueryClientProvider>
  );
}

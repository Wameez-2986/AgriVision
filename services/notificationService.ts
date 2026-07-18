import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { supabase } from './supabaseClient';

// ─────────────────────────────────────────────
// Configure how notifications appear in the foreground
// ─────────────────────────────────────────────
export function setupForegroundNotificationHandler() {
  return Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

// ─────────────────────────────────────────────
// Register device for push notifications & save token to Supabase
// ─────────────────────────────────────────────
export async function registerForPushNotificationsAsync(userId: string): Promise<string | null> {
  try {
    // Android requires a notification channel
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Kisan Seva Notifications',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#2E7D32',
      });
    }

    // Request permission
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('Push notification permission denied');
      return null;
    }

    // Get Expo push token
    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId: '32030d11-d1fc-4205-891c-76b5494d0d6c', // from app.json extra.eas.projectId
    });
    const token = tokenData.data;

    // Persist token in device_tokens table
    const { error: dbError } = await supabase
      .from('device_tokens')
      .upsert({ userId, token, updatedAt: new Date().toISOString() }, { onConflict: 'token' });

    if (dbError) {
      throw new Error('Supabase token registration failed: ' + dbError.message);
    }

    console.log('Push token registered:', token);
    return token;
  } catch (err) {
    console.warn('Failed to register for push notifications:', err);
    return null;
  }
}

// ─────────────────────────────────────────────
// Send push notification to all buyers when new produce is listed
// ─────────────────────────────────────────────
export async function sendProductNotificationToBuyers(product: {
  name: string;
  location: string;
  category?: string;
  price?: number;
  unit?: string;
}) {
  try {
    // Invoke Supabase Edge function securely instead of doing push token queries on the mobile client
    const { data, error } = await supabase.functions.invoke('send-product-notification', {
      body: { product }
    });
    if (error) throw error;
    console.log('Product notification triggered via Edge Function:', data);
  } catch (err) {
    console.warn('Failed to invoke notification Edge Function:', err);
  }
}

// ─────────────────────────────────────────────
// Set up tap-on-notification response handler
// Returns a subscription — call .remove() on cleanup
// ─────────────────────────────────────────────
export function setupNotificationResponseHandler(
  navigation: any
): Notifications.Subscription {
  return Notifications.addNotificationResponseReceivedListener((response) => {
    const screen = response.notification.request.content.data?.screen;
    if (screen === 'Products' && navigation) {
      try {
        // Navigate buyer to the Products tab
        navigation.navigate('BuyerTabs', { screen: 'Products' });
      } catch (err) {
        console.warn('Notification navigation failed:', err);
      }
    }
  });
}

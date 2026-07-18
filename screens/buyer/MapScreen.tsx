import React, { useState, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import * as Location from 'expo-location';
import { useFocusEffect } from '@react-navigation/native';
import {
  MapPin,
  Navigation,
  Users,
  X,
  Layers,
} from 'lucide-react-native';
import { Colors } from '../../constants/theme';
import { useFarmersWithLocation } from '../../hooks/useQueries';
import { haversineDistance, filterByRadius } from '../../utils/mapUtils';

// ─────────────────────────────────────────────────────────────────────────────
// Build the self-contained Leaflet HTML page injected into the WebView.
// Uses OpenStreetMap tile server — zero API key required.
// ─────────────────────────────────────────────────────────────────────────────
const buildLeafletHTML = (
  farmers: any[],
  userLat: number | null,
  userLng: number | null
) => {
  const centerLat = userLat ?? 26.8467;
  const centerLng = userLng ?? 80.9462;
  const zoom = userLat ? 9 : 5;

  const escapeHtmlStr = (val: string) => {
    if (!val) return '';
    return val
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  const markersJS = farmers
    .map((f) => {
      const payload = {
        type: 'FARMER_TAP',
        id: f.id,
        name: escapeHtmlStr(f.fullName),
        crop: escapeHtmlStr(f.primaryCrop),
        district: escapeHtmlStr(f.district),
        state: escapeHtmlStr(f.state),
        lat: Number(f.latitude),
        lng: Number(f.longitude),
      };
      
      const safePayload = JSON.stringify(payload)
        .replace(/</g, '\\u003c')
        .replace(/>/g, '\\u003e');

      return `
        L.marker([${Number(f.latitude)}, ${Number(f.longitude)}], { icon: farmerIcon })
          .addTo(map)
          .on('click', function() {
            window.ReactNativeWebView.postMessage(JSON.stringify(${safePayload}));
          });
      `;
    })
    .join('\n');

  const userMarkerJS =
    userLat != null
      ? `L.circleMarker([${userLat}, ${userLng}], {
          radius: 10,
          fillColor: '#1976D2',
          color: '#fff',
          weight: 3,
          opacity: 1,
          fillOpacity: 0.9
        }).addTo(map).bindTooltip('You are here', { permanent: false });`
      : '';

  return `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body, #map { width: 100%; height: 100%; }
    .leaflet-control-attribution { font-size: 9px; }
  </style>
</head>
<body>
<div id="map"></div>
<script>
  var map = L.map('map', { zoomControl: true }).setView([${centerLat}, ${centerLng}], ${zoom});

  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://openstreetmap.org/copyright">OpenStreetMap contributors</a>'
  }).addTo(map);

  var farmerIcon = L.divIcon({
    className: '',
    html: '<div style="width:32px;height:32px;background:#2E7D32;border:2.5px solid #fff;border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,0.3);font-size:16px;line-height:32px;text-align:center;">🌿</div>',
    iconSize: [32, 32],
    iconAnchor: [16, 32],
  });

  ${markersJS}
  ${userMarkerJS}

  map.on('click', function() {
    window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'MAP_TAP' }));
  });
</script>
</body>
</html>`;
};

// ─────────────────────────────────────────────────────────────────────────────

interface CalloutFarmer {
  id: string;
  name: string;
  crop: string;
  district: string;
  state: string;
  lat: number;
  lng: number;
}

export const MapScreen = ({ navigation }: any) => {
  const { data: farmers, isLoading: farmersLoading } = useFarmersWithLocation();

  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [locationLoading, setLocationLoading] = useState(true);
  const [nearbyOnly, setNearbyOnly] = useState(false);
  const [selectedFarmer, setSelectedFarmer] = useState<CalloutFarmer | null>(null);

  // Fetch user location when the tab is focused
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      const fetchLocation = async () => {
        setLocationLoading(true);
        setLocationError(null);
        try {
          const { status } = await Location.requestForegroundPermissionsAsync();
          if (status !== 'granted') {
            setLocationError('Location permission denied. Showing all farmers.');
            setNearbyOnly(false);
            return;
          }
          const loc = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          if (!cancelled) {
            setUserLocation({ lat: loc.coords.latitude, lng: loc.coords.longitude });
          }
        } catch (e) {
          if (!cancelled) setLocationError('Could not get your location.');
        } finally {
          if (!cancelled) setLocationLoading(false);
        }
      };
      fetchLocation();
      return () => { cancelled = true; };
    }, [])
  );

  const displayedFarmers = (() => {
    if (!farmers) return [];
    if (nearbyOnly && userLocation) {
      return filterByRadius(farmers, userLocation.lat, userLocation.lng, 50);
    }
    return farmers;
  })();

  // Messages from Leaflet WebView
  const handleWebViewMessage = (event: any) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data);
      if (msg.type === 'FARMER_TAP') {
        setSelectedFarmer({
          id: msg.id,
          name: msg.name,
          crop: msg.crop,
          district: msg.district,
          state: msg.state,
          lat: msg.lat,
          lng: msg.lng,
        });
      } else if (msg.type === 'MAP_TAP') {
        setSelectedFarmer(null);
      }
    } catch (_) {}
  };

  const isLoading = locationLoading || farmersLoading;

  const htmlContent = buildLeafletHTML(
    displayedFarmers,
    userLocation?.lat ?? null,
    userLocation?.lng ?? null
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* ── Header ── */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Farmer Map</Text>
          <Text style={styles.headerSub}>
            {displayedFarmers.length} farmer{displayedFarmers.length !== 1 ? 's' : ''} on map
          </Text>
        </View>
        <View style={styles.osmBadge}>
          <Layers size={12} color={Colors.text.secondary} />
          <Text style={styles.osmBadgeText}>OpenStreetMap</Text>
        </View>
      </View>

      {/* ── Loading ── */}
      {isLoading ? (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Finding nearby farmers…</Text>
        </View>
      ) : (
        <View style={styles.mapWrapper}>
          {/* Leaflet WebView map */}
          <WebView
            source={{ html: htmlContent }}
            style={styles.map}
            onMessage={handleWebViewMessage}
            javaScriptEnabled
            domStorageEnabled
            startInLoadingState
            renderLoading={() => (
              <View style={styles.loadingOverlay}>
                <ActivityIndicator size="large" color={Colors.primary} />
              </View>
            )}
          />

          {/* ── Floating controls ── */}
          <View style={styles.floatingControls}>
            <TouchableOpacity
              style={[styles.chipBtn, nearbyOnly && styles.chipBtnActive]}
              onPress={() => {
                if (!userLocation) return;
                setNearbyOnly((v) => !v);
                setSelectedFarmer(null);
              }}
              activeOpacity={0.85}
            >
              <MapPin size={14} color={nearbyOnly ? '#fff' : Colors.primary} />
              <Text style={[styles.chipText, nearbyOnly && styles.chipTextActive]}>
                {nearbyOnly ? 'Nearby (50 km)' : 'All Farmers'}
              </Text>
            </TouchableOpacity>

            <View style={styles.countChip}>
              <Users size={13} color={Colors.primary} />
              <Text style={styles.countChipText}>{displayedFarmers.length}</Text>
            </View>
          </View>

          {/* Location error banner */}
          {locationError && (
            <View style={styles.errorBanner}>
              <Text style={styles.errorBannerText}>{locationError}</Text>
            </View>
          )}
        </View>
      )}

      {/* ── Farmer Callout Sheet ── */}
      {selectedFarmer && (
        <View style={styles.calloutSheet}>
          <TouchableOpacity style={styles.calloutClose} onPress={() => setSelectedFarmer(null)}>
            <X size={16} color={Colors.text.secondary} />
          </TouchableOpacity>

          <View style={styles.calloutHeader}>
            <View style={styles.calloutAvatar}>
              <Text style={styles.calloutAvatarText}>{selectedFarmer.name[0]}</Text>
            </View>
            <View style={styles.calloutInfo}>
              <Text style={styles.calloutName}>{selectedFarmer.name}</Text>
              <View style={styles.calloutRow}>
                <MapPin size={12} color={Colors.accent} />
                <Text style={styles.calloutMeta}>
                  {selectedFarmer.district}, {selectedFarmer.state}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.calloutCrops}>
            <View style={styles.calloutCropChip}>
              <Text style={styles.calloutCropText}>🌾 {selectedFarmer.crop}</Text>
            </View>
            {userLocation && (
              <Text style={styles.calloutDistance}>
                {haversineDistance(
                  userLocation.lat,
                  userLocation.lng,
                  selectedFarmer.lat,
                  selectedFarmer.lng
                ).toFixed(1)}{' '}
                km away
              </Text>
            )}
          </View>

          <TouchableOpacity
            style={styles.calloutBtn}
            onPress={() => {
              navigation.navigate('FarmerDetail', { farmerId: selectedFarmer.id });
              setSelectedFarmer(null);
            }}
            activeOpacity={0.85}
          >
            <Text style={styles.calloutBtnText}>View Profile →</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* ── No Farmers Empty State ── */}
      {!isLoading && displayedFarmers.length === 0 && (
        <View style={styles.emptyOverlay}>
          <Users size={36} color={Colors.text.secondary} />
          <Text style={styles.emptyTitle}>No Farmers on Map</Text>
          <Text style={styles.emptyDesc}>
            {nearbyOnly
              ? 'No registered farmers found within 50 km. Try turning off Nearby filter.'
              : 'Farmers will appear here once they complete KYC registration.'}
          </Text>
        </View>
      )}
    </SafeAreaView>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: Colors.card,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    elevation: 6,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    zIndex: 10,
  },
  headerTitle: { fontSize: 20, fontWeight: '800', color: Colors.text.primary },
  headerSub: { fontSize: 12, color: Colors.text.secondary, marginTop: 2, fontWeight: '500' },
  osmBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.background,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  osmBadgeText: { fontSize: 11, color: Colors.text.secondary, fontWeight: '700' },
  mapWrapper: { flex: 1, position: 'relative' },
  map: { flex: 1 },
  loadingOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  loadingText: { fontSize: 15, color: Colors.text.secondary, fontWeight: '600' },
  floatingControls: {
    position: 'absolute',
    top: 14,
    left: 16,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
    zIndex: 100,
  },
  chipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.card,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    borderWidth: 1.5,
    borderColor: Colors.primary + '30',
  },
  chipBtnActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontSize: 13, fontWeight: '700', color: Colors.primary },
  chipTextActive: { color: '#fff' },
  countChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.card,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 16,
    elevation: 3,
  },
  countChipText: { fontSize: 13, fontWeight: '800', color: Colors.primary },
  errorBanner: {
    position: 'absolute',
    bottom: 80,
    left: 16,
    right: 16,
    backgroundColor: Colors.accent + 'EE',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    elevation: 4,
    zIndex: 100,
  },
  errorBannerText: { color: '#fff', fontWeight: '600', fontSize: 13, textAlign: 'center' },
  // Callout
  calloutSheet: {
    position: 'absolute',
    bottom: 90,
    left: 16,
    right: 16,
    backgroundColor: Colors.card,
    borderRadius: 28,
    padding: 20,
    elevation: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    zIndex: 200,
  },
  calloutClose: {
    position: 'absolute',
    top: 14,
    right: 16,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  calloutHeader: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 14 },
  calloutAvatar: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: Colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
  },
  calloutAvatarText: { fontSize: 22, fontWeight: '900', color: Colors.primary },
  calloutInfo: { flex: 1, gap: 4 },
  calloutName: { fontSize: 17, fontWeight: '800', color: Colors.text.primary },
  calloutRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  calloutMeta: { fontSize: 12, color: Colors.text.secondary, fontWeight: '500' },
  calloutCrops: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
    alignItems: 'center',
  },
  calloutCropChip: {
    backgroundColor: Colors.primary + '12',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  calloutCropText: { fontSize: 13, fontWeight: '700', color: Colors.primary },
  calloutDistance: {
    fontSize: 12,
    color: Colors.text.secondary,
    fontWeight: '600',
    marginLeft: 'auto',
  },
  calloutBtn: {
    backgroundColor: Colors.primary,
    height: 48,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  calloutBtnText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  // Empty state
  emptyOverlay: {
    position: 'absolute',
    bottom: 100,
    left: 24,
    right: 24,
    backgroundColor: Colors.card + 'F5',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    gap: 8,
    elevation: 8,
    zIndex: 200,
  },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: Colors.text.primary },
  emptyDesc: {
    fontSize: 13,
    color: Colors.text.secondary,
    textAlign: 'center',
    lineHeight: 19,
    fontWeight: '500',
  },
});

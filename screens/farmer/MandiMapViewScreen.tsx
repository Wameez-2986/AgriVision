import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar,
  ScrollView
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { ArrowLeft, Compass, Info, Map as MapIcon, Navigation } from 'lucide-react-native';
import { priceRepository } from '../../services/priceRepository';
import { PriceRecord } from '../../services/marketModels';
import { Colors } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { marketService } from '../../services/marketService';

const DEFAULT_FARMER_LAT = 21.2514;
const DEFAULT_FARMER_LNG = 81.6296; // Raipur, Chhattisgarh

export const MandiMapViewScreen = ({ navigation }: any) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [rawPrices, setRawPrices] = useState<PriceRecord[]>([]);
  const [farmerCoords, setFarmerCoords] = useState({ lat: DEFAULT_FARMER_LAT, lng: DEFAULT_FARMER_LNG });
  const [selectedMandi, setSelectedMandi] = useState<any>(null);

  // Load prices & farmer coords
  useEffect(() => {
    const initialize = async () => {
      setLoading(true);
      try {
        const prices = await priceRepository.getPrices();
        setRawPrices(prices);

        if (user?.id) {
          const kyc = await api.getKyc(user.id, user.id);
          if (kyc && kyc.district && kyc.state) {
            const coords = await marketService.geocodeMandi(kyc.state, kyc.district, kyc.district);
            if (coords) {
              setFarmerCoords({ lat: coords.lat, lng: coords.lng });
            }
          }
        }
      } catch (err) {
        console.warn('Failed to initialize map screen:', err);
      } finally {
        setLoading(false);
      }
    };
    initialize();
  }, [user]);

  // Aggregate unique mandis
  const mandisList = useMemo(() => {
    const map = new Map<string, PriceRecord[]>();
    rawPrices.forEach((p) => {
      const key = `${p.state}_${p.district}_${p.market}`.toLowerCase();
      if (!map.has(key)) {
        map.set(key, []);
      }
      map.get(key)!.push(p);
    });

    const calculateDistance = (lat1: number, lon1: number, lat2?: number, lon2?: number): number => {
      if (!lat2 || !lon2) return 999;
      const R = 6371;
      const dLat = ((lat2 - lat1) * Math.PI) / 180;
      const dLon = ((lon2 - lon1) * Math.PI) / 180;
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((lat1 * Math.PI) / 180) *
          Math.cos((lat2 * Math.PI) / 180) *
          Math.sin(dLon / 2) *
          Math.sin(dLon / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      return Math.round(R * c);
    };

    return Array.from(map.entries() as any)
      .map(([key, records]: any) => {
        const first = records[0];
        return { first, key, records };
      })
      .filter(({ first }) => first.latitude != null && first.longitude != null)
      .map(({ first, key, records }: any) => {
        const distance = calculateDistance(
          farmerCoords.lat,
          farmerCoords.lng,
          first.latitude,
          first.longitude
        );

        return {
          id: key,
          market: first.market,
          district: first.district,
          state: first.state,
          latitude: first.latitude,
          longitude: first.longitude,
          distance,
          crops: records.map((r: any) => ({
            commodity: r.commodity,
            variety: r.variety,
            price: r.modalPrice,
          })),
        };
      })
      .sort((a: any, b: any) => a.distance - b.distance);
  }, [rawPrices, farmerCoords]);

  // Generate dynamic Leaflet HTML with pins and script hooks
  const leafletHTML = useMemo(() => {
    const mandiMarkersJSON = JSON.stringify(mandisList)
      .replace(/</g, '\\u003c')
      .replace(/>/g, '\\u003e');
    
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Leaflet Mandi Map</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin="" />
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" crossorigin=""></script>
        <style>
          html, body, #map {
            height: 100%;
            margin: 0;
            padding: 0;
          }
          .custom-popup .leaflet-popup-content-wrapper {
            background: #2E7D32;
            color: #ffffff;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto;
            border-radius: 12px;
            font-size: 13px;
          }
          .custom-popup .leaflet-popup-tip {
            background: #2E7D32;
          }
          .custom-popup a {
            color: #FFD54F;
            font-weight: bold;
          }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <script>
          // Initialize map centered on farmer's location
          const map = L.map('map', { zoomControl: false }).setView([${farmerCoords.lat}, ${farmerCoords.lng}], 10);
          
          // Load OpenStreetMap tiles
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '© OpenStreetMap'
          }).addTo(map);

          // Add zoom control at bottom-right
          L.control.zoom({ position: 'bottomright' }).addTo(map);

          // Custom pins
          const farmerIcon = L.icon({
            iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-gold.png',
            shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
            iconSize: [25, 41],
            iconAnchor: [12, 41],
            popupAnchor: [1, -34],
            shadowSize: [41, 41]
          });

          const mandiIcon = L.icon({
            iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
            shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
            iconSize: [25, 41],
            iconAnchor: [12, 41],
            popupAnchor: [1, -34],
            shadowSize: [41, 41]
          });

          // Pin farmer's location
          L.marker([${farmerCoords.lat}, ${farmerCoords.lng}], { icon: farmerIcon })
            .addTo(map)
            .bindPopup("<b>🌾 My Farm</b>")
            .openPopup();

          function escapeHTML(str) {
            if (typeof str !== 'string') return str;
            return str.replace(/&/g, "&amp;")
                      .replace(/</g, "&lt;")
                      .replace(/>/g, "&gt;")
                      .replace(/"/g, "&quot;")
                      .replace(/'/g, "&#039;");
          }

          // Render Mandis
          const mandis = ${mandiMarkersJSON};
          
          mandis.forEach(function(mandi) {
            const escapedMarket = escapeHTML(mandi.market);
            const escapedDistance = escapeHTML(String(mandi.distance));

            const cropText = mandi.crops.map(function(c) {
              const escapedCommodity = escapeHTML(c.commodity);
              const escapedVariety = escapeHTML(c.variety);
              const escapedPrice = escapeHTML(String(c.price));
              return escapedCommodity + " (" + escapedVariety + "): ₹" + escapedPrice;
            }).join("<br>");

            const popupContent = "<b>🏠 " + escapedMarket + " Mandi</b><br>" + 
                                  "Distance: " + escapedDistance + " km<br>" + 
                                  "<div style='margin-top:5px; border-top:1px solid rgba(255,255,255,0.3); padding-top:5px;'>" + 
                                  cropText + "</div>";

            const marker = L.marker([mandi.latitude, mandi.longitude], { icon: mandiIcon })
              .addTo(map)
              .bindPopup(popupContent, { className: 'custom-popup' });

            marker.on('click', function() {
              window.ReactNativeWebView.postMessage(JSON.stringify(mandi));
            });
          });
        </script>
      </body>
      </html>
    `;
  }, [mandisList, farmerCoords]);

  // Handle messages posted from Webview Leaflet JS marker clicks
  const handleWebViewMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      setSelectedMandi(data);
    } catch (e) {
      console.warn('Error reading WebView message:', e);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      
      {/* Header bar */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn}>
          <ArrowLeft size={22} color={Colors.text.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Nearby Mandis Map</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Loading Mandi Coordinates...</Text>
        </View>
      ) : (
        <View style={styles.mapWrapper}>
          <WebView
            originWhitelist={['*']}
            source={{ html: leafletHTML }}
            onMessage={handleWebViewMessage}
            style={styles.webview}
          />

          {/* Selected Mandi Bottom Card Overlay */}
          {selectedMandi && (
            <View style={styles.detailCard}>
              <View style={styles.detailHeader}>
                <View>
                  <Text style={styles.detailMarket}>{selectedMandi.market} Mandi</Text>
                  <Text style={styles.detailDistrict}>
                    {selectedMandi.district}, {selectedMandi.state}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setSelectedMandi(null)}
                  style={styles.closeCardBtn}
                >
                  <Text style={styles.closeCardText}>Close</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.distanceBadge}>
                <Compass size={14} color={Colors.primary} style={{ marginRight: 6 }} />
                <Text style={styles.distanceBadgeText}>{selectedMandi.distance} km from your farm</Text>
              </View>

              <Text style={styles.cropListTitle}>Today's Prices:</Text>
              <ScrollView style={styles.cropsScroll} showsVerticalScrollIndicator={false}>
                {selectedMandi.crops.map((crop: any, index: number) => (
                  <View key={`detail-crop-${index}`} style={styles.cropRow}>
                    <Text style={styles.cropName}>{crop.commodity} ({crop.variety})</Text>
                    <Text style={styles.cropPrice}>₹{crop.price}/q</Text>
                  </View>
                ))}
              </ScrollView>
            </View>
          )}
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    height: 56,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderColor: '#EEEEEE',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  iconBtn: {
    padding: 8,
    borderRadius: 8,
  },
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F7F9FA',
  },
  loadingText: {
    fontSize: 13,
    color: Colors.text.secondary,
    marginTop: 12,
  },
  mapWrapper: {
    flex: 1,
  },
  webview: {
    flex: 1,
  },
  detailCard: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    right: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 6,
    borderWidth: 1,
    borderColor: '#EEEEEE',
    maxHeight: 220,
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  detailMarket: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  detailDistrict: {
    fontSize: 12,
    color: Colors.text.secondary,
    marginTop: 1,
  },
  closeCardBtn: {
    backgroundColor: '#F5F5F5',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  closeCardText: {
    fontSize: 11,
    color: Colors.text.secondary,
    fontWeight: '600',
  },
  distanceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary + '12',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginTop: 10,
  },
  distanceBadgeText: {
    color: Colors.primary,
    fontSize: 11,
    fontWeight: '600',
  },
  cropListTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text.primary,
    marginTop: 12,
    marginBottom: 6,
    borderBottomWidth: 1,
    borderColor: '#F0F0F0',
    paddingBottom: 4,
  },
  cropsScroll: {
    flex: 1,
  },
  cropRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
  },
  cropName: {
    fontSize: 12,
    color: Colors.text.primary,
  },
  cropPrice: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
});

export default MandiMapViewScreen;

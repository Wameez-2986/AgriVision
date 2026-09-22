import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Alert,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Camera,
  Image as ImageIcon,
  MapPin,
  Share2,
  FolderOpen,
  BookmarkPlus,
  RefreshCw,
  Sliders,
  ChevronDown,
} from 'lucide-react-native';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';

import { Colors } from '../../constants/theme';
import { CROP_PROFILES, computeCropHealth, CropHealthResult } from '../../utils/cropHealthEngine';
import {
  fetchFieldAgriData,
  reverseGeocodeNominatim,
  WeatherAndSoilData,
  ReverseGeoAddress,
} from '../../services/cropHealthService';
import { ImageAnalysisResult } from '../../services/imageAnalysisService';
import {
  getSavedFarms,
  saveFarm,
  deleteFarm,
  getFarmHistory,
  logFarmReading,
  SavedFarm,
  FarmHistoryEntry,
} from '../../services/farmStorageService';
import { shareFieldReport, FieldExportData } from '../../services/exportService';

import { HealthScoreCard } from '../../components/cropHealth/HealthScoreCard';
import { WeatherSoilCard } from '../../components/cropHealth/WeatherSoilCard';
import { CanopyAnalysisCard } from '../../components/cropHealth/CanopyAnalysisCard';
import { ProblemFlagsList } from '../../components/cropHealth/ProblemFlagsList';
import { ForecastChart } from '../../components/cropHealth/ForecastChart';
import { FarmManagerModal } from '../../components/cropHealth/FarmManagerModal';
import { HeadlessImageAnalyzer } from '../../components/cropHealth/HeadlessImageAnalyzer';

export const CropHealthMonitorScreen = ({ navigation }: any) => {
  // Location & Farm State
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>({
    lat: 20.5937,
    lng: 78.9629,
  }); // default fallback
  const [address, setAddress] = useState<ReverseGeoAddress | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [savedFarms, setSavedFarms] = useState<SavedFarm[]>([]);
  const [currentFarm, setCurrentFarm] = useState<SavedFarm | null>(null);
  const [farmModalVisible, setFarmModalVisible] = useState(false);
  const [historyEntries, setHistoryEntries] = useState<FarmHistoryEntry[]>([]);

  // Agronomic Selection
  const [selectedCrop, setSelectedCrop] = useState<string>('rice');
  const [selectedStage, setSelectedStage] = useState<string>('vegetative');
  const [fieldAreaHa, setFieldAreaHa] = useState<number | null>(1.5);

  // Weather & Soil Data
  const [weatherData, setWeatherData] = useState<WeatherAndSoilData | null>(null);
  const [isFetchingWeather, setIsFetchingWeather] = useState(false);

  // Image Lab State
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [isAnalyzingImage, setIsAnalyzingImage] = useState(false);
  const [noiseReduce, setNoiseReduce] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<ImageAnalysisResult | null>(null);
  const [activeImageTab, setActiveImageTab] = useState<'orig' | 'vari' | 'seg' | 'edge'>('orig');

  // Export Modal State
  const [exportModalVisible, setExportModalVisible] = useState(false);

  // Computed Crop Health Result
  const [healthResult, setHealthResult] = useState<CropHealthResult>(() =>
    computeCropHealth({ cropKey: 'rice' })
  );

  // Initial Load: Saved farms and GPS
  useEffect(() => {
    loadSavedFarms();
    detectGPS();
  }, []);

  const loadSavedFarms = async () => {
    const list = await getSavedFarms();
    setSavedFarms(list);
  };

  const loadHistoryForCurrent = async (farmKey: string) => {
    const hist = await getFarmHistory(farmKey);
    setHistoryEntries(hist);
  };

  // Detect Real Device GPS
  const detectGPS = async () => {
    setIsLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Location Permission', 'Permission to access location was denied.');
        return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const newCoords = { lat: loc.coords.latitude, lng: loc.coords.longitude };
      setCoords(newCoords);

      // Trigger weather and reverse geocoding
      fetchAgriWeather(newCoords.lat, newCoords.lng);
      fetchAddress(newCoords.lat, newCoords.lng);

      const farmKey = currentFarm ? currentFarm.id : `loc_${newCoords.lat.toFixed(4)}_${newCoords.lng.toFixed(4)}`;
      loadHistoryForCurrent(farmKey);
    } catch (err: any) {
      Alert.alert('GPS Fix Error', err.message || 'Could not acquire GPS position.');
    } finally {
      setIsLocating(false);
    }
  };

  const fetchAgriWeather = async (lat: number, lng: number) => {
    setIsFetchingWeather(true);
    try {
      const data = await fetchFieldAgriData(lat, lng);
      setWeatherData(data);
    } catch (err) {
      console.warn('Weather fetch error:', err);
    } finally {
      setIsFetchingWeather(false);
    }
  };

  const fetchAddress = async (lat: number, lng: number) => {
    try {
      const addr = await reverseGeocodeNominatim(lat, lng);
      setAddress(addr);
    } catch (err) {
      console.warn('Geocoding error:', err);
    }
  };

  // Recompute agronomic health whenever crop, stage, weather, or image analysis changes
  useEffect(() => {
    const res = computeCropHealth({
      cropKey: selectedCrop,
      stage: selectedStage,
      areaHa: fieldAreaHa,
      pctHealthy: analysisResult?.pctHealthy,
      pctStressed: analysisResult?.pctStressed,
      pctBare: analysisResult?.pctBare,
      pctWater: analysisResult?.pctWater,
      soilMoisturePct: weatherData?.soilMoisturePct,
      rain3DaysMm: weatherData?.rainSum3Days,
    });
    setHealthResult(res);
  }, [selectedCrop, selectedStage, fieldAreaHa, analysisResult, weatherData]);

  // Image Lab: Pick from gallery
  const handlePickImage = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
      base64: true,
    });
    if (!res.canceled && res.assets[0]) {
      setImageUri(res.assets[0].uri);
      setImageBase64(res.assets[0].base64 || null);
      setActiveImageTab('orig');
    }
  };

  // Image Lab: Capture via camera
  const handleCaptureImage = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Camera Permission Required', 'Please enable camera access.');
      return;
    }
    const res = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.8,
      base64: true,
    });
    if (!res.canceled && res.assets[0]) {
      setImageUri(res.assets[0].uri);
      setImageBase64(res.assets[0].base64 || null);
      setActiveImageTab('orig');
    }
  };

  // Farm Management handlers
  const handleSaveFarm = async (name: string) => {
    if (!coords) return;
    const addrStr = address
      ? `${address.village || address.town || ''} ${address.district || ''}`
      : undefined;
    const newFarm = await saveFarm({
      name,
      lat: coords.lat,
      lng: coords.lng,
      crop: selectedCrop,
      stage: selectedStage,
      areaHa: fieldAreaHa,
      address: addrStr,
    });
    setCurrentFarm(newFarm);
    await loadSavedFarms();
    Alert.alert('Farm Saved', `"${name}" saved to your local offline farm manager.`);
  };

  const handleLoadFarm = (farm: SavedFarm) => {
    setCurrentFarm(farm);
    setSelectedCrop(farm.crop);
    setSelectedStage(farm.stage);
    setFieldAreaHa(farm.areaHa || null);
    setCoords({ lat: farm.lat, lng: farm.lng });
    fetchAgriWeather(farm.lat, farm.lng);
    fetchAddress(farm.lat, farm.lng);
    loadHistoryForCurrent(farm.id);
  };

  const handleDeleteFarm = async (id: string) => {
    await deleteFarm(id);
    if (currentFarm?.id === id) {
      setCurrentFarm(null);
    }
    await loadSavedFarms();
  };

  // Log reading to history
  const handleLogReading = async () => {
    if (!coords) {
      Alert.alert('Location required', 'Acquire a GPS fix first.');
      return;
    }
    const farmKey = currentFarm
      ? currentFarm.id
      : `loc_${coords.lat.toFixed(4)}_${coords.lng.toFixed(4)}`;

    await logFarmReading({
      farmKey,
      healthScore: healthResult.healthScore,
      statusLabel: healthResult.statusLabel,
      soilMoisture: weatherData?.soilMoisturePct ?? null,
      airTemp: weatherData?.temp ?? null,
      pctHealthy: analysisResult?.pctHealthy ?? null,
      stressLikelihood: healthResult.stressLikelihood,
      yieldEstimate: healthResult.yieldEstimate?.perHa ?? null,
    });
    await loadHistoryForCurrent(farmKey);
    Alert.alert('Reading Logged', 'Current crop health metrics saved to history.');
  };

  // Export Data Handler
  const handleExport = async (format: 'geojson' | 'kml' | 'csv') => {
    if (!coords) return;
    const exportData: FieldExportData = {
      lat: coords.lat,
      lng: coords.lng,
      areaHa: fieldAreaHa,
      crop: selectedCrop,
      stage: selectedStage,
      healthScore: healthResult.healthScore,
      statusLabel: healthResult.statusLabel,
      soilMoisturePct: weatherData?.soilMoisturePct,
      airTemp: weatherData?.temp,
      yieldEstimatePerHa: healthResult.yieldEstimate?.perHa,
      stressLikelihood: healthResult.stressLikelihood,
    };
    setExportModalVisible(false);
    await shareFieldReport(format, exportData);
  };

  // Image tab preview URI
  const getActiveTabImageUri = () => {
    if (activeImageTab === 'vari' && analysisResult?.heatMapDataUrl) {
      return analysisResult.heatMapDataUrl;
    }
    if (activeImageTab === 'seg' && analysisResult?.segDataUrl) {
      return analysisResult.segDataUrl;
    }
    if (activeImageTab === 'edge' && analysisResult?.edgeDataUrl) {
      return analysisResult.edgeDataUrl;
    }
    return imageUri;
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Top Navigation */}
      <View style={styles.topNav}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.navBtn}>
          <ArrowLeft size={22} color={Colors.text.primary} />
        </TouchableOpacity>
        <Text style={styles.navTitle}>Crop Health & Canopy Monitor</Text>
        <View style={styles.navActions}>
          <TouchableOpacity
            style={styles.navActionBtn}
            onPress={() => setFarmModalVisible(true)}
          >
            <FolderOpen size={20} color={Colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.navActionBtn}
            onPress={() => setExportModalVisible(true)}
          >
            <Share2 size={20} color={Colors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* GPS Location & Plot Header */}
        <View style={styles.locationCard}>
          <View style={styles.locHeaderRow}>
            <View style={styles.locIconWrap}>
              <MapPin size={18} color={Colors.primary} />
            </View>
            <View style={styles.locTextCol}>
              <Text style={styles.locTitle}>
                {currentFarm ? currentFarm.name : 'Current GPS Field'}
              </Text>
              <Text style={styles.locAddress}>
                {address?.village || address?.town
                  ? `${address.village || address.town}, ${address.district || ''}, ${address.state || ''}`
                  : coords
                  ? `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`
                  : 'Acquiring GPS…'}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.gpsSyncBtn}
              onPress={detectGPS}
              disabled={isLocating}
            >
              {isLocating ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <RefreshCw size={13} color="#fff" />
                  <Text style={styles.gpsSyncText}>GPS</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Crop Selection Bar */}
        <View style={styles.cropBarCard}>
          <Text style={styles.sectionLabel}>CROP & GROWTH STAGE</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.cropScroll}>
            {Object.keys(CROP_PROFILES).map((key) => {
              const profile = CROP_PROFILES[key];
              const isSelected = selectedCrop === key;
              return (
                <TouchableOpacity
                  key={key}
                  style={[styles.cropPill, isSelected && styles.cropPillActive]}
                  onPress={() => setSelectedCrop(key)}
                >
                  <Text
                    style={[styles.cropPillText, isSelected && styles.cropPillTextActive]}
                  >
                    {profile.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Growth Stage Pills */}
          <View style={styles.stageRow}>
            {['seedling', 'vegetative', 'reproductive', 'maturity'].map((stage) => {
              const isSelected = selectedStage === stage;
              return (
                <TouchableOpacity
                  key={stage}
                  style={[styles.stagePill, isSelected && styles.stagePillActive]}
                  onPress={() => setSelectedStage(stage)}
                >
                  <Text
                    style={[styles.stagePillText, isSelected && styles.stagePillTextActive]}
                  >
                    {stage.charAt(0).toUpperCase() + stage.slice(1)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Image Lab Card */}
        <View style={styles.imageLabCard}>
          <View style={styles.imageLabHeader}>
            <Text style={styles.sectionLabel}>📷 IMAGE LAB — CLIENT-SIDE CANOPY PIXEL ANALYSIS</Text>
            <TouchableOpacity
              style={[styles.noiseToggle, noiseReduce && styles.noiseToggleActive]}
              onPress={() => setNoiseReduce(!noiseReduce)}
            >
              <Sliders size={12} color={noiseReduce ? Colors.primary : Colors.text.muted} />
              <Text style={styles.noiseText}>Noise filter: {noiseReduce ? 'ON' : 'OFF'}</Text>
            </TouchableOpacity>
          </View>

          {/* Action buttons */}
          <View style={styles.photoActionRow}>
            <TouchableOpacity style={styles.photoBtn} onPress={handleCaptureImage}>
              <Camera size={18} color="#fff" />
              <Text style={styles.photoBtnText}>Capture Leaf / Canopy</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.photoBtn, styles.photoBtnSecondary]}
              onPress={handlePickImage}
            >
              <ImageIcon size={18} color={Colors.primary} />
              <Text style={[styles.photoBtnText, { color: Colors.primary }]}>
                Pick from Gallery
              </Text>
            </TouchableOpacity>
          </View>

          {/* Processing Banner */}
          {isAnalyzingImage && (
            <View style={styles.processingBanner}>
              <ActivityIndicator size="small" color={Colors.primary} />
              <Text style={styles.processingText}>Running VARI, k-means & Sobel edge filters…</Text>
            </View>
          )}

          {/* Image & Analysis Tabs */}
          {imageUri && (
            <View style={styles.imagePreviewWrap}>
              {/* Tab Selector */}
              <View style={styles.imgTabRow}>
                <TouchableOpacity
                  style={[styles.imgTab, activeImageTab === 'orig' && styles.imgTabActive]}
                  onPress={() => setActiveImageTab('orig')}
                >
                  <Text style={[styles.imgTabText, activeImageTab === 'orig' && styles.imgTabTextActive]}>
                    Original
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.imgTab, activeImageTab === 'vari' && styles.imgTabActive]}
                  onPress={() => setActiveImageTab('vari')}
                >
                  <Text style={[styles.imgTabText, activeImageTab === 'vari' && styles.imgTabTextActive]}>
                    VARI Heatmap
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.imgTab, activeImageTab === 'seg' && styles.imgTabActive]}
                  onPress={() => setActiveImageTab('seg')}
                >
                  <Text style={[styles.imgTabText, activeImageTab === 'seg' && styles.imgTabTextActive]}>
                    Segmentation
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.imgTab, activeImageTab === 'edge' && styles.imgTabActive]}
                  onPress={() => setActiveImageTab('edge')}
                >
                  <Text style={[styles.imgTabText, activeImageTab === 'edge' && styles.imgTabTextActive]}>
                    Edges/Texture
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Preview image */}
              <Image
                source={{ uri: getActiveTabImageUri() || imageUri }}
                style={styles.previewImage}
                resizeMode="contain"
              />
            </View>
          )}
        </View>

        {/* 1. Health Score Card */}
        <HealthScoreCard
          score={healthResult.healthScore}
          statusLabel={healthResult.statusLabel}
          statusColor={healthResult.statusColor}
          cropName={CROP_PROFILES[selectedCrop]?.name || selectedCrop}
          stressLikelihood={healthResult.stressLikelihood}
        />

        {/* 2. Computed Canopy Analysis Card */}
        <CanopyAnalysisCard
          analysis={analysisResult}
          yieldEstimate={healthResult.yieldEstimate}
          stressLikelihood={healthResult.stressLikelihood}
        />

        {/* 3. Live Weather & Soil Card */}
        <WeatherSoilCard data={weatherData} isLoading={isFetchingWeather} />

        {/* 4. 7-Day Precipitation & Temperature Forecast */}
        {weatherData?.daily && (
          <View style={styles.chartCard}>
            <Text style={styles.sectionLabel}>7-DAY WEATHER OUTLOOK (PRECIPITATION & TEMP)</Text>
            <ForecastChart daily={weatherData.daily} />
          </View>
        )}

        {/* 5. Detected Problems & Agronomic Recommendations */}
        <ProblemFlagsList
          flags={healthResult.flags}
          recommendations={healthResult.recommendations}
        />

        {/* History Log & Export Actions */}
        <View style={styles.bottomActions}>
          <TouchableOpacity style={styles.logBtn} onPress={handleLogReading}>
            <BookmarkPlus size={18} color="#fff" />
            <Text style={styles.logBtnText}>Log Current Reading to History</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Hidden Headless Image Analyzer Bridge */}
      <HeadlessImageAnalyzer
        imageBase64={imageBase64}
        noiseReduce={noiseReduce}
        onAnalysisStart={() => setIsAnalyzingImage(true)}
        onAnalysisComplete={(result) => {
          setAnalysisResult(result);
          setIsAnalyzingImage(false);
        }}
        onError={(err) => {
          setIsAnalyzingImage(false);
          Alert.alert('Analysis Failed', err);
        }}
      />

      {/* Farm Manager Modal */}
      <FarmManagerModal
        visible={farmModalVisible}
        onClose={() => setFarmModalVisible(false)}
        savedFarms={savedFarms}
        currentFarm={currentFarm}
        historyEntries={historyEntries}
        onSaveFarm={handleSaveFarm}
        onLoadFarm={handleLoadFarm}
        onDeleteFarm={handleDeleteFarm}
      />

      {/* Export Format Selection Modal */}
      <Modal visible={exportModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.exportDialog}>
            <Text style={styles.dialogTitle}>Export Field Data</Text>
            <Text style={styles.dialogSubtitle}>
              Export geographic coordinates, crop health score, and environmental metrics.
            </Text>
            <TouchableOpacity
              style={styles.exportOptionBtn}
              onPress={() => handleExport('geojson')}
            >
              <Text style={styles.exportOptionText}>📄 GeoJSON (GIS & Earth Maps)</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.exportOptionBtn}
              onPress={() => handleExport('kml')}
            >
              <Text style={styles.exportOptionText}>🌍 KML (Google Earth)</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.exportOptionBtn}
              onPress={() => handleExport('csv')}
            >
              <Text style={styles.exportOptionText}>📊 CSV Spreadsheet</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => setExportModalVisible(false)}
            >
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  navBtn: {
    padding: 4,
  },
  navTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  navActions: {
    flexDirection: 'row',
    gap: 8,
  },
  navActionBtn: {
    padding: 6,
    backgroundColor: Colors.primaryLight,
    borderRadius: 8,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  locationCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  locHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  locIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locTextCol: {
    flex: 1,
  },
  locTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  locAddress: {
    fontSize: 11,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  gpsSyncBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  gpsSyncText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  cropBarCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    color: Colors.primaryDark,
    marginBottom: 8,
  },
  cropScroll: {
    marginBottom: 10,
  },
  cropPill: {
    backgroundColor: Colors.background,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  cropPillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  cropPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text.secondary,
  },
  cropPillTextActive: {
    color: '#fff',
  },
  stageRow: {
    flexDirection: 'row',
    gap: 6,
  },
  stagePill: {
    flex: 1,
    paddingVertical: 6,
    alignItems: 'center',
    borderRadius: 8,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  stagePillActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  stagePillText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.text.secondary,
  },
  stagePillTextActive: {
    color: Colors.primaryDark,
  },
  imageLabCard: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  imageLabHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  noiseToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: Colors.background,
  },
  noiseToggleActive: {
    backgroundColor: Colors.primaryLight,
  },
  noiseText: {
    fontSize: 10,
    color: Colors.text.secondary,
  },
  photoActionRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  photoBtn: {
    flex: 1,
    backgroundColor: Colors.primary,
    borderRadius: 10,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  photoBtnSecondary: {
    backgroundColor: Colors.primaryLight,
  },
  photoBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  processingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 8,
    backgroundColor: Colors.primaryLight,
    borderRadius: 8,
    marginVertical: 6,
  },
  processingText: {
    fontSize: 12,
    color: Colors.primaryDark,
    fontWeight: '600',
  },
  imagePreviewWrap: {
    marginTop: 8,
    backgroundColor: Colors.background,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  imgTabRow: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  imgTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
  },
  imgTabActive: {
    borderBottomWidth: 2,
    borderBottomColor: Colors.primary,
  },
  imgTabText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.text.muted,
  },
  imgTabTextActive: {
    color: Colors.primary,
  },
  previewImage: {
    width: '100%',
    height: 200,
    backgroundColor: '#000',
  },
  chartCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  bottomActions: {
    marginTop: 8,
  },
  logBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  logBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  exportDialog: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
    width: '100%',
    maxWidth: 340,
  },
  dialogTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text.primary,
    marginBottom: 6,
  },
  dialogSubtitle: {
    fontSize: 12,
    color: Colors.text.secondary,
    lineHeight: 16,
    marginBottom: 16,
  },
  exportOptionBtn: {
    backgroundColor: Colors.background,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  exportOptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text.primary,
  },
  cancelBtn: {
    marginTop: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text.muted,
  },
});

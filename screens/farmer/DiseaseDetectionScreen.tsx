import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ActivityIndicator, ScrollView } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Camera, Image as ImageIcon, ScanSearch, RefreshCw, ArrowLeft } from 'lucide-react-native';
import { Colors } from '../../constants/theme';
import { api } from '../../services/api';
import { DiseaseResult } from '../../components/DiseaseResult';
import { useTranslation } from 'react-i18next';

import { showSuccess, showError } from '../../utils/errorHandler';

export const DiseaseDetectionScreen = ({ navigation }: any) => {
  const { t } = useTranslation();
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handlePickImage = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        showError(t('validation.camera_permission', { defaultValue: 'Gallery permission is required to select crop images.' }));
        return;
      }
      let result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 1,
        base64: true,
      });
      if (!result.canceled) {
        setImageUri(result.assets[0].uri);
        setImageBase64(result.assets[0].base64 || null);
        setResult(null);
      }
    } catch (err) {
      showError(err, undefined, t('errors.unknown', { defaultValue: 'Unable to select image. Please try again.' }));
    }
  };

  const handleTakeImage = async () => {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        showError(t('validation.camera_permission', { defaultValue: 'Camera permission is required to take crop photos.' }));
        return;
      }
      let result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 1,
        base64: true,
      });
      if (!result.canceled) {
        setImageUri(result.assets[0].uri);
        setImageBase64(result.assets[0].base64 || null);
        setResult(null);
      }
    } catch (err) {
      showError(err, undefined, t('errors.unknown', { defaultValue: 'Unable to capture photo. Please try again.' }));
    }
  };

  const analyzeImage = async () => {
    if (!imageBase64) return;
    setIsAnalyzing(true);
    try {
      const response = await api.detectDisease(imageBase64);
      if (response.success) {
        setResult(response.result);
      } else {
        showError(t('errors.server', { defaultValue: 'Disease analysis failed. Please try again.' }));
      }
    } catch (err) {
      showError(err, undefined, t('errors.server', { defaultValue: 'Disease scan failed. Please try again with a clearer photo.' }));
    } finally {
      setIsAnalyzing(false);
    }
  };

  const reset = () => {
    setImageUri(null);
    setImageBase64(null);
    setResult(null);
  };

  const renderHeader = () => (
    <View style={styles.topNav}>
      <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} accessibilityLabel={t('accessibility.back_button')}>
        <ArrowLeft size={24} color={Colors.text.primary} />
      </TouchableOpacity>
      <Text style={styles.navTitle}>{t('disease.title')}</Text>
      <View style={{ width: 40 }} />
    </View>
  );

  if (result) {
    return (
      <SafeAreaView style={styles.container}>
        {renderHeader()}
        <ScrollView contentContainerStyle={{ paddingBottom: 140 }}>
          <DiseaseResult result={result} />
        </ScrollView>
        <View style={styles.floatingAction}>
          <TouchableOpacity style={styles.resetBtn} onPress={reset} accessibilityRole="button">
            <RefreshCw size={20} color="#fff" />
            <Text style={styles.resetBtnText}>{t('disease.newScan')}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {renderHeader()}
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.title}>{t('disease.analysisTitle')}</Text>
        <Text style={styles.subtitle}>{t('disease.subtitle')}</Text>
      </View>

      <View style={styles.imageSection}>
        {imageUri ? (
          <Image source={{ uri: imageUri }} style={styles.previewImage} />
        ) : (
          <View style={styles.placeholder}>
            <ScanSearch size={64} color={Colors.primary + '80'} />
            <Text style={styles.placeholderText}>{t('disease.placeholderText')}</Text>
          </View>
        )}
      </View>

      {isAnalyzing ? (
        <View style={styles.analyzingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.analyzingText}>{t('disease.analyzingText')}</Text>
        </View>
      ) : (
        <View style={styles.actionsContainer}>
          {!imageUri ? (
            <View style={styles.selectButtons}>
              <TouchableOpacity style={styles.primaryBtn} onPress={handleTakeImage} accessibilityLabel={t('accessibility.camera_btn')} accessibilityRole="button">
                <Camera size={24} color="#fff" />
                <Text style={styles.primaryBtnText}>{t('disease.clickPhoto')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.secondaryBtn} onPress={handlePickImage} accessibilityLabel={t('accessibility.gallery_btn')} accessibilityRole="button">
                <ImageIcon size={24} color={Colors.primary} />
                <Text style={styles.secondaryBtnText}>{t('disease.uploadGallery')}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.scanButtons}>
              <TouchableOpacity style={[styles.secondaryBtn, { flex: 1 }]} onPress={reset} accessibilityRole="button">
                <Text style={styles.secondaryBtnText}>{t('disease.retake')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.primaryBtn, { flex: 2 }]} onPress={analyzeImage} accessibilityRole="button">
                <ScanSearch size={24} color="#fff" />
                <Text style={styles.primaryBtnText}>{t('disease.detectDisease')}</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}
      </ScrollView>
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
  header: {
    padding: 24,
    backgroundColor: Colors.card,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 3,
    zIndex: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.text.primary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: Colors.text.secondary,
    lineHeight: 22,
  },
  imageSection: {
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  previewImage: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 20,
    borderWidth: 4,
    borderColor: Colors.primary,
  },
  placeholder: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: Colors.border,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.card,
    padding: 24,
  },
  placeholderText: {
    marginTop: 16,
    textAlign: 'center',
    fontSize: 16,
    color: Colors.text.secondary,
    lineHeight: 24,
  },
  actionsContainer: {
    padding: 24,
    paddingBottom: 40,
    backgroundColor: Colors.card,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 10,
  },
  selectButtons: {
    gap: 16,
  },
  scanButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  primaryBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 16,
    gap: 12,
  },
  primaryBtnText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  secondaryBtn: {
    backgroundColor: Colors.primary + '10',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.primary + '30',
    gap: 12,
  },
  secondaryBtnText: {
    color: Colors.primary,
    fontSize: 16,
    fontWeight: '700',
  },
  analyzingContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  analyzingText: {
    marginTop: 16,
    fontSize: 16,
    fontWeight: '600',
    color: Colors.primary,
  },
  floatingAction: {
    position: 'absolute',
    bottom: 140, // Moved further up to clear floating tab bar
    left: 24,
    right: 24,
  },
  resetBtn: {
    backgroundColor: Colors.text.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 5,
  },
  resetBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  }
});

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  SafeAreaView,
  StatusBar
} from 'react-native';
import { ArrowLeft, Save, ShieldAlert, Key, Link, Settings, FileText, CheckCircle, RefreshCcw } from 'lucide-react-native';
import { priceRepository } from '../../services/priceRepository';
import { Colors } from '../../constants/theme';
import { marketConfigRepository } from '../../services/marketConfigRepository';
import { cacheRepository } from '../../services/cacheRepository';

export const MarketApiConfigScreen = ({ navigation }: any) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Configuration states
  const [geminiKey, setGeminiKey] = useState('');
  const [mandiKey, setMandiKey] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [dailyResourceId, setDailyResourceId] = useState('');
  const [varietyResourceId, setVarietyResourceId] = useState('');

  // UI state feedback
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const loadConfiguration = async () => {
      setLoading(true);
      try {
        const config = await marketConfigRepository.getConfig();
        setGeminiKey(config.geminiKey);
        setMandiKey(config.mandiKey);
        setBaseUrl(config.baseUrl);
        setDailyResourceId(config.dailyResourceId);
        setVarietyResourceId(config.varietyResourceId);
      } catch (err) {
        console.warn('Failed to load API settings:', err);
      } finally {
        setLoading(false);
      }
    };
    loadConfiguration();
  }, []);

  const handleSaveConfig = async () => {
    setSaving(true);
    setSuccessMsg('');
    setErrorMsg('');

    try {
      // 1. Validate by running a refresh with these keys first
      console.log('Testing fresh API parameters with a forced refresh...');
      const results = await priceRepository.refreshPrices({
        baseUrl,
        dailyResourceId,
        varietyResourceId,
        apiKey: mandiKey,
      });

      if (results && results.length > 0) {
        // 2. Only persist and activate when validation succeeds via repository
        await marketConfigRepository.saveConfig({
          geminiKey,
          mandiKey,
          baseUrl,
          dailyResourceId,
          varietyResourceId
        });

        setSuccessMsg('Settings saved successfully and validated. Active cache cleared.');
      } else {
        setErrorMsg('Saved settings, but testing the endpoints returned 0 records. Double check your API Key & Resource IDs.');
      }
    } catch (err: any) {
      setErrorMsg('Failed to validate connection: ' + (err.message || err));
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = async () => {
    setLoading(true);
    setSuccessMsg('');
    setErrorMsg('');
    try {
      await marketConfigRepository.resetConfig();
      await cacheRepository.clearPricesCache();

      // Re-read default configurations
      const config = await marketConfigRepository.getConfig();
      setGeminiKey(config.geminiKey);
      setMandiKey(config.mandiKey);
      setBaseUrl(config.baseUrl);
      setDailyResourceId(config.dailyResourceId);
      setVarietyResourceId(config.varietyResourceId);

      setSuccessMsg('Defaults restored successfully.');
    } catch (e) {
      setErrorMsg('Failed to restore defaults.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.iconBtn}>
          <ArrowLeft size={22} color={Colors.text.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>API Parameters Panel</Text>
        <View style={{ width: 40 }} />
      </View>

      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Reading active parameters...</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          
          {/* Informative Header */}
          <View style={styles.infoCard}>
            <ShieldAlert size={20} color="#E65100" style={styles.infoIcon} />
            <Text style={styles.infoText}>
              Modify these configurations at your own discretion. Saving new values forces a test connection. Invalid entries will fall back to local cached mock datasets.
            </Text>
          </View>

          {/* Form */}
          <View style={styles.formSection}>
            
            {/* Gemini API Key */}
            <View style={styles.inputGroup}>
              <View style={styles.labelRow}>
                <Key size={14} color={Colors.text.secondary} style={{ marginRight: 6 }} />
                <Text style={styles.label}>Gemini AI Key</Text>
              </View>
              <TextInput
                style={styles.inputField}
                placeholder="Google Gemini API Key..."
                placeholderTextColor={Colors.text.secondary}
                secureTextEntry={true}
                value={geminiKey}
                onChangeText={setGeminiKey}
              />
            </View>

            {/* AGMARKNET API Key */}
            <View style={styles.inputGroup}>
              <View style={styles.labelRow}>
                <Key size={14} color={Colors.text.secondary} style={{ marginRight: 6 }} />
                <Text style={styles.label}>AGMARKNET API Key (data.gov.in)</Text>
              </View>
              <TextInput
                style={styles.inputField}
                placeholder="56-digit data.gov.in API Key..."
                placeholderTextColor={Colors.text.secondary}
                secureTextEntry={true}
                value={mandiKey}
                onChangeText={setMandiKey}
              />
            </View>

            {/* Base URL */}
            <View style={styles.inputGroup}>
              <View style={styles.labelRow}>
                <Link size={14} color={Colors.text.secondary} style={{ marginRight: 6 }} />
                <Text style={styles.label}>AGMARKNET API Base URL</Text>
              </View>
              <TextInput
                style={styles.inputField}
                placeholder="Base URL endpoint..."
                placeholderTextColor={Colors.text.secondary}
                value={baseUrl}
                onChangeText={setBaseUrl}
              />
            </View>

            {/* Daily Price ID */}
            <View style={styles.inputGroup}>
              <View style={styles.labelRow}>
                <FileText size={14} color={Colors.text.secondary} style={{ marginRight: 6 }} />
                <Text style={styles.label}>Daily Prices Resource ID</Text>
              </View>
              <TextInput
                style={styles.inputField}
                placeholder="Resource ID UUID..."
                placeholderTextColor={Colors.text.secondary}
                value={dailyResourceId}
                onChangeText={setDailyResourceId}
              />
            </View>

            {/* Variety Price ID */}
            <View style={styles.inputGroup}>
              <View style={styles.labelRow}>
                <FileText size={14} color={Colors.text.secondary} style={{ marginRight: 6 }} />
                <Text style={styles.label}>Variety-Wise Prices Resource ID</Text>
              </View>
              <TextInput
                style={styles.inputField}
                placeholder="Resource ID UUID..."
                placeholderTextColor={Colors.text.secondary}
                value={varietyResourceId}
                onChangeText={setVarietyResourceId}
              />
            </View>

          </View>

          {/* Feedback messages */}
          {successMsg ? (
            <View style={styles.successBox}>
              <CheckCircle size={16} color="#2E7D32" style={{ marginRight: 8 }} />
              <Text style={styles.successText}>{successMsg}</Text>
            </View>
          ) : null}

          {errorMsg ? (
            <View style={styles.errorBox}>
              <ShieldAlert size={16} color="#D32F2F" style={{ marginRight: 8 }} />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          {/* Action buttons */}
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[styles.saveBtn, saving && styles.disabledBtn]}
              disabled={saving}
              onPress={handleSaveConfig}
            >
              {saving ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <>
                  <Save size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={styles.saveBtnText}>Save & Validate</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.resetBtn}
              onPress={handleResetDefaults}
            >
              <RefreshCcw size={16} color={Colors.text.secondary} style={{ marginRight: 6 }} />
              <Text style={styles.resetBtnText}>Reset Defaults</Text>
            </TouchableOpacity>
          </View>

        </ScrollView>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F7F9FA',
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
  scrollContent: {
    padding: 16,
  },
  infoCard: {
    backgroundColor: '#FFF3E0',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#FFE082',
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  infoIcon: {
    marginRight: 10,
    marginTop: 2,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    color: '#E65100',
    lineHeight: 16,
  },
  formSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EEEEEE',
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 14,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text.primary,
  },
  inputField: {
    height: 44,
    borderWidth: 1,
    borderColor: '#E2E2E2',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 13,
    color: Colors.text.primary,
    backgroundColor: '#FAFBFB',
  },
  successBox: {
    backgroundColor: '#E8F5E9',
    borderColor: '#C8E6C9',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  successText: {
    color: '#2E7D32',
    fontSize: 12,
    flex: 1,
  },
  errorBox: {
    backgroundColor: '#FFEBEE',
    borderColor: '#FFCDD2',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  errorText: {
    color: '#D32F2F',
    fontSize: 12,
    flex: 1,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 30,
  },
  saveBtn: {
    flex: 1,
    height: 48,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  disabledBtn: {
    opacity: 0.6,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  resetBtn: {
    height: 48,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  resetBtnText: {
    color: Colors.text.secondary,
    fontSize: 13,
    fontWeight: '600',
  },
});

export default MarketApiConfigScreen;

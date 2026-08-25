import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Switch,
  ActivityIndicator,
  StatusBar
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Bell,
  Trash2,
  AlertCircle,
  Plus,
  TrendingUp,
  TrendingDown,
  Info
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { cacheRepository } from '../../services/cacheRepository';
import { priceRepository } from '../../services/priceRepository';
import { PriceAlert, PriceRecord } from '../../services/marketModels';
import { Colors } from '../../constants/theme';
import { showSuccess, showError } from '../../utils/errorHandler';

export const PriceAlertsScreen = ({ navigation }: any) => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [pricesList, setPricesList] = useState<PriceRecord[]>([]);

  // Form states
  const [selectedCommodity, setSelectedCommodity] = useState('');
  const [selectedVariety, setSelectedVariety] = useState('');
  const [targetPrice, setTargetPrice] = useState('');
  const [condition, setCondition] = useState<'greater_than' | 'less_than'>('greater_than');
  const [formError, setFormError] = useState('');

  // Dropdown lists
  const [showCommodityDropdown, setShowCommodityDropdown] = useState(false);
  const [showVarietyDropdown, setShowVarietyDropdown] = useState(false);

  // Load alerts and prices
  const loadAlertsAndPrices = async () => {
    setLoading(true);
    try {
      const activeAlerts = await cacheRepository.getAlerts();
      setAlerts(activeAlerts);
      
      const currentPrices = await priceRepository.getPrices();
      setPricesList(currentPrices);
    } catch (err) {
      showError(err, undefined, t('errors.server', { defaultValue: 'Unable to load price alerts data.' }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlertsAndPrices();
  }, []);

  // Compute unique commodities
  const uniqueCommodities = useMemo(() => {
    const set = new Set<string>();
    pricesList.forEach(p => set.add(p.commodity));
    return Array.from(set).sort();
  }, [pricesList]);

  // Compute varieties for selected commodity
  const varietiesForSelected = useMemo(() => {
    if (!selectedCommodity) return [];
    const set = new Set<string>();
    pricesList
      .filter(p => p.commodity.toLowerCase() === selectedCommodity.toLowerCase())
      .forEach(p => set.add(p.variety));
    return Array.from(set).sort();
  }, [selectedCommodity, pricesList]);

  // Add alert submission
  const handleAddAlert = async () => {
    setFormError('');
    if (!selectedCommodity) {
      setFormError(t('marketIntel.errorSelectCommodity', { defaultValue: 'Please select a commodity.' }));
      return;
    }
    if (!selectedVariety) {
      setFormError(t('marketIntel.errorSelectVariety', { defaultValue: 'Please select a variety.' }));
      return;
    }
    if (!targetPrice || isNaN(Number(targetPrice)) || Number(targetPrice) <= 0) {
      setFormError(t('marketIntel.errorEnterPrice', { defaultValue: 'Please enter a valid target price.' }));
      return;
    }

    const newAlert: PriceAlert = {
      id: `alert_${Date.now()}`,
      commodity: selectedCommodity,
      variety: selectedVariety,
      condition,
      targetPrice: Math.round(Number(targetPrice)),
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    try {
      const updated = await cacheRepository.updateAlerts((current) => [...current, newAlert]);
      setAlerts(updated);

      // Reset form
      setSelectedCommodity('');
      setSelectedVariety('');
      setTargetPrice('');
      setCondition('greater_than');
      showSuccess(t('validation.alert_saved', { defaultValue: 'Price alert created successfully!' }));
    } catch (err) {
      showError(err, undefined, t('marketIntel.errorPersistFailed', { defaultValue: 'Failed to save alert. Try again.' }));
    }
  };

  // Delete alert
  const handleDeleteAlert = async (id: string) => {
    try {
      const updated = await cacheRepository.updateAlerts((current) => current.filter(a => a.id !== id));
      setAlerts(updated);
      showSuccess(t('validation.alert_deleted', { defaultValue: 'Price alert deleted successfully!' }));
    } catch (err) {
      showError(err, undefined, t('errors.server', { defaultValue: 'Failed to delete alert. Try again.' }));
    }
  };

  // Toggle active status
  const handleToggleAlert = async (id: string, val: boolean) => {
    try {
      const updated = await cacheRepository.updateAlerts((current) =>
        current.map(a => a.id === id ? { ...a, isActive: val } : a)
      );
      setAlerts(updated);
    } catch (err) {
      showError(err, undefined, t('errors.server', { defaultValue: 'Failed to update alert status.' }));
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
        <Text style={styles.headerTitle}>{t('marketIntel.priceAlerts')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        {/* Create Alert Section */}
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>{t('marketIntel.setPriceThresholdTrigger')}</Text>
          
          {/* Commodity Dropdown Selection */}
          <Text style={styles.label}>{t('marketIntel.stepSelectCommodity')}</Text>
          <TouchableOpacity
            style={styles.dropdownTrigger}
            onPress={() => {
              setShowCommodityDropdown(!showCommodityDropdown);
              setShowVarietyDropdown(false);
            }}
          >
            <Text style={[styles.dropdownTriggerText, !selectedCommodity && { color: Colors.text.secondary }]}>
              {selectedCommodity || t('marketIntel.chooseCrop')}
            </Text>
          </TouchableOpacity>
          
          {showCommodityDropdown && (
            <View style={styles.dropdownMenu}>
              {uniqueCommodities.map((item) => (
                <TouchableOpacity
                  key={item}
                  style={styles.dropdownOption}
                  onPress={() => {
                    setSelectedCommodity(item);
                    setSelectedVariety('');
                    setShowCommodityDropdown(false);
                  }}
                >
                  <Text style={styles.dropdownOptionText}>{item}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Variety Dropdown Selection */}
          <Text style={[styles.label, { marginTop: 14 }]}>{t('marketIntel.stepSelectVariety')}</Text>
          <TouchableOpacity
            style={[styles.dropdownTrigger, !selectedCommodity && styles.disabledTrigger]}
            disabled={!selectedCommodity}
            onPress={() => {
              setShowVarietyDropdown(!showVarietyDropdown);
              setShowCommodityDropdown(false);
            }}
          >
            <Text style={[styles.dropdownTriggerText, !selectedVariety && { color: Colors.text.secondary }]}>
              {selectedVariety || t('marketIntel.chooseVariety')}
            </Text>
          </TouchableOpacity>
          
          {showVarietyDropdown && (
            <View style={styles.dropdownMenu}>
              {varietiesForSelected.map((item) => (
                <TouchableOpacity
                  key={item}
                  style={styles.dropdownOption}
                  onPress={() => {
                    setSelectedVariety(item);
                    setShowVarietyDropdown(false);
                  }}
                >
                  <Text style={styles.dropdownOptionText}>{item}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Condition Selector */}
          <Text style={[styles.label, { marginTop: 14 }]}>{t('marketIntel.stepTriggerCondition')}</Text>
          <View style={styles.conditionRow}>
            <TouchableOpacity
              style={[
                styles.conditionBtn,
                condition === 'greater_than' && styles.activeConditionBtn,
              ]}
              onPress={() => setCondition('greater_than')}
            >
              <TrendingUp size={16} color={condition === 'greater_than' ? '#FFFFFF' : Colors.text.secondary} style={{ marginRight: 6 }} />
              <Text style={[styles.conditionBtnText, condition === 'greater_than' && styles.activeConditionBtnText]}>
                {t('marketIntel.risesAbove')}
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[
                styles.conditionBtn,
                condition === 'less_than' && styles.activeConditionBtn,
              ]}
              onPress={() => setCondition('less_than')}
            >
              <TrendingDown size={16} color={condition === 'less_than' ? '#FFFFFF' : Colors.text.secondary} style={{ marginRight: 6 }} />
              <Text style={[styles.conditionBtnText, condition === 'less_than' && styles.activeConditionBtnText]}>
                {t('marketIntel.fallsBelow')}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Target Price input */}
          <Text style={[styles.label, { marginTop: 14 }]}>{t('marketIntel.stepTargetPrice')}</Text>
          <View style={styles.inputContainer}>
            <Text style={styles.currencySymbol}>₹</Text>
            <TextInput
              style={styles.priceInput}
              placeholder={t('marketIntel.targetPricePlaceholder')}
              placeholderTextColor={Colors.text.secondary}
              keyboardType="number-pad"
              value={targetPrice}
              onChangeText={setTargetPrice}
            />
          </View>

          {formError ? (
            <View style={styles.errorContainer}>
              <AlertCircle size={14} color="#D32F2F" style={{ marginRight: 6 }} />
              <Text style={styles.errorText}>{formError}</Text>
            </View>
          ) : null}

          <TouchableOpacity style={styles.saveBtn} onPress={handleAddAlert}>
            <Plus size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
            <Text style={styles.saveBtnText}>{t('marketIntel.saveAlert')}</Text>
          </TouchableOpacity>
        </View>

        {/* Alerts List Section */}
        <View style={styles.listSection}>
          <Text style={styles.sectionTitle}>
            {t('marketIntel.activeAlertSubscriptions', { count: alerts.filter(a => a.isActive).length })}
          </Text>

          {loading ? (
            <ActivityIndicator color={Colors.primary} style={{ marginTop: 20 }} />
          ) : alerts.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Info size={32} color={Colors.text.secondary} />
              <Text style={styles.emptyText}>
                {t('marketIntel.noAlertsConfigured')}
              </Text>
            </View>
          ) : (
            alerts.map((item) => (
              <View key={item.id} style={[styles.alertCard, !item.isActive && styles.inactiveAlertCard]}>
                <View style={styles.alertCardLeft}>
                  <Text style={styles.alertCropName}>{item.commodity}</Text>
                  <Text style={styles.alertVarietyName}>{item.variety}</Text>
                  <View style={styles.triggerBadge}>
                    <Text style={styles.triggerBadgeText}>
                      {t('marketIntel.triggerWhenPrice', { operator: item.condition === 'greater_than' ? '≥' : '≤', price: item.targetPrice })}
                    </Text>
                  </View>
                </View>

                <View style={styles.alertCardRight}>
                  <Switch
                    value={item.isActive}
                    onValueChange={(val) => handleToggleAlert(item.id, val)}
                    trackColor={{ false: '#767577', true: Colors.secondary }}
                    thumbColor={item.isActive ? Colors.primary : '#f4f3f4'}
                  />
                  <TouchableOpacity
                    style={styles.deleteBtn}
                    onPress={() => handleDeleteAlert(item.id)}
                  >
                    <Trash2 size={16} color="#D32F2F" />
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>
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
  scrollContent: {
    padding: 16,
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EEEEEE',
    marginBottom: 20,
    zIndex: 9,
  },
  formTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text.primary,
    marginBottom: 14,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.text.secondary,
    marginBottom: 6,
  },
  dropdownTrigger: {
    height: 48,
    borderWidth: 1,
    borderColor: '#E2E2E2',
    borderRadius: 10,
    justifyContent: 'center',
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
  },
  disabledTrigger: {
    backgroundColor: '#F5F5F5',
    borderColor: '#EAEAEA',
  },
  dropdownTriggerText: {
    fontSize: 14,
    color: Colors.text.primary,
  },
  dropdownMenu: {
    borderWidth: 1,
    borderColor: '#E2E2E2',
    borderRadius: 10,
    marginTop: 4,
    backgroundColor: '#FFFFFF',
    maxHeight: 180,
    overflow: 'scroll',
  },
  dropdownOption: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderColor: '#F0F0F0',
  },
  dropdownOptionText: {
    fontSize: 14,
    color: Colors.text.primary,
  },
  conditionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  conditionBtn: {
    flex: 1,
    height: 44,
    borderWidth: 1,
    borderColor: '#E2E2E2',
    borderRadius: 10,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 4,
  },
  activeConditionBtn: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  conditionBtnText: {
    fontSize: 12,
    color: Colors.text.secondary,
    fontWeight: '600',
  },
  activeConditionBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  inputContainer: {
    height: 48,
    borderWidth: 1,
    borderColor: '#E2E2E2',
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  currencySymbol: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text.secondary,
    marginRight: 6,
  },
  priceInput: {
    flex: 1,
    fontSize: 15,
    color: Colors.text.primary,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  errorText: {
    color: '#D32F2F',
    fontSize: 12,
  },
  saveBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    height: 48,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 16,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  listSection: {
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text.primary,
    marginBottom: 12,
  },
  alertCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#EEEEEE',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  inactiveAlertCard: {
    opacity: 0.6,
  },
  alertCardLeft: {
    flex: 1,
  },
  alertCropName: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  alertVarietyName: {
    fontSize: 12,
    color: Colors.text.secondary,
    marginTop: 1,
  },
  triggerBadge: {
    backgroundColor: '#FFF3E0',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginTop: 8,
  },
  triggerBadgeText: {
    color: '#E65100',
    fontSize: 11,
    fontWeight: '600',
  },
  alertCardRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  deleteBtn: {
    padding: 8,
    marginLeft: 10,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EEEEEE',
  },
  emptyText: {
    marginTop: 10,
    color: Colors.text.secondary,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
});

export default PriceAlertsScreen;

import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  Alert,
} from 'react-native';
import { Colors } from '../../constants/theme';
import { SavedFarm, FarmHistoryEntry } from '../../services/farmStorageService';
import { X, Save, Trash2, MapPin, CheckCircle, Clock } from 'lucide-react-native';

interface Props {
  visible: boolean;
  onClose: () => void;
  savedFarms: SavedFarm[];
  currentFarm: SavedFarm | null;
  historyEntries: FarmHistoryEntry[];
  onSaveFarm: (name: string) => Promise<void>;
  onLoadFarm: (farm: SavedFarm) => void;
  onDeleteFarm: (id: string) => Promise<void>;
}

export const FarmManagerModal: React.FC<Props> = ({
  visible,
  onClose,
  savedFarms,
  currentFarm,
  historyEntries,
  onSaveFarm,
  onLoadFarm,
  onDeleteFarm,
}) => {
  const [farmName, setFarmName] = useState('');
  const [activeTab, setActiveTab] = useState<'farms' | 'history'>('farms');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!farmName.trim()) {
      Alert.alert('Farm Name Required', 'Please enter a name for your field or plot.');
      return;
    }
    setSaving(true);
    try {
      await onSaveFarm(farmName.trim());
      setFarmName('');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = (id: string, name: string) => {
    Alert.alert('Delete Farm', `Are you sure you want to delete "${name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => onDeleteFarm(id) },
    ]);
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.overlay}>
        <View style={styles.modalBox}>
          {/* Header */}
          <View style={styles.headerRow}>
            <Text style={styles.title}>Farm Manager & History</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={20} color={Colors.text.primary} />
            </TouchableOpacity>
          </View>

          {/* Tab Navigation */}
          <View style={styles.tabRow}>
            <TouchableOpacity
              style={[styles.tabBtn, activeTab === 'farms' && styles.activeTabBtn]}
              onPress={() => setActiveTab('farms')}
            >
              <Text
                style={[styles.tabText, activeTab === 'farms' && styles.activeTabText]}
              >
                Saved Farms ({savedFarms.length})
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tabBtn, activeTab === 'history' && styles.activeTabBtn]}
              onPress={() => setActiveTab('history')}
            >
              <Text
                style={[styles.tabText, activeTab === 'history' && styles.activeTabText]}
              >
                Readings Log ({historyEntries.length})
              </Text>
            </TouchableOpacity>
          </View>

          {activeTab === 'farms' ? (
            <>
              {/* Save Input */}
              <View style={styles.saveRow}>
                <TextInput
                  style={styles.input}
                  placeholder="New farm/plot name (e.g. North Acre)"
                  value={farmName}
                  onChangeText={setFarmName}
                  placeholderTextColor={Colors.text.muted}
                />
                <TouchableOpacity
                  style={styles.saveBtn}
                  onPress={handleSave}
                  disabled={saving}
                >
                  <Save size={16} color="#fff" />
                  <Text style={styles.saveBtnText}>Save</Text>
                </TouchableOpacity>
              </View>

              {/* Farms List */}
              <FlatList
                data={savedFarms}
                keyExtractor={(item) => item.id}
                style={styles.list}
                ListEmptyComponent={
                  <View style={styles.emptyWrap}>
                    <Text style={styles.emptyText}>No saved farms yet.</Text>
                    <Text style={styles.emptySubText}>
                      Save your current field location and crop profile above to track it over time.
                    </Text>
                  </View>
                }
                renderItem={({ item }) => {
                  const isCurrent = currentFarm?.id === item.id;
                  return (
                    <View style={[styles.farmItem, isCurrent && styles.farmItemActive]}>
                      <TouchableOpacity
                        style={styles.farmInfoWrap}
                        onPress={() => {
                          onLoadFarm(item);
                          onClose();
                        }}
                      >
                        <View style={styles.farmTitleRow}>
                          <Text style={styles.farmName}>{item.name}</Text>
                          {isCurrent && (
                            <View style={styles.selectedBadge}>
                              <CheckCircle size={12} color={Colors.primary} />
                              <Text style={styles.selectedText}>Active</Text>
                            </View>
                          )}
                        </View>
                        <View style={styles.farmMetaRow}>
                          <MapPin size={12} color={Colors.text.muted} />
                          <Text style={styles.farmCoords}>
                            {item.lat.toFixed(4)}, {item.lng.toFixed(4)}
                          </Text>
                          <Text style={styles.farmCrop}>
                            • {item.crop.toUpperCase()} ({item.stage})
                          </Text>
                        </View>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.deleteBtn}
                        onPress={() => confirmDelete(item.id, item.name)}
                      >
                        <Trash2 size={16} color={Colors.error} />
                      </TouchableOpacity>
                    </View>
                  );
                }}
              />
            </>
          ) : (
            /* History Readings Tab */
            <FlatList
              data={[...historyEntries].reverse()}
              keyExtractor={(item) => item.id}
              style={styles.list}
              ListEmptyComponent={
                <View style={styles.emptyWrap}>
                  <Text style={styles.emptyText}>No logged readings for this field yet.</Text>
                  <Text style={styles.emptySubText}>
                    Press "Log Current Reading" on the monitor screen to record health history.
                  </Text>
                </View>
              }
              renderItem={({ item }) => (
                <View style={styles.historyItem}>
                  <View style={styles.historyLeft}>
                    <View style={styles.historyDateRow}>
                      <Clock size={12} color={Colors.text.muted} />
                      <Text style={styles.historyDate}>
                        {new Date(item.timestamp).toLocaleString()}
                      </Text>
                    </View>
                    <Text style={styles.historyStatus}>{item.statusLabel}</Text>
                    <Text style={styles.historyStats}>
                      Soil: {item.soilMoisture != null ? `${item.soilMoisture}%` : '--'} • Temp:{' '}
                      {item.airTemp != null ? `${item.airTemp}°C` : '--'}
                      {item.yieldEstimate != null && ` • Yield: ${item.yieldEstimate} t/ha`}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.scorePill,
                      {
                        backgroundColor:
                          (item.healthScore ?? 0) >= 75
                            ? Colors.primary
                            : (item.healthScore ?? 0) >= 55
                            ? Colors.accent
                            : Colors.error,
                      },
                    ]}
                  >
                    <Text style={styles.scorePillText}>
                      {item.healthScore ?? '--'}
                    </Text>
                  </View>
                </View>
              )}
            />
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalBox: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '80%',
    minHeight: 400,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  closeBtn: {
    padding: 4,
  },
  tabRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  activeTabBtn: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.text.secondary,
  },
  activeTabText: {
    color: '#fff',
  },
  saveRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: Colors.text.primary,
  },
  saveBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 8,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  saveBtnText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  list: {
    flexGrow: 0,
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 16,
  },
  emptyText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text.primary,
    marginBottom: 4,
  },
  emptySubText: {
    fontSize: 12,
    color: Colors.text.muted,
    textAlign: 'center',
    lineHeight: 16,
  },
  farmItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    backgroundColor: Colors.background,
    marginBottom: 8,
  },
  farmItemActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight + '40',
  },
  farmInfoWrap: {
    flex: 1,
  },
  farmTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  farmName: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  selectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#fff',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  selectedText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.primary,
  },
  farmMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  farmCoords: {
    fontSize: 11,
    color: Colors.text.muted,
  },
  farmCrop: {
    fontSize: 11,
    color: Colors.text.secondary,
  },
  deleteBtn: {
    padding: 8,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 10,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    marginBottom: 8,
  },
  historyLeft: {
    flex: 1,
  },
  historyDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 2,
  },
  historyDate: {
    fontSize: 11,
    color: Colors.text.muted,
  },
  historyStatus: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text.primary,
    marginBottom: 2,
  },
  historyStats: {
    fontSize: 11,
    color: Colors.text.secondary,
  },
  scorePill: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  scorePillText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
  },
});

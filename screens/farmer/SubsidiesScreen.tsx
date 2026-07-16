import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { Colors } from '../../constants/theme';
import { api } from '../../services/api';
import { SubsidyCard } from '../../components/SubsidyCard';
import { useTranslation } from 'react-i18next';

const TYPES = ['All', 'Central', 'State'];

export const SubsidiesScreen = ({ navigation }: any) => {
  const { t } = useTranslation();
  const [subsidies, setSubsidies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeType, setActiveType] = useState('All');

  useEffect(() => {
    const fetchSubsidies = async () => {
      try {
        const data = await api.getSubsidies();
        setSubsidies(data);
      } catch (err) {
        console.warn('Error fetching subsidies', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSubsidies();
  }, []);

  const filteredSubsidies = subsidies.filter(s => activeType === 'All' || s.type === activeType);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topNav}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} accessibilityLabel={t('accessibility.back_button')}>
          <ArrowLeft size={24} color={Colors.text.primary} />
        </TouchableOpacity>
        <Text style={styles.navTitle}>{t('subsidies.govSubsidies')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <View style={styles.filterHeader}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
          {TYPES.map(type => (
            <TouchableOpacity
              key={type}
              style={[styles.chip, activeType === type && styles.chipActive]}
              onPress={() => setActiveType(type)}
            >
              <Text style={[styles.chipText, activeType === type && styles.chipTextActive]}>
                {t(`subsidies.types.${type}`, { defaultValue: type })}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={filteredSubsidies}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <SubsidyCard 
            subsidy={item} 
            onPress={() => navigation.navigate('SubsidyDetailScreen', { subsidy: item })} 
          />
        )}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={
          <View style={styles.center}>
            <Text style={styles.emptyText}>{t('subsidies.noSubsidies')}</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 40,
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
  filterHeader: {
    backgroundColor: Colors.card,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  filterScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipText: {
    color: Colors.text.secondary,
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#fff',
  },
  listContainer: {
    paddingVertical: 16,
    paddingBottom: 140,
  },
  emptyText: {
    color: Colors.text.secondary,
    fontSize: 16,
  }
});

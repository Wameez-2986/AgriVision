import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { AlertTriangle, Info, CheckCircle2, FlaskConical, Leaf, ShieldAlert } from 'lucide-react-native';
import { Colors } from '../constants/theme';
import { useTranslation } from 'react-i18next';

interface DiseaseResultProps {
  result: any;
}

export const DiseaseResult: React.FC<DiseaseResultProps> = ({ result }) => {
  const { t } = useTranslation();

  const getSeverityColor = (severity: string) => {
    switch (severity.toLowerCase()) {
      case 'healthy': return '#4CAF50';
      case 'mild': return '#FFC107';
      case 'moderate': return '#FF9800';
      case 'severe': return '#F44336';
      default: return Colors.primary;
    }
  };

  const severityColor = getSeverityColor(result.severity);

  return (
    <ScrollView style={styles.container}>
      <View style={[styles.headerCard, { borderTopColor: severityColor, borderTopWidth: 4 }]}>
        <View style={styles.titleRow}>
          <Text style={styles.diseaseName}>{result.diseaseName}</Text>
          <View style={[styles.badge, { backgroundColor: severityColor + '20' }]}>
            <Text style={[styles.badgeText, { color: severityColor }]}>{result.severity.toUpperCase()}</Text>
          </View>
        </View>
        <Text style={styles.confidence}>{t('disease.confidence')}: {result.confidence}%</Text>
        <Text style={styles.crop}><Leaf size={14} color={Colors.text.secondary} style={{marginEnd: 4}}/> {t('disease.crop', { defaultValue: 'Affected Crop' })}: {result.crop}</Text>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Info size={20} color={Colors.primary} />
          <Text style={styles.sectionTitle}>{t('buyer.description')}</Text>
        </View>
        <Text style={styles.bodyText}>{result.description}</Text>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <AlertTriangle size={20} color="#FF9800" />
          <Text style={styles.sectionTitle}>{t('disease.symptoms', { defaultValue: 'Symptoms' })}</Text>
        </View>
        {result.symptoms.map((sym: string, i: number) => (
          <View key={i} style={styles.listItem}>
            <View style={styles.bullet} />
            <Text style={styles.bodyText}>{sym}</Text>
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <FlaskConical size={20} color={Colors.secondary} />
          <Text style={styles.sectionTitle}>{t('disease.treatments')}</Text>
        </View>

        <Text style={styles.subTitle}>{t('disease.chemicalTreatment')}</Text>
        {result.treatments.chemical.map((item: string, i: number) => (
          <View key={`chem-${i}`} style={styles.listItem}>
            <CheckCircle2 size={16} color={Colors.secondary} />
            <Text style={styles.bodyText}>{item}</Text>
          </View>
        ))}

        <Text style={styles.subTitle}>{t('disease.organicTreatment')}</Text>
        {result.treatments.organic.map((item: string, i: number) => (
          <View key={`org-${i}`} style={styles.listItem}>
            <CheckCircle2 size={16} color="#8BC34A" />
            <Text style={styles.bodyText}>{item}</Text>
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <ShieldAlert size={20} color="#2196F3" />
          <Text style={styles.sectionTitle}>{t('disease.prevention')}</Text>
        </View>
        <Text style={styles.bodyText}>{result.prevention}</Text>
      </View>
      
      <View style={{height: 40}} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  headerCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  diseaseName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: Colors.text.primary,
    flex: 1,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
  },
  badgeText: {
    fontWeight: 'bold',
    fontSize: 12,
  },
  confidence: {
    fontSize: 14,
    color: Colors.text.secondary,
    marginBottom: 8,
  },
  crop: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.text.primary,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  subTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text.secondary,
    marginTop: 12,
    marginBottom: 8,
  },
  bodyText: {
    fontSize: 15,
    lineHeight: 22,
    color: Colors.text.primary,
    flex: 1,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
    gap: 8,
    paddingEnd: 16,
  },
  bullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.text.secondary,
    marginTop: 8,
  }
});

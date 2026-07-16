import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { CheckSquare, ExternalLink, ShieldCheck, FileText, Pickaxe } from 'lucide-react-native';
import * as WebBrowser from 'expo-web-browser';
import { Colors } from '../../constants/theme';
import { useTranslation } from 'react-i18next';

export const SubsidyDetailScreen = ({ route }: any) => {
  const { t } = useTranslation();
  const { subsidy } = route.params;

  const handleApply = async () => {
    await WebBrowser.openBrowserAsync(subsidy.applyLink, {
      toolbarColor: Colors.primary,
      presentationStyle: WebBrowser.WebBrowserPresentationStyle.FORM_SHEET,
      showTitle: true,
    });
  };

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{t(`subsidies.types.${subsidy.type}`, { defaultValue: subsidy.type })}</Text>
          </View>
          <Text style={styles.title}>{subsidy.name}</Text>
          <Text style={styles.ministry}>{subsidy.ministry}</Text>
        </View>

        <View style={styles.content}>
          
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Pickaxe size={20} color={Colors.primary} />
              <Text style={styles.sectionTitle}>{t('subsidies.benefits')}</Text>
            </View>
            <View style={styles.benefitCard}>
              <Text style={styles.benefitText}>{subsidy.benefit}</Text>
              <Text style={styles.detailText}>{subsidy.details}</Text>
            </View>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <ShieldCheck size={20} color={Colors.accent} />
              <Text style={styles.sectionTitle}>{t('subsidies.eligibilityCriteria')}</Text>
            </View>
            <View style={styles.listCard}>
              {subsidy.eligibility.map((item: string, index: number) => (
                <View key={index} style={styles.listItem}>
                  <View style={styles.bullet} />
                  <Text style={styles.listText}>{item}</Text>
                </View>
              ))}
              <View style={styles.specRow}>
                <Text style={styles.specLabel}>{t('subsidies.landSize')}</Text>
                <Text style={styles.specVal}>{subsidy.landSize}</Text>
              </View>
              <View style={styles.specRow}>
                <Text style={styles.specLabel}>{t('subsidies.incomeGroup')}</Text>
                <Text style={styles.specVal}>{subsidy.incomeGroup}</Text>
              </View>
            </View>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <FileText size={20} color={Colors.secondary} />
              <Text style={styles.sectionTitle}>{t('subsidies.requiredDocuments')}</Text>
            </View>
            <View style={styles.listCard}>
              {subsidy.requiredDocs.map((doc: string, index: number) => (
                <View key={index} style={styles.documentItem}>
                  <CheckSquare size={18} color={Colors.primary} />
                  <Text style={styles.documentText}>{doc}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={{ height: 100 }} />
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.applyBtn} onPress={handleApply} accessibilityRole="button">
          <Text style={styles.applyBtnText}>{t('subsidies.applyNow')}</Text>
          <ExternalLink size={20} color="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    backgroundColor: Colors.card,
    padding: 24,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 3,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.accent + '20',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginBottom: 12,
  },
  badgeText: {
    color: Colors.accent,
    fontWeight: 'bold',
    fontSize: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: Colors.text.primary,
    marginBottom: 8,
  },
  ministry: {
    fontSize: 14,
    color: Colors.text.secondary,
  },
  content: {
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  benefitCard: {
    backgroundColor: Colors.primary + '10',
    padding: 16,
    borderRadius: 12,
    borderStartWidth: 4,
    borderStartColor: Colors.primary,
  },
  benefitText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: Colors.primary,
    marginBottom: 8,
  },
  detailText: {
    fontSize: 15,
    color: Colors.text.primary,
    lineHeight: 22,
  },
  listCard: {
    backgroundColor: Colors.card,
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    gap: 12,
  },
  bullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.accent,
    marginTop: 8,
  },
  listText: {
    fontSize: 15,
    color: Colors.text.primary,
    flex: 1,
    lineHeight: 22,
  },
  specRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    marginTop: 8,
  },
  specLabel: {
    color: Colors.text.secondary,
    fontSize: 14,
  },
  specVal: {
    color: Colors.text.primary,
    fontWeight: '600',
    fontSize: 14,
  },
  documentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  documentText: {
    fontSize: 15,
    color: Colors.text.primary,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: Colors.card,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  applyBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  applyBtnText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  }
});

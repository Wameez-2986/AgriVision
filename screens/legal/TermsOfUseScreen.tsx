import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  Dimensions 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
  ArrowLeft, 
  Scale, 
  User, 
  Sprout, 
  ShoppingBag, 
  AlertTriangle,
  ChevronRight,
  BookOpen,
  Info
} from 'lucide-react-native';
import { Colors, Theme } from '../../constants/theme';
import { useTranslation } from 'react-i18next';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

type TabType = 'general' | 'farmers' | 'buyers' | 'disclaimers';

export const TermsOfUseScreen = ({ navigation }: any) => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<TabType>('general');

  const tabs = [
    { id: 'general', label: t('common.general', { defaultValue: 'General' }), icon: <User size={16} /> },
    { id: 'farmers', label: t('auth.iAmFarmer', { defaultValue: 'Farmers' }), icon: <Sprout size={16} /> },
    { id: 'buyers', label: t('auth.iAmBuyer', { defaultValue: 'Buyers' }), icon: <ShoppingBag size={16} /> },
    { id: 'disclaimers', label: t('common.disclaimers', { defaultValue: 'Disclaimers' }), icon: <AlertTriangle size={16} /> }
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'general':
        return (
          <View style={styles.tabContent}>
            <View style={styles.introCard}>
              <BookOpen size={24} color={Colors.primary} />
              <Text style={styles.introText}>
                {t('legal.termsIntro', { defaultValue: 'AgriVision operates a platform designed to connect agricultural producers with commercial buyers in India.' })}
              </Text>
            </View>

            <Text style={styles.subHeading}>{t('legal.generalSub1', { defaultValue: '1. User Eligibility' })}</Text>
            <Text style={styles.paragraph}>
              {t('legal.generalText1', { defaultValue: 'You must be at least 18 years old and hold the legal capacity to enter into binding agreements under Indian law. By using AgriVision, you represent and warrant that you meet these eligibility requirements.' })}
            </Text>

            <Text style={styles.subHeading}>{t('legal.generalSub2', { defaultValue: '2. Authentication & Security' })}</Text>
            <Text style={styles.paragraph}>
              {t('legal.generalText2', { defaultValue: 'Registration is securely completed through One-Time Password (OTP) validation sent directly to your active Indian mobile number.' })}
            </Text>
            <Text style={styles.bulletItem}>• {t('legal.generalBullet2_1', { defaultValue: 'You are solely responsible for all activities and transactions executed under your mobile number profile.' })}</Text>
            <Text style={styles.bulletItem}>• {t('legal.generalBullet2_2', { defaultValue: 'You agree not to transfer, share, or sell your account credentials to any third party.' })}</Text>

            <Text style={styles.subHeading}>{t('legal.generalSub3', { defaultValue: '3. Prohibited Platform Conduct' })}</Text>
            <Text style={styles.bulletItem}>• {t('legal.generalBullet3_1', { defaultValue: 'Impersonating any other individual, farmer, or buyer on the platform.' })}</Text>
            <Text style={styles.bulletItem}>• {t('legal.generalBullet3_2', { defaultValue: 'Posting fraudulent, inaccurate, misleading, or deceptive details.' })}</Text>
            <Text style={styles.bulletItem}>• {t('legal.generalBullet3_3', { defaultValue: 'Utilizing automated scrapers, bots, or script crawlers to collect platform details.' })}</Text>
          </View>
        );
      case 'farmers':
        return (
          <View style={styles.tabContent}>
            <Text style={styles.subHeading}>{t('legal.farmerSub1', { defaultValue: '1. Mandatory KYC Verification' })}</Text>
            <Text style={styles.paragraph}>
              {t('legal.farmerText1', { defaultValue: 'All Farmers wishing to list crop inventories must complete our comprehensive digital KYC (Know Your Customer) process.' })}
            </Text>
            <Text style={styles.bulletItem}>• **{t('legal.truthfulness', { defaultValue: 'Truthfulness' })}:** {t('legal.farmerBullet1_1', { defaultValue: 'You agree to submit highly accurate personal names, date of birth, village names, Gram Panchayat coordinates, and contact details.' })}</Text>
            <Text style={styles.bulletItem}>• **{t('legal.updates', { defaultValue: 'Updates' })}:** {t('legal.farmerBullet1_2', { defaultValue: 'If any details change (such as farm coordinates or crop specialties), you must proactively update your KYC details under the Profile section.' })}</Text>

            <Text style={styles.subHeading}>{t('legal.farmerSub2', { defaultValue: '2. Crop Listings Integrity' })}</Text>
            <Text style={styles.paragraph}>
              {t('legal.farmerText2', { defaultValue: 'Farmers are held legally responsible for all inventories posted on the platform:' })}
            </Text>
            <Text style={styles.bulletItem}>• {t('legal.farmerBullet2_1', { defaultValue: 'Crop prices, quantities, listing units, categories, and locations must reflect actual availabilities.' })}</Text>
            <Text style={styles.bulletItem}>• {t('legal.farmerBullet2_2', { defaultValue: 'Crop images uploaded must be real, recent, and unaltered representations of the crops being traded.' })}</Text>
            <Text style={styles.bulletItem}>• {t('legal.farmerBullet2_3', { defaultValue: 'Listed products must be owned directly by the listing farmer and free from any external legal claims or debts.' })}</Text>
          </View>
        );
      case 'buyers':
        return (
          <View style={styles.tabContent}>
            <Text style={styles.subHeading}>{t('legal.buyerSub1', { defaultValue: '1. Fair and Ethical Trade' })}</Text>
            <Text style={styles.paragraph}>
              {t('legal.buyerText1', { defaultValue: 'Buyers registered on AgriVision are expected to support rural ecosystems through fair and transparent trading practices.' })}
            </Text>

            <Text style={styles.subHeading}>{t('legal.buyerSub2', { defaultValue: '2. Data Privacy Constraints' })}</Text>
            <Text style={styles.paragraph}>
              {t('legal.buyerText2', { defaultValue: 'Farmers publish contact details (including phone numbers) to allow direct trade communication.' })}
            </Text>
            <Text style={styles.bulletItem}>• {t('legal.buyerBullet2_1', { defaultValue: 'You are strictly prohibited from harvesting, downloading, or compile-storing farmer phone lists for cold marketing, sales, or third-party redistributions.' })}</Text>
            <Text style={styles.bulletItem}>• {t('legal.buyerBullet2_2', { defaultValue: 'Farmer coordinates must only be used to facilitate genuine crop purchases.' })}</Text>

            <Text style={styles.subHeading}>{t('legal.buyerSub3', { defaultValue: '3. Direct Commercial Responsibilities' })}</Text>
            <Text style={styles.paragraph}>
              {t('legal.buyerText3', { defaultValue: 'All negotiations regarding crop prices, transport costs, cargo pick-up, payment structures, and trade terms are settled strictly between the buyer and the farmer directly.' })}
            </Text>
          </View>
        );
      case 'disclaimers':
        return (
          <View style={styles.tabContent}>
            <View style={styles.disclaimerBox}>
              <Text style={styles.disclaimerBoxTitle}>{t('legal.disclaimerTitle', { defaultValue: 'CRITICAL ADVISORY DISCLAIMER' })}</Text>
              <Text style={styles.disclaimerBoxText}>
                {t('legal.disclaimerText', { defaultValue: 'All agricultural news, government subsidies details, weather forecasts (via OpenWeather), and crop disease AI diagnostics (via Plant.id) are for informational and advisory support purposes only.' })}
              </Text>
            </View>

            <Text style={styles.subHeading}>{t('legal.disclaimerSub1', { defaultValue: '1. Platform Role & Transaction Disclaimer' })}</Text>
            <Text style={styles.paragraph}>
              {t('legal.disclaimerText1', { defaultValue: 'AgriVision acts strictly as a neutral classifieds matchmaking engine. We do not act as an escrow agent, agricultural inspector, broker, or transaction insurer. We make no representations regarding the quality, biological safety, weights, or merchantability of listed crops.' })}
            </Text>

            <Text style={styles.subHeading}>{t('legal.disclaimerSub2', { defaultValue: '2. Advisory Limitations' })}</Text>
            <Text style={styles.bulletItem}>• **{t('legal.weatherForecaster', { defaultValue: 'Weather Forecaster' })}:** {t('legal.disclaimerBullet2_1', { defaultValue: 'Forecasts are supplied by OpenWeather API. We are not responsible for deviations, sudden storms, or incorrect data readings.' })}</Text>
            <Text style={styles.bulletItem}>• **{t('legal.aiDiagnostics', { defaultValue: 'AI Disease Diagnostics' })}:** {t('legal.disclaimerBullet2_2', { defaultValue: 'Crop scans are mathematical probabilities generated using Plant.id. They are not professional agronomic certifications. Always verify chemical or biological treatment recipes with certified agricultural extensions before execution.' })}</Text>
            <Text style={styles.bulletItem}>• **{t('legal.noCropLiability', { defaultValue: 'No Crop Liability' })}:** {t('legal.disclaimerBullet2_3', { defaultValue: 'AgriVision is NOT liable for any crop death, yield failure, financial trading loss, or direct/indirect damages arising from reliance on platform services.' })}</Text>

            <Text style={styles.subHeading}>{t('legal.disclaimerSub3', { defaultValue: '3. Jurisdiction & Governing Law' })}</Text>
            <Text style={styles.paragraph}>
              {t('legal.disclaimerText3', { defaultValue: 'These terms are governed strictly by the laws of India. Any dispute, claim, or transaction litigation arising under these terms shall reside exclusively inside the competent courts of Raipur, Chhattisgarh, India.' })}
            </Text>
          </View>
        );
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerButton}>
          <ArrowLeft size={24} color={Colors.text.primary} />
        </TouchableOpacity>
        <View style={styles.titleContainer}>
          <Scale size={20} color={Colors.primary} style={{ marginEnd: 6 }} />
          <Text style={styles.headerTitle}>{t('legal.terms_title')}</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      {/* Tabs */}
      <View style={styles.tabBar}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <TouchableOpacity
              key={tab.id}
              style={[styles.tabItem, isActive && styles.tabItemActive]}
              onPress={() => setActiveTab(tab.id as TabType)}
              activeOpacity={0.8}
            >
              <View style={[styles.tabIconWrapper, isActive && styles.tabIconWrapperActive]}>
                {React.cloneElement(tab.icon, { color: isActive ? Colors.primary : Colors.text.secondary })}
              </View>
              <Text style={[styles.tabLabel, isActive && styles.tabLabelActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.container}>
        {/* Info Banner */}
        <View style={styles.subHeader}>
          <Info size={16} color={Colors.text.secondary} />
          <Text style={styles.subHeaderText}>
            {t('legal.termsSubHeader', { defaultValue: 'Please review the legal rules governing our marketplace and advisory services.' })}
          </Text>
        </View>

        {renderContent()}

        {/* Action / Acceptance Footer Card */}
        <View style={styles.acceptanceCard}>
          <Text style={styles.acceptanceTitle}>{t('legal.agreementAndCompliance', { defaultValue: 'Agreement and Compliance' })}</Text>
          <Text style={styles.acceptanceDesc}>
            {t('legal.termsAcceptanceDesc', { defaultValue: 'By utilizing the AgriVision application, you fully acknowledge, understand, and agree to follow these Terms.' })}
          </Text>
          <Text style={styles.lastUpdated}>{t('legal.lastUpdated', { defaultValue: 'Last Updated: August 18, 2026' })}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 20,
    backgroundColor: '#FFFFFF',
    elevation: 3,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  headerButton: {
    padding: 6,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text.primary,
    letterSpacing: -0.5,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border + '50',
    justifyContent: 'space-between',
  },
  tabItem: {
    alignItems: 'center',
    flex: 1,
    paddingVertical: 6,
    borderRadius: 14,
  },
  tabItemActive: {
    backgroundColor: Colors.primary + '08',
  },
  tabIconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#F8F9FA',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  tabIconWrapperActive: {
    backgroundColor: Colors.primary + '15',
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.text.secondary,
  },
  tabLabelActive: {
    color: Colors.primary,
    fontWeight: '800',
  },
  container: {
    padding: 20,
    paddingBottom: 40,
  },
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 12,
    marginBottom: 20,
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.border + '40',
  },
  subHeaderText: {
    flex: 1,
    fontSize: 12,
    color: Colors.text.secondary,
    fontWeight: '500',
    lineHeight: 16,
  },
  tabContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    marginBottom: 20,
  },
  introCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary + '0A',
    borderRadius: 16,
    padding: 14,
    gap: 12,
    marginBottom: 20,
  },
  introText: {
    flex: 1,
    fontSize: 13,
    color: Colors.text.primary,
    lineHeight: 18,
    fontWeight: '600',
  },
  subHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.primary,
    marginTop: 18,
    marginBottom: 8,
  },
  paragraph: {
    fontSize: 13,
    color: Colors.text.primary,
    lineHeight: 20,
    fontWeight: '500',
    marginBottom: 10,
  },
  bulletItem: {
    fontSize: 13,
    color: Colors.text.primary,
    lineHeight: 20,
    fontWeight: '500',
    paddingStart: 8,
    marginBottom: 8,
  },
  disclaimerBox: {
    backgroundColor: '#FFF8E1',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#FFE082',
    marginBottom: 16,
  },
  disclaimerBoxTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.accent,
    marginBottom: 6,
    letterSpacing: 0.5,
  },
  disclaimerBoxText: {
    fontSize: 13,
    color: '#5D4037',
    lineHeight: 18,
    fontWeight: '600',
  },
  acceptanceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.border + '60',
    alignItems: 'center',
  },
  acceptanceTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text.primary,
    marginBottom: 6,
  },
  acceptanceDesc: {
    fontSize: 12,
    color: Colors.text.secondary,
    textAlign: 'center',
    lineHeight: 18,
    fontWeight: '500',
    marginBottom: 12,
  },
  lastUpdated: {
    fontSize: 11,
    color: Colors.text.secondary,
    fontWeight: '700',
  },
});

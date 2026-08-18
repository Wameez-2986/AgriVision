import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  TextInput, 
  FlatList,
  Dimensions
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { 
  ArrowLeft, 
  ShieldCheck, 
  Camera, 
  MapPin, 
  Database, 
  ChevronDown, 
  ChevronUp, 
  Search, 
  FileText,
  UserCheck,
  CheckCircle2,
  AlertCircle
} from 'lucide-react-native';
import { Colors, Theme } from '../../constants/theme';
import { useTranslation } from 'react-i18next';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface Section {
  id: string;
  title: string;
  icon: React.ReactNode;
  summary: string;
  content: string[];
}

export const PrivacyPolicyScreen = ({ navigation }: any) => {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedSection, setExpandedSection] = useState<string | null>('1');

  const keyPermissions = [
    {
      name: t('legal.gpsLocation', { defaultValue: 'GPS Location' }),
      description: t('legal.gpsDesc', { defaultValue: 'Used for localized real-time weather alerts and advisory forecasts.' }),
      icon: <MapPin size={22} color={Colors.primary} />,
      status: t('legal.advisoryUse', { defaultValue: 'Advisory use' })
    },
    {
      name: t('legal.cameraPhotos', { defaultValue: 'Camera & Photos' }),
      description: t('legal.cameraDesc', { defaultValue: 'Used for taking crop images for marketplace and plant health diagnosis.' }),
      icon: <Camera size={22} color={Colors.accent} />,
      status: t('legal.listingScanning', { defaultValue: 'Listing & Scanning' })
    },
    {
      name: t('legal.secureStorage', { defaultValue: 'Secure Storage' }),
      description: t('legal.secureStorageDesc', { defaultValue: 'Encrypts and stores session credentials safely on your device.' }),
      icon: <Database size={22} color="#1E88E5" />,
      status: t('legal.sessionSafety', { defaultValue: 'Session safety' })
    }
  ];

  const sections: Section[] = [
    {
      id: '1',
      title: t('legal.sec1Title', { defaultValue: '1. Information We Collect' }),
      icon: <UserCheck size={20} color={Colors.primary} />,
      summary: t('legal.sec1Summary', { defaultValue: 'Personal and agricultural data collected based on user roles.' }),
      content: [
        t('legal.sec1Bullet1', { defaultValue: '• Phone Number: Required for registration and OTP-based secure authentication.' }),
        t('legal.sec1Bullet2', { defaultValue: '• KYC Profile (Farmers): Full Name, Date of Birth (for 18+ verification), Gender.' }),
        t('legal.sec1Bullet3', { defaultValue: '• Farming Location (Farmers): House or Village name, Gram Panchayat, District, State, and PIN code. Collected to verify local trade logistics.' }),
        t('legal.sec1Bullet4', { defaultValue: '• Crop Information: Data on primary, secondary, and other crops grown.' }),
        t('legal.sec1Bullet5', { defaultValue: '• Marketplace Listings: Product description, category, quantity, unit, price, and crop listing location.' })
      ]
    },
    {
      id: '2',
      title: t('legal.sec2Title', { defaultValue: '2. Device Permissions' }),
      icon: <Camera size={20} color={Colors.primary} />,
      summary: t('legal.sec2Summary', { defaultValue: 'Sensors and storage accessed to power advanced app features.' }),
      content: [
        t('legal.sec2Bullet1', { defaultValue: '• Location (GPS): Required to query the OpenWeather API and generate hyper-local weather advisory reports.' }),
        t('legal.sec2Bullet2', { defaultValue: '• Camera & Gallery: Required to capture and upload crop photos for listings and leaf scans for AI disease diagnosis.' }),
        t('legal.sec2Bullet3', { defaultValue: '• Secure Storage (Secure Store): Encrypts authentication tokens locally on your device storage to maintain active sessions securely.' })
      ]
    },
    {
      id: '3',
      title: t('legal.sec3Title', { defaultValue: '3. Data Usage & Purpose' }),
      icon: <FileText size={20} color={Colors.primary} />,
      summary: t('legal.sec3Summary', { defaultValue: 'How AgriVision processes and applies your details.' }),
      content: [
        t('legal.sec3Bullet1', { defaultValue: '• Establishing verification credentials in the farming marketplace to protect buyers and sellers from fraud.' }),
        t('legal.sec3Bullet2', { defaultValue: '• Sharing phone numbers of listing farmers with buyers to facilitate trade discussions and negotiations.' }),
        t('legal.sec3Bullet3', { defaultValue: '• Processing disease pictures to fetch biological, chemical, and cultural treatments via AI analysis.' }),
        t('legal.sec3Bullet4', { defaultValue: '• Distributing governmental subsidies and agricultural news updates relevant to your location.' })
      ]
    },
    {
      id: '4',
      title: t('legal.sec4Title', { defaultValue: '4. Third-Party Integrations' }),
      icon: <Database size={20} color={Colors.primary} />,
      summary: t('legal.sec4Summary', { defaultValue: 'Verified external services used to process information.' }),
      content: [
        t('legal.sec4Bullet1', { defaultValue: '• OpenWeather API: Uses location coordinates to deliver real-time weather forecasting. No personal identities are shared.' }),
        t('legal.sec4Bullet2', { defaultValue: '• Plant.id API: Receives plant images to carry out AI disease diagnostics and returns treatment guides.' }),
        t('legal.sec4Bullet3', { defaultValue: '• PostgreSQL Backend: Secure cloud servers hosted locally in compliance with Indian data sovereignty regulations.' })
      ]
    },
    {
      id: '5',
      title: t('legal.sec5Title', { defaultValue: '5. Your Rights under DPDPA 2023' }),
      icon: <ShieldCheck size={20} color={Colors.primary} />,
      summary: t('legal.sec5Summary', { defaultValue: 'Your control over personal information as a data owner.' }),
      content: [
        t('legal.sec5Bullet1', { defaultValue: '• Right to Access: View a full summary of personal data held about you in the app.' }),
        t('legal.sec5Bullet2', { defaultValue: '• Right to Correction: Update your KYC and address details anytime via the Profile tab.' }),
        t('legal.sec5Bullet3', { defaultValue: '• Right to Erasure: Request permanent deletion of product listings or your entire user account.' }),
        t('legal.sec5Bullet4', { defaultValue: '• Consent Withdrawal: Revoke GPS or Camera permissions in device settings, though it will disable weather and AI scanning features.' })
      ]
    },
    {
      id: '6',
      title: t('legal.sec6Title', { defaultValue: '6. Grievance & Compliance' }),
      icon: <AlertCircle size={20} color={Colors.primary} />,
      summary: t('legal.sec6Summary', { defaultValue: 'Grievance officer contact and legal dispute information.' }),
      content: [
        t('legal.sec6Bullet1', { defaultValue: '• We act as a Data Fiduciary under the Digital Personal Data Protection Act (DPDPA), 2023.' }),
        t('legal.sec6Bullet2', { defaultValue: '• For privacy questions or issues, email our Grievance Officer at support@agrivision.in.' }),
        t('legal.sec6Bullet3', { defaultValue: '• Grievance inquiries are acknowledged within 36 hours and resolved inside 30 days.' })
      ]
    }
  ];

  const toggleSection = (id: string) => {
    if (expandedSection === id) {
      setExpandedSection(null);
    } else {
      setExpandedSection(id);
    }
  };

  const filteredSections = sections.filter(sec => 
    sec.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    sec.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
    sec.content.some(c => c.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerButton}>
          <ArrowLeft size={24} color={Colors.text.primary} />
        </TouchableOpacity>
        <View style={styles.titleContainer}>
          <ShieldCheck size={20} color={Colors.primary} style={{ marginEnd: 6 }} />
          <Text style={styles.headerTitle}>{t('legal.privacy_title')}</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.container}>
        {/* Top Hero Banner */}
        <View style={styles.heroCard}>
          <View style={styles.heroBadge}>
            <Text style={styles.heroBadgeText}>{t('legal.dpdpaCompliant', { defaultValue: 'DPDPA Compliant' })}</Text>
          </View>
          <Text style={styles.heroTitle}>{t('legal.privacyMatters', { defaultValue: 'Your Privacy Matters' })}</Text>
          <Text style={styles.heroSubtitle}>
            {t('legal.privacySubtitle', { defaultValue: 'We build secure digital bridges for Indian farmers. Learn how we protect your KYC, location, and crop information.' })}
          </Text>
          <View style={styles.divider} />
          <Text style={styles.lastUpdated}>{t('legal.lastUpdated', { defaultValue: 'Last Updated: August 18, 2026' })}</Text>
        </View>

        {/* Search Bar */}
        <View style={styles.searchWrapper}>
          <Search size={20} color={Colors.text.secondary} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder={t('legal.searchPrivacyTopics', { defaultValue: 'Search privacy topics...' })}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor={Colors.text.secondary}
          />
        </View>

        {/* Key Practices Summary */}
        <View style={styles.practicesSection}>
          <Text style={styles.sectionHeading}>{t('legal.coreDataPermissions', { defaultValue: 'Core Data & Permissions' })}</Text>
          {keyPermissions.map((permission, idx) => (
            <View key={idx} style={styles.permissionCard}>
              <View style={styles.permissionIconWrapper}>
                {permission.icon}
              </View>
              <View style={styles.permissionMeta}>
                <View style={styles.permissionTitleRow}>
                  <Text style={styles.permissionName}>{permission.name}</Text>
                  <View style={styles.statusBadge}>
                    <Text style={styles.statusText}>{permission.status}</Text>
                  </View>
                </View>
                <Text style={styles.permissionDesc}>{permission.description}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Accordions */}
        <View style={styles.accordionContainer}>
          <Text style={styles.sectionHeading}>{t('legal.detailedSections', { defaultValue: 'Detailed Legal Sections' })}</Text>
          {filteredSections.length > 0 ? (
            filteredSections.map((sec) => {
              const isExpanded = expandedSection === sec.id;
              return (
                <View key={sec.id} style={[styles.accordionItem, isExpanded && styles.accordionItemExpanded]}>
                  <TouchableOpacity 
                    style={styles.accordionHeader} 
                    onPress={() => toggleSection(sec.id)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.accordionHeaderLeft}>
                      <View style={[styles.iconWrapper, isExpanded && styles.iconWrapperActive]}>
                        {sec.icon}
                      </View>
                      <View style={styles.titleWrapper}>
                        <Text style={styles.accordionTitle}>{sec.title}</Text>
                        <Text style={styles.accordionSummary} numberOfLines={1}>
                          {sec.summary}
                        </Text>
                      </View>
                    </View>
                    {isExpanded ? (
                      <ChevronUp size={20} color={Colors.text.secondary} />
                    ) : (
                      <ChevronDown size={20} color={Colors.text.secondary} />
                    )}
                  </TouchableOpacity>

                  {isExpanded && (
                    <View style={styles.accordionContent}>
                      <View style={styles.contentDivider} />
                      {sec.content.map((para, pIdx) => (
                        <Text key={pIdx} style={styles.contentParagraph}>
                          {para}
                        </Text>
                      ))}
                    </View>
                  )}
                </View>
              );
            })
          ) : (
            <View style={styles.emptySearchCard}>
              <AlertCircle size={32} color={Colors.text.secondary} />
              <Text style={styles.emptySearchText}>{t('legal.noSectionsFound', { defaultValue: 'No sections matching your search query.' })}</Text>
            </View>
          )}
        </View>

        {/* Consent Affirmation Banner */}
        <View style={styles.consentNoticeCard}>
          <CheckCircle2 size={24} color={Colors.primary} />
          <Text style={styles.consentNoticeText}>
            {t('legal.consentNoticeText', { defaultValue: 'Your data is stored securely and in strictly encrypted local buffers. You can revoke consents at any time.' })}
          </Text>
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
  container: {
    padding: 20,
    paddingBottom: 40,
  },
  heroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    elevation: 4,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    marginBottom: 20,
  },
  heroBadge: {
    backgroundColor: Colors.primary + '15',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginBottom: 16,
  },
  heroBadgeText: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: Colors.text.primary,
    marginBottom: 8,
  },
  heroSubtitle: {
    fontSize: 14,
    color: Colors.text.secondary,
    lineHeight: 20,
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 16,
  },
  lastUpdated: {
    fontSize: 12,
    color: Colors.text.secondary,
    fontWeight: '700',
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 52,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 24,
  },
  searchIcon: {
    marginEnd: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: Colors.text.primary,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.text.secondary,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 16,
    marginStart: 4,
  },
  practicesSection: {
    marginBottom: 28,
  },
  permissionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border + '50',
  },
  permissionIconWrapper: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#F8F9FA',
    justifyContent: 'center',
    alignItems: 'center',
    marginEnd: 16,
  },
  permissionMeta: {
    flex: 1,
  },
  permissionTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  permissionName: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text.primary,
  },
  statusBadge: {
    backgroundColor: '#F1F3F5',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 10,
    color: Colors.text.secondary,
    fontWeight: '800',
  },
  permissionDesc: {
    fontSize: 12,
    color: Colors.text.secondary,
    lineHeight: 16,
    fontWeight: '500',
  },
  accordionContainer: {
    marginBottom: 24,
  },
  accordionItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    marginBottom: 12,
    elevation: 2,
    borderWidth: 1,
    borderColor: Colors.border + '30',
    overflow: 'hidden',
  },
  accordionItemExpanded: {
    borderColor: Colors.primary + '40',
  },
  accordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  accordionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginEnd: 10,
  },
  iconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.primary + '0A',
    justifyContent: 'center',
    alignItems: 'center',
    marginEnd: 14,
  },
  iconWrapperActive: {
    backgroundColor: Colors.primary + '15',
  },
  titleWrapper: {
    flex: 1,
  },
  accordionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.text.primary,
  },
  accordionSummary: {
    fontSize: 12,
    color: Colors.text.secondary,
    marginTop: 2,
    fontWeight: '500',
  },
  accordionContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  contentDivider: {
    height: 1,
    backgroundColor: Colors.border + '50',
    marginBottom: 14,
  },
  contentParagraph: {
    fontSize: 13,
    color: Colors.text.primary,
    lineHeight: 20,
    marginBottom: 10,
    fontWeight: '500',
  },
  emptySearchCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptySearchText: {
    color: Colors.text.secondary,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  consentNoticeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primary + '08',
    borderRadius: 18,
    padding: 16,
    gap: 14,
    borderWidth: 1,
    borderColor: Colors.primary + '20',
  },
  consentNoticeText: {
    flex: 1,
    fontSize: 12,
    color: Colors.text.secondary,
    lineHeight: 18,
    fontWeight: '600',
  },
});

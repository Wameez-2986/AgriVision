import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BadgeCheck, User, Sprout, LogOut, ChevronRight, Settings, HelpCircle, ShieldCheck, Globe, Scale } from 'lucide-react-native';
import { Colors } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import { useTranslation } from 'react-i18next';
import { changeLanguage } from '../../i18n';
import { showError } from '../../utils/errorHandler';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const ProfileScreen = ({ navigation }: any) => {
  const { user, logout } = useAuth();
  const { t, i18n } = useTranslation();
  const [langModalVisible, setLangModalVisible] = React.useState(false);

  const LANGUAGES = [
    { code: 'en', label: 'English' },
    { code: 'hi', label: 'हिन्दी' },
    { code: 'te', label: 'తెలుగు' },
    { code: 'ta', label: 'தமிழ்' },
  ];

  const handleLogout = () => {
    Alert.alert(
      t('profile.logoutConfirmTitle', { defaultValue: 'Log Out' }),
      t('profile.logoutConfirmMessage', { defaultValue: 'Are you sure you want to log out?' }),
      [
        { text: t('common.cancel', { defaultValue: 'Cancel' }), style: 'cancel' },
        { 
          text: t('common.logout', { defaultValue: 'Logout' }), 
          style: 'destructive',
          onPress: async () => {
            try {
              await logout();
            } catch (err) {
              showError(err, undefined, t('errors.auth', { defaultValue: 'Failed to log out. Please try again.' }));
            }
          }
        }
      ]
    );
  };

  const getInitials = (name: string) => {
    if (!name) return 'U';
    return name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase();
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topHeader}>
        <Text style={styles.headerTitle}>{t('nav.profile')}</Text>
        <TouchableOpacity style={styles.settingsBtn} accessibilityLabel={t('accessibility.settings_btn')}>
          <Settings size={22} color={Colors.text.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        {/* Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatarWrapper}>
             <View style={styles.avatarInner}>
                <Text style={styles.avatarText}>{getInitials(user?.fullName || '')}</Text>
             </View>
             <View style={styles.verifiedFloating}>
                <BadgeCheck size={20} color="#FFF" fill={Colors.primary} />
             </View>
          </View>
          <View style={styles.profileMeta}>
            <Text style={styles.userName}>{user?.fullName || t('profile.valuedUser', { defaultValue: 'Valued User' })}</Text>
            <Text style={styles.userPhone}>{user?.email || (user?.phoneNumber ? '+91 ' + user?.phoneNumber : '')}</Text>
            <View style={styles.roleTag}>
              <Text style={styles.roleTagText}>
                {user?.role ? t(`profile.roles.${user.role.toLowerCase()}`, { defaultValue: user.role }) : ''}
              </Text>
            </View>
          </View>
        </View>

        {/* Security / Verification Banner */}
        <View style={styles.banner}>
          <View style={styles.bannerIcon}>
            <ShieldCheck size={24} color={Colors.primary} />
          </View>
          <View style={styles.bannerTxt}>
            <Text style={styles.bannerTit}>{t('profile.identityVerified')}</Text>
            <Text style={styles.bannerSub}>{t('profile.securedText')}</Text>
          </View>
        </View>

        {/* Improved Menu Section */}
        <View style={styles.sectionGroup}>
          <Text style={styles.groupHeader}>{t('profile.settings')}</Text>
          
          <TouchableOpacity 
            style={styles.menuRow} 
            onPress={() => setLangModalVisible(true)}
            accessibilityLabel={t('accessibility.select_lang_btn')}
          >
            <View style={[styles.menuIcon, { backgroundColor: Colors.primary + '10' }]}>
              <Globe size={20} color={Colors.primary} />
            </View>
            <View style={styles.menuTxt}>
               <Text style={styles.menuLabel}>{t('profile.language')}</Text>
               <Text style={styles.menuSub}>{LANGUAGES.find(l => l.code === i18n.language)?.label || 'English'}</Text>
            </View>
            <ChevronRight size={18} color={Colors.border} />
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.menuRow}>
            <View style={[styles.menuIcon, { backgroundColor: Colors.primary + '10' }]}>
              <User size={20} color={Colors.primary} />
            </View>
            <View style={styles.menuTxt}>
               <Text style={styles.menuLabel}>{t('profile.personalInfo')}</Text>
               <Text style={styles.menuSub}>{t('profile.personalDesc')}</Text>
            </View>
            <ChevronRight size={18} color={Colors.border} />
          </TouchableOpacity>

          {user?.role === 'farmer' && (
            <TouchableOpacity style={styles.menuRow}>
              <View style={[styles.menuIcon, { backgroundColor: Colors.accent + '10' }]}>
                <Sprout size={20} color={Colors.accent} />
              </View>
              <View style={styles.menuTxt}>
                 <Text style={styles.menuLabel}>{t('profile.cropSpecs')}</Text>
                 <Text style={styles.menuSub}>{t('profile.cropDesc')}</Text>
              </View>
              <ChevronRight size={18} color={Colors.border} />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.sectionGroup}>
          <Text style={styles.groupHeader}>{t('profile.legal')}</Text>
          
          <TouchableOpacity style={styles.menuRow} onPress={() => navigation.navigate('PrivacyPolicy')}>
            <View style={[styles.menuIcon, { backgroundColor: Colors.primary + '10' }]}>
              <ShieldCheck size={20} color={Colors.primary} />
            </View>
            <View style={styles.menuTxt}>
               <Text style={styles.menuLabel}>{t('profile.privacyPolicy')}</Text>
               <Text style={styles.menuSub}>{t('profile.privacyDesc')}</Text>
            </View>
            <ChevronRight size={18} color={Colors.border} />
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.menuRow} onPress={() => navigation.navigate('TermsOfUse')}>
            <View style={[styles.menuIcon, { backgroundColor: Colors.primary + '10' }]}>
              <Scale size={20} color={Colors.primary} />
            </View>
            <View style={styles.menuTxt}>
               <Text style={styles.menuLabel}>{t('profile.termsOfService')}</Text>
               <Text style={styles.menuSub}>{t('profile.termsDesc')}</Text>
            </View>
            <ChevronRight size={18} color={Colors.border} />
          </TouchableOpacity>
        </View>

        <View style={styles.sectionGroup}>
          <Text style={styles.groupHeader}>{t('profile.supportGroup')}</Text>
          
          <TouchableOpacity style={styles.menuRow}>
            <View style={[styles.menuIcon, { backgroundColor: '#F1F3F5' }]}>
              <HelpCircle size={20} color={Colors.text.primary} />
            </View>
            <View style={styles.menuTxt}>
               <Text style={styles.menuLabel}>{t('profile.helpFeedback')}</Text>
               <Text style={styles.menuSub}>{t('profile.helpDesc')}</Text>
            </View>
            <ChevronRight size={18} color={Colors.border} />
          </TouchableOpacity>

          <TouchableOpacity style={[styles.menuRow, styles.logoutRow]} onPress={handleLogout}>
            <View style={[styles.menuIcon, { backgroundColor: '#FFEBEE' }]}>
              <LogOut size={20} color="#D32F2F" />
            </View>
            <View style={styles.menuTxt}>
               <Text style={[styles.menuLabel, { color: '#D32F2F' }]}>{t('common.logout')}</Text>
               <Text style={styles.menuSub}>{t('profile.logoutDesc')}</Text>
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.appFooter}>
          <Text style={styles.appVersion}>AgriVision Version 1.0.0</Text>
          <Text style={styles.appQuote}>{t('auth.tagline')}</Text>
        </View>
      </ScrollView>

      {/* Language Selection Modal */}
      {langModalVisible && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{t('profile.selectLanguage')}</Text>
            {LANGUAGES.map((lang) => (
              <TouchableOpacity 
                key={lang.code} 
                style={[styles.langBtn, i18n.language === lang.code && styles.langBtnActive]}
                onPress={() => {
                  changeLanguage(lang.code);
                  setLangModalVisible(false);
                }}
              >
                <Text style={[styles.langBtnText, i18n.language === lang.code && styles.langBtnTextActive]}>
                  {lang.label}
                </Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setLangModalVisible(false)}>
              <Text style={styles.modalCloseTxt}>{t('common.cancel')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 24,
    backgroundColor: '#FFFFFF',
    elevation: 4,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  headerTitle: { fontSize: 24, fontWeight: '900', color: Colors.text.primary, letterSpacing: -0.5 },
  settingsBtn: { padding: 8, backgroundColor: '#F1F3F5', borderRadius: 12 },
  scrollContent: { padding: 24, paddingBottom: 160 },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 24,
    borderRadius: 32,
    marginBottom: 32,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 15,
  },
  avatarWrapper: {
    position: 'relative',
  },
  avatarInner: {
    width: 90,
    height: 90,
    borderRadius: 36,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 5,
    borderColor: Colors.primary + '15',
  },
  avatarText: { fontSize: 36, fontWeight: '900', color: '#fff' },
  verifiedFloating: { position: 'absolute', bottom: -5, right: -5, backgroundColor: '#FFFFFF', borderRadius: 12, padding: 2 },
  profileMeta: { marginStart: 24, flex: 1, gap: 4 },
  userName: { fontSize: 24, fontWeight: '900', color: Colors.text.primary },
  userPhone: { fontSize: 14, color: Colors.text.secondary, fontWeight: '600' },
  roleTag: {
    backgroundColor: Colors.primary + '12',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 10,
    alignSelf: 'flex-start',
    marginTop: 8,
  },
  roleTagText: { color: Colors.primary, fontSize: 11, fontWeight: '800' },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 24,
    borderRadius: 28,
    marginBottom: 40,
    borderWidth: 1,
    borderColor: Colors.border + '50',
  },
  bannerIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: Colors.primary + '10',
    justifyContent: 'center',
    alignItems: 'center',
    marginEnd: 20,
  },
  bannerTxt: { flex: 1, gap: 4 },
  bannerTit: { fontSize: 18, fontWeight: '900', color: Colors.primary },
  bannerSub: { fontSize: 13, color: Colors.text.secondary, lineHeight: 18, fontWeight: '500' },
  sectionGroup: { marginBottom: 32 },
  groupHeader: {
    fontSize: 14,
    fontWeight: '900',
    color: Colors.text.secondary,
    marginBottom: 16,
    marginStart: 4,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 24,
    marginBottom: 12,
    elevation: 2,
  },
  menuIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginEnd: 16,
  },
  menuTxt: { flex: 1, gap: 2 },
  menuLabel: { fontSize: 17, fontWeight: '800', color: Colors.text.primary },
  menuSub: { fontSize: 12, color: Colors.text.secondary, fontWeight: '500' },
  logoutRow: { marginTop: 8 },
  appFooter: { alignItems: 'center', marginTop: 12, opacity: 0.6 },
  appVersion: { fontSize: 12, fontWeight: '800', color: Colors.text.primary, letterSpacing: 1 },
  appQuote: { fontSize: 11, color: Colors.text.secondary, marginTop: 4, fontWeight: '600' },
  modalOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', zIndex: 100 },
  modalContent: { backgroundColor: '#fff', padding: 24, borderRadius: 24, width: '80%', elevation: 10 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 16, textAlign: 'center', color: Colors.text.primary },
  langBtn: { padding: 16, borderRadius: 12, marginBottom: 8, backgroundColor: '#F1F3F5', alignItems: 'center' },
  langBtnActive: { backgroundColor: Colors.primary + '20', borderWidth: 1, borderColor: Colors.primary },
  langBtnText: { fontSize: 16, fontWeight: '600', color: Colors.text.primary },
  langBtnTextActive: { color: Colors.primary, fontWeight: 'bold' },
  modalCloseBtn: { marginTop: 12, padding: 16, alignItems: 'center' },
  modalCloseTxt: { color: Colors.text.secondary, fontWeight: 'bold', fontSize: 16 }
});

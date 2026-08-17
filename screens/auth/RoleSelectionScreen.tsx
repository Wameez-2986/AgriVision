import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Image, 
  Dimensions,
  Alert,
  ActivityIndicator
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Theme } from '../../constants/theme';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react-native';
import { useAuth } from '../../context/AuthContext';

const { width } = Dimensions.get('window');

import { showError } from '../../utils/errorHandler';

export const RoleSelectionScreen = ({ navigation }: any) => {
  const { t } = useTranslation();
  const { selectRole } = useAuth();
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSelectRole = async (role: 'Farmer' | 'Buyer') => {
    if (!agreed) {
      setError(true);
      showError(
        t('auth.termsError', { defaultValue: "You must read and agree to AgriVision's Terms of Use and Privacy Policy to continue." }),
        t('kyc.confirmTitle', { defaultValue: 'Agreement Required' })
      );
      return;
    }
    
    setSaving(true);
    try {
      const lowercaseRole = role.toLowerCase() as 'farmer' | 'buyer';
      await selectRole(lowercaseRole);
    } catch (err: any) {
      showError(err, undefined, t('auth.roleSaveError', { defaultValue: 'Failed to save selected role. Please try again.' }));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.welcomeText}>{t('auth.welcome')}</Text>
          <Text style={styles.title}>{t('auth.continueAs')}</Text>
        </View>

        <View style={styles.rolesContainer}>
          <TouchableOpacity 
            style={[styles.roleCard, saving && styles.roleCardDisabled]}
            onPress={() => handleSelectRole('Farmer')}
            activeOpacity={0.8}
            disabled={saving}
            accessibilityRole="button"
          >
            <View style={[styles.iconContainer, styles.farmerIcon]}>
              <Text style={styles.roleEmoji}>🌾</Text>
            </View>
            <Text style={styles.roleTitle}>{t('auth.iAmFarmer')}</Text>
            <Text style={styles.roleDesc}>{t('auth.farmerDesc')}</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.roleCard, saving && styles.roleCardDisabled]}
            onPress={() => handleSelectRole('Buyer')}
            activeOpacity={0.8}
            disabled={saving}
            accessibilityRole="button"
          >
            <View style={[styles.iconContainer, styles.buyerIcon]}>
              <Text style={styles.roleEmoji}>🛒</Text>
            </View>
            <Text style={styles.roleTitle}>{t('auth.iAmBuyer')}</Text>
            <Text style={styles.roleDesc}>{t('auth.buyerDesc')}</Text>
          </TouchableOpacity>
        </View>

        {/* Consent Checkbox */}
        <View style={styles.checkboxWrapper}>
          <View style={styles.checkboxContainer}>
            <TouchableOpacity
              style={[
                styles.customCheckbox,
                agreed && styles.customCheckboxChecked,
                error && !agreed ? styles.customCheckboxError : null
              ]}
              onPress={() => {
                setAgreed(!agreed);
                if (error) setError(false);
              }}
              activeOpacity={0.7}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: agreed }}
            >
              {agreed && <Check size={16} color="#FFFFFF" strokeWidth={3} />}
            </TouchableOpacity>
            <Text style={styles.checkboxLabel}>
              {t('kyc.agreeTerms')}{' '}
              <Text 
                style={styles.legalLinkText} 
                onPress={() => navigation.navigate('TermsOfUse')}
              >
                {t('profile.termsOfService')}
              </Text>{' '}
              {t('common.and', { defaultValue: 'and' })}{' '}
              <Text 
                style={styles.legalLinkText} 
                onPress={() => navigation.navigate('PrivacyPolicy')}
              >
                {t('profile.privacyPolicy')}
              </Text>.
            </Text>
          </View>
          {error && !agreed && (
            <Text style={styles.customErrorText}>{t('validation.agree_terms', { defaultValue: 'You must agree to terms to continue.' })}</Text>
          )}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>{t('auth.tagline')}</Text>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    flex: 1,
    padding: Theme.spacing.xl,
    justifyContent: 'center',
  },
  header: {
    marginBottom: 40,
    alignItems: 'center',
  },
  welcomeText: {
    fontSize: 16,
    color: Colors.text.secondary,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginBottom: 8,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.text.primary,
  },
  rolesContainer: {
    gap: 20,
  },
  roleCard: {
    backgroundColor: Colors.card,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    elevation: 4,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  roleCardDisabled: {
    opacity: 0.6,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  farmerIcon: {
    backgroundColor: Colors.primary + '15',
  },
  buyerIcon: {
    backgroundColor: Colors.accent + '15',
  },
  roleEmoji: {
    fontSize: 40,
  },
  roleTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text.primary,
    marginBottom: 8,
  },
  roleDesc: {
    fontSize: 14,
    color: Colors.text.secondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  footer: {
    marginTop: 60,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    color: Colors.text.secondary,
    fontStyle: 'italic',
  },
  checkboxWrapper: {
    marginTop: 32,
    marginBottom: -16,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.md,
  },
  customCheckbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.card,
  },
  customCheckboxChecked: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  customCheckboxError: {
    borderColor: '#D32F2F',
  },
  checkboxLabel: {
    flex: 1,
    fontSize: 14,
    color: Colors.text.primary,
    lineHeight: 20,
  },
  legalLinkText: {
    color: Colors.primary,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  customErrorText: {
    color: '#D32F2F',
    fontSize: 12,
    marginTop: 4,
    marginStart: 36,
  },
});

import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Image, 
  TouchableOpacity, 
  KeyboardAvoidingView, 
  Platform,
  ScrollView,
  Alert,
  ActivityIndicator,
  TextInput
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSignIn, useOAuth } from '@clerk/clerk-expo';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { Colors, Theme } from '../../constants/theme';
import { InputField } from '../../components/InputField';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useTranslation } from 'react-i18next';
import { checkRateLimit, recordFailedAttempt, resetRateLimit } from '../../utils/rateLimiter';
import { sanitizeLog } from '../../utils/securityConfig';
import { securityAuditLogger } from '../../utils/securityAuditLogger';
import { abuseProtection } from '../../utils/abuseProtection';

WebBrowser.maybeCompleteAuthSession();

export const LoginScreen = ({ navigation }: any) => {
  const { t } = useTranslation();
  const { signIn } = useSignIn() as any;
  const { startOAuthFlow } = useOAuth({ strategy: 'oauth_google' });

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState(''); // Hidden honeypot field
  const [emailLoading, setEmailLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    try {
      const { createdSessionId, setActive } = await startOAuthFlow({
        redirectUrl: Linking.createURL('/oauth-redirect', { scheme: 'agrivision' }),
      });

      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId });
        securityAuditLogger.logAuthAttempt('LOGIN_SUCCESS', undefined, undefined);
      }
    } catch (err: any) {
      sanitizeLog('Google Sign-In Error', err);
      securityAuditLogger.logAuthAttempt('LOGIN_FAILURE', undefined, undefined, err);
      Alert.alert(
        t('common.error'),
        err.message || t('auth.googleSignInError', { defaultValue: 'An error occurred during Google Sign-In. Please try again.' })
      );
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleEmailSignIn = async () => {
    if (!signIn) return;

    // Bot Mitigation: Honeypot check
    if (abuseProtection.isBotHoneypotTriggered(websiteUrl, 'LoginForm')) {
      Alert.alert(t('common.error'), t('validation.invalid_credentials', { defaultValue: 'Invalid email or password.' }));
      return;
    }

    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedEmail || !password) {
      Alert.alert(t('common.error'), t('validation.enter_credentials', { defaultValue: 'Please enter both email and password.' }));
      return;
    }

    // Rate Limiting Check
    const rateLimitKey = `login_${trimmedEmail}`;
    const rateLimit = await checkRateLimit(rateLimitKey, 5, 15 * 60 * 1000, 15 * 60 * 1000);
    if (!rateLimit.allowed) {
      const minutes = Math.ceil(rateLimit.retryAfterSeconds / 60);
      securityAuditLogger.logAuthAttempt('LOCKOUT', trimmedEmail);
      Alert.alert(
        t('common.error'),
        `Too many failed login attempts. Account temporarily locked for security. Please try again in ${minutes} minute(s).`
      );
      return;
    }

    setEmailLoading(true);
    try {
      const { error } = await signIn.password({
        emailAddress: trimmedEmail,
        password,
      });

      if (error) {
        throw error;
      }

      if (signIn.status === 'complete') {
        await resetRateLimit(rateLimitKey);
        setPassword(''); // Clear sensitive password from memory
        securityAuditLogger.logAuthAttempt('LOGIN_SUCCESS', trimmedEmail);
        await signIn.finalize({
          navigate: () => {
            // Signed-in session finalized, AuthContext will sync with Supabase automatically.
          },
        });
      } else {
        await recordFailedAttempt(rateLimitKey);
        setPassword('');
        securityAuditLogger.logAuthAttempt('LOGIN_FAILURE', trimmedEmail, undefined, 'Incomplete sign-in status');
        Alert.alert(t('common.error'), t('auth.loginIncomplete', { defaultValue: 'Your sign-in status is incomplete. Please contact support.' }));
      }
    } catch (err: any) {
      await recordFailedAttempt(rateLimitKey);
      setPassword(''); // Always wipe password state on error
      sanitizeLog('Email Sign-In Failure', err);
      securityAuditLogger.logAuthAttempt('LOGIN_FAILURE', trimmedEmail, undefined, err);

      let errMsg = t('validation.invalid_credentials', { defaultValue: 'Invalid email or password.' });
      if (err.errors?.[0]?.message) {
        errMsg = err.errors[0].message;
      }
      Alert.alert(t('common.error'), errMsg);
    } finally {
      setEmailLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View style={styles.logoContainer}>
              <Image 
                source={require('../../assets/logo.png')} 
                style={styles.logo}
                resizeMode="contain"
              />
            </View>
            <Text style={styles.appName}>AgriVision</Text>
            <Text style={styles.subtext}>{t('auth.tagline', { defaultValue: 'Kisan ki Seva, Hamare Haath' })}</Text>
          </View>

          {/* Social Sign-In (Primary Option) */}
          <View style={styles.socialContainer}>
            <TouchableOpacity 
              style={[styles.googleButton, googleLoading && styles.disabledButton]} 
              onPress={handleGoogleSignIn}
              disabled={googleLoading || emailLoading}
              activeOpacity={0.8}
              accessibilityRole="button"
            >
              {googleLoading ? (
                <ActivityIndicator color={Colors.primary} />
              ) : (
                <View style={styles.googleContent}>
                  <Text style={styles.googleEmoji}>🌟</Text>
                  <Text style={styles.googleButtonText}>{t('auth.continueGoogle', { defaultValue: 'Continue with Google' })}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          {/* Divider */}
          <View style={styles.dividerContainer}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>{t('auth.continueEmail', { defaultValue: 'or continue with email' })}</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Email / Password Form (Secondary Option) */}
          <View style={styles.form}>
            {/* Honeypot field (hidden from human users, targets automated bots) */}
            <TextInput 
              style={{ display: 'none', height: 0, opacity: 0 }} 
              value={websiteUrl} 
              onChangeText={setWebsiteUrl} 
              autoCapitalize="none"
              accessible={false}
              importantForAccessibility="no"
            />

            <InputField
              label={t('auth.emailLabel')}
              placeholder={t('auth.emailPlaceholder')}
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
              editable={!emailLoading && !googleLoading}
            />

            <InputField
              label={t('auth.passwordLabel', { defaultValue: 'Password' })}
              placeholder={t('auth.passwordPlaceholder', { defaultValue: 'Enter your password' })}
              secureTextEntry={true}
              autoCapitalize="none"
              value={password}
              onChangeText={setPassword}
              editable={!emailLoading && !googleLoading}
            />

            <TouchableOpacity 
              onPress={() => navigation.navigate('ForgotPassword')}
              style={styles.forgotLink}
              disabled={emailLoading || googleLoading}
              accessibilityRole="button"
            >
              <Text style={styles.forgotText}>{t('auth.forgotPassword', { defaultValue: 'Forgot Password?' })}</Text>
            </TouchableOpacity>

            <PrimaryButton 
              title={t('auth.signIn', { defaultValue: 'Sign In' })}
              onPress={handleEmailSignIn}
              loading={emailLoading}
              disabled={googleLoading}
              style={styles.button}
            />

            <View style={styles.registerContainer}>
              <Text style={styles.registerLabel}>{t('auth.dontHaveAccount', { defaultValue: "Don't have an account? " })}</Text>
              <TouchableOpacity onPress={() => navigation.navigate('SignUp')} disabled={emailLoading || googleLoading}>
                <Text style={styles.registerLink}>{t('auth.signUp', { defaultValue: 'Sign Up' })}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  container: {
    padding: Theme.spacing.xl,
    flexGrow: 1,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: Theme.spacing.xl,
  },
  logoContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  logo: {
    width: 50,
    height: 50,
  },
  appName: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.primary,
    marginTop: Theme.spacing.md,
  },
  subtext: {
    fontSize: 14,
    color: Colors.text.secondary,
    marginTop: 4,
    textAlign: 'center',
  },
  socialContainer: {
    marginBottom: Theme.spacing.lg,
  },
  googleButton: {
    backgroundColor: '#FFFFFF',
    height: 56,
    borderRadius: Theme.borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.border,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
  },
  googleContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  googleEmoji: {
    fontSize: 18,
  },
  googleButtonText: {
    color: Colors.text.primary,
    fontSize: 16,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.5,
    backgroundColor: Colors.border,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Theme.spacing.lg,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  dividerText: {
    marginHorizontal: 12,
    color: Colors.text.secondary,
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  form: {
    width: '100%',
  },
  forgotLink: {
    alignSelf: 'flex-end',
    marginBottom: Theme.spacing.lg,
  },
  forgotText: {
    color: Colors.primary,
    fontWeight: '700',
    fontSize: 14,
  },
  button: {
    marginTop: Theme.spacing.sm,
  },
  registerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: Theme.spacing.xl,
  },
  registerLabel: {
    color: Colors.text.secondary,
    fontSize: 14,
  },
  registerLink: {
    color: Colors.primary,
    fontWeight: '700',
    fontSize: 14,
  },
});

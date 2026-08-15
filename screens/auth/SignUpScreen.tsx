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
  TextInput
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSignUp } from '@clerk/clerk-expo';
import { Colors, Theme } from '../../constants/theme';
import { InputField } from '../../components/InputField';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useTranslation } from 'react-i18next';
import { validatePassword } from '../../utils/passwordValidation';
import { checkRateLimit, recordFailedAttempt, recordAttempt, resetRateLimit } from '../../utils/rateLimiter';
import { sanitizeLog, maskEmail } from '../../utils/securityConfig';
import { abuseProtection } from '../../utils/abuseProtection';

export const SignUpScreen = ({ navigation }: any) => {
  const { t } = useTranslation();
  const { signUp, fetchStatus } = useSignUp() as any;

  const getLocalizedError = (err: any, fallbackKey: string, defaultFallbackMsg: string) => {
    if (err?.errors?.[0]?.code) {
      const errCode = err.errors[0].code;
      const translationKey = `auth.errors.${errCode}`;
      const translated = t(translationKey);
      if (translated && translated !== translationKey) {
        return translated;
      }
    }
    return t(fallbackKey, { defaultValue: defaultFallbackMsg });
  };

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState(''); // Hidden honeypot field for bot mitigation
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);

  const passwordValidation = validatePassword(password);

  const handleSignUpSubmit = async () => {
    if (!signUp) return;

    // Bot Mitigation: Honeypot check
    if (abuseProtection.isBotHoneypotTriggered(websiteUrl, 'SignUpForm')) {
      Alert.alert(t('common.error'), t('validation.invalid_credentials', { defaultValue: 'Invalid email or password.' }));
      return;
    }

    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedEmail || !password || !confirmPassword) {
      Alert.alert(t('common.error'), t('validation.fill_fields', { defaultValue: 'Please fill in all fields.' }));
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert(t('common.error'), t('validation.passwords_dont_match', { defaultValue: 'Passwords do not match.' }));
      return;
    }

    // Strict Password Policy Validation
    if (!passwordValidation.isValid) {
      const translatedErrors = passwordValidation.errors.map(errKey =>
        t(errKey, {
          defaultValue:
            errKey === 'validation.password_empty' ? 'Password cannot be empty.' :
            errKey === 'validation.password_length' ? 'Password must be at least 8 characters long.' :
            errKey === 'validation.password_uppercase' ? 'Password must contain at least one uppercase letter.' :
            errKey === 'validation.password_lowercase' ? 'Password must contain at least one lowercase letter.' :
            errKey === 'validation.password_number' ? 'Password must contain at least one number.' :
            errKey === 'validation.password_special' ? 'Password must contain at least one special character.' : errKey
        })
      );
      Alert.alert(
        t('common.error'),
        `${t('validation.password_requirements', { defaultValue: 'Password does not meet security requirements:' })}\n• ${translatedErrors.join('\n• ')}`
      );
      return;
    }

    // Rate limit signup requests using ACCOUNT_CREATION bucket
    const rateLimit = await abuseProtection.checkRateLimit('ACCOUNT_CREATION', 'device_signup');
    if (!rateLimit.allowed) {
      const minutes = Math.ceil(rateLimit.retryAfterSeconds / 60);
      Alert.alert(
        t('common.error'),
        t('auth.tooManySignupAttempts', {
          defaultValue: `Too many registration attempts. Please try again in ${minutes} minute(s).`,
          minutes
        })
      );
      return;
    }

    setLoading(true);
    await abuseProtection.recordAttempt('ACCOUNT_CREATION', 'device_signup');
    try {
      const { error } = await signUp.password({
        emailAddress: trimmedEmail,
        password,
      });

      if (error) {
        throw error;
      }

      await signUp.verifications.sendEmailCode();
      setPassword(''); // Clear plaintext password from state
      setConfirmPassword('');
    } catch (err: any) {
      sanitizeLog('Sign-Up Error', err);
      const errMsg = getLocalizedError(err, 'auth.signUpFailed', 'Failed to sign up.');
      Alert.alert(t('common.error'), errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    if (!signUp) return;
    if (!code) {
      Alert.alert(t('common.error'), t('validation.enter_code', { defaultValue: 'Please enter the verification code.' }));
      return;
    }

    const trimmedEmail = email.trim().toLowerCase();
    const rateLimitKey = `otp_verify_${trimmedEmail}`;
    const rateLimit = await checkRateLimit(rateLimitKey, 5, 10 * 60 * 1000, 10 * 60 * 1000);

    if (!rateLimit.allowed) {
      const minutes = Math.ceil(rateLimit.retryAfterSeconds / 60);
      Alert.alert(
        t('common.error'),
        `Too many failed verification attempts. Please try again in ${minutes} minute(s).`
      );
      return;
    }

    setLoading(true);
    try {
      const { error } = await signUp.verifications.verifyEmailCode({
        code: code.trim(),
      });

      if (error) {
        throw error;
      }

      if (signUp.status === 'complete') {
        await resetRateLimit(rateLimitKey);
        await signUp.finalize({
          navigate: () => {
            // Success! The session is finalized, and AuthContext will synchronize automatically.
          },
        });
      } else {
        await recordFailedAttempt(rateLimitKey);
        sanitizeLog('Verification succeeded but sign up state incomplete', {
          status: signUp.status,
          missingFields: signUp.missingFields,
        });
        Alert.alert(t('common.error'), t('auth.signUpIncomplete', { defaultValue: 'Sign-up status is incomplete. Please contact support.' }));
      }
    } catch (err: any) {
      await recordFailedAttempt(rateLimitKey);
      sanitizeLog('Verification Error', err);
      const errMsg = getLocalizedError(err, 'validation.invalid_code', 'Invalid verification code.');
      Alert.alert(t('common.error'), errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (!signUp) return;
    const trimmedEmail = email.trim().toLowerCase();
    const rateLimitKey = `resend_otp_${trimmedEmail}`;
    const rateLimit = await checkRateLimit(rateLimitKey, 3, 10 * 60 * 1000, 5 * 60 * 1000);

    if (!rateLimit.allowed) {
      const minutes = Math.ceil(rateLimit.retryAfterSeconds / 60);
      Alert.alert(
        t('common.error'),
        `Please wait ${minutes} minute(s) before requesting a new verification code.`
      );
      return;
    }

    setLoading(true);
    try {
      await recordAttempt(rateLimitKey); // Track resend count before API call
      await signUp.verifications.sendEmailCode();
      Alert.alert(
        t('auth.codeSent', { defaultValue: 'Code Sent' }), 
        t('auth.codeSentDesc', { defaultValue: 'A new verification code has been sent to your email.' })
      );
    } catch (err: any) {
      sanitizeLog('Resend Code Error', err);
      const errMsg = getLocalizedError(err, 'auth.resetCodeSentFailed', 'Failed to resend code.');
      Alert.alert(t('common.error'), errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleStartOver = async () => {
    navigation.goBack();
  };

  // Render Verification screen if email code verification is required
  if (
    signUp &&
    signUp.status === 'missing_requirements' &&
    signUp.unverifiedFields.includes('email_address') &&
    signUp.missingFields.length === 0
  ) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView 
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
            <View style={styles.header}>
              <Text style={styles.title}>{t('auth.verifyAccount', { defaultValue: 'Verify Account' })}</Text>
              <Text style={styles.subtext}>
                {t('auth.verifyAccountDesc', { 
                  defaultValue: `We sent a 6-digit verification code to ${maskEmail(email)}`,
                  email: maskEmail(email)
                })}
              </Text>
            </View>

            <View style={styles.form}>
              <Text style={styles.label}>{t('auth.codeLabel')}</Text>
              <View style={styles.codeFieldContainer}>
                <TextInput
                  style={styles.codeInput}
                  placeholder={t('auth.codePlaceholder')}
                  placeholderTextColor={Colors.text.secondary}
                  keyboardType="numeric"
                  maxLength={6}
                  value={code}
                  onChangeText={setCode}
                  editable={!loading && fetchStatus !== 'fetching'}
                />
              </View>

              <PrimaryButton 
                title={t('auth.verifyEmail', { defaultValue: 'Verify Email' })}
                onPress={handleVerifyCode}
                loading={loading || fetchStatus === 'fetching'}
                style={styles.button}
              />

              <TouchableOpacity 
                style={styles.resendLink} 
                onPress={handleResendCode}
                disabled={loading || fetchStatus === 'fetching'}
              >
                <Text style={styles.resendLinkText}>{t('auth.resendOtp')}</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.startOverLink} 
                onPress={handleStartOver}
                disabled={loading || fetchStatus === 'fetching'}
              >
                <Text style={styles.startOverLinkText}>{t('auth.cancelGoBack', { defaultValue: 'Cancel & Go Back' })}</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  // Render normal Sign Up Form
  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
          <TouchableOpacity 
            onPress={() => navigation.navigate('Login')}
            style={styles.backLink}
            accessibilityLabel={t('accessibility.back_button')}
          >
            <Text style={styles.backLinkText}>{t('auth.backToSignIn', { defaultValue: 'Back to Sign In' })}</Text>
          </TouchableOpacity>

          <View style={styles.header}>
            <View style={styles.logoContainer}>
              <Image 
                source={require('../../assets/logo.png')} 
                style={styles.logo}
                resizeMode="contain"
              />
            </View>
            <Text style={styles.appName}>{t('auth.createAccount', { defaultValue: 'Create Account' })}</Text>
            <Text style={styles.subtext}>{t('auth.signUpDesc', { defaultValue: 'Join AgriVision for direct market access' })}</Text>
          </View>

          <View style={styles.form}>
            {/* Honeypot field (hidden from human users, targets automated spam bots) */}
            <TextInput 
              style={{ display: 'none', height: 0, opacity: 0 }} 
              value={websiteUrl} 
              onChangeText={setWebsiteUrl} 
              autoCapitalize="none"
              tabIndex={-1} 
            />

            <InputField
              label={t('auth.emailLabel')}
              placeholder={t('auth.emailPlaceholder')}
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
              editable={!loading}
            />

            <InputField
              label={t('auth.passwordLabel')}
              placeholder={t('auth.passwordPlaceholder')}
              secureTextEntry={true}
              autoCapitalize="none"
              value={password}
              onChangeText={setPassword}
              editable={!loading}
            />

            {password.length > 0 && (
              <View style={styles.strengthContainer}>
                <Text style={styles.strengthLabel}>
                  {t('auth.passwordStrength', { defaultValue: 'Strength:' })} <Text style={{ fontWeight: '700' }}>{t(`auth.strength_${passwordValidation.strengthLabel.toLowerCase().replace(/\s+/g, '_')}`, { defaultValue: passwordValidation.strengthLabel })}</Text>
                </Text>
              </View>
            )}

            <InputField
              label={t('auth.confirmPasswordLabel')}
              placeholder={t('auth.confirmPasswordPlaceholder')}
              secureTextEntry={true}
              autoCapitalize="none"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              editable={!loading}
            />

            <PrimaryButton 
              title={t('auth.signUp')}
              onPress={handleSignUpSubmit}
              loading={loading}
              style={styles.button}
            />

            <View style={styles.registerContainer}>
              <Text style={styles.registerLabel}>{t('auth.alreadyHaveAccount', { defaultValue: 'Already have an account? ' })}</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Login')} disabled={loading}>
                <Text style={styles.registerLink}>{t('auth.signIn')}</Text>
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
  backLink: {
    position: 'absolute',
    top: 20,
    start: 20,
    zIndex: 10,
  },
  backLinkText: {
    color: Colors.primary,
    fontWeight: '700',
    fontSize: 14,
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
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.text.primary,
    marginBottom: 8,
  },
  subtext: {
    fontSize: 14,
    color: Colors.text.secondary,
    marginTop: 4,
    textAlign: 'center',
    lineHeight: 20,
  },
  form: {
    width: '100%',
  },
  button: {
    marginTop: Theme.spacing.md,
  },
  strengthContainer: {
    marginBottom: Theme.spacing.sm,
    paddingHorizontal: 4,
  },
  strengthLabel: {
    fontSize: 12,
    color: Colors.text.secondary,
  },
  resendLink: {
    alignItems: 'center',
    marginTop: 20,
  },
  resendLinkText: {
    color: Colors.primary,
    fontWeight: '700',
    fontSize: 15,
  },
  startOverLink: {
    alignItems: 'center',
    marginTop: 15,
  },
  startOverLinkText: {
    color: Colors.text.secondary,
    fontWeight: '600',
    fontSize: 14,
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
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.text.primary,
    marginBottom: Theme.spacing.xs,
    marginStart: 4,
  },
  codeFieldContainer: {
    marginBottom: Theme.spacing.lg,
  },
  codeInput: {
    height: 52,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Theme.borderRadius.md,
    paddingHorizontal: Theme.spacing.md,
    fontSize: 18,
    fontWeight: '600',
    color: Colors.text.primary,
    textAlign: 'center',
    letterSpacing: 2,
  },
});

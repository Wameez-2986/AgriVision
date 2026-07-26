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
  Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSignIn } from '@clerk/clerk-expo';
import { Colors, Theme } from '../../constants/theme';
import { InputField } from '../../components/InputField';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useTranslation } from 'react-i18next';
import { checkRateLimit, recordFailedAttempt } from '../../utils/rateLimiter';
import { sanitizeLog } from '../../utils/securityConfig';

export const ForgotPasswordScreen = ({ navigation }: any) => {
  const { t } = useTranslation();
  const { signIn } = useSignIn() as any;
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestReset = async () => {
    if (!signIn) return;
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedEmail) {
      Alert.alert(t('common.error'), t('validation.email_required', { defaultValue: 'Please enter your email address.' }));
      return;
    }

    // Rate limiting check: Max 3 password reset requests per 10 minutes
    const rateLimitKey = `forgot_password_${trimmedEmail}`;
    const rateLimit = await checkRateLimit(rateLimitKey, 3, 10 * 60 * 1000, 10 * 60 * 1000);
    if (!rateLimit.allowed) {
      const minutes = Math.ceil(rateLimit.retryAfterSeconds / 60);
      Alert.alert(
        t('common.error'),
        `Too many password reset requests for this email. Please wait ${minutes} minute(s) before trying again.`
      );
      return;
    }

    setLoading(true);
    try {
      await recordFailedAttempt(rateLimitKey); // Increment request count before API call

      await signIn.create({
        identifier: trimmedEmail,
      });

      await signIn.resetPasswordEmailCode.sendCode();

      Alert.alert(
        t('auth.codeSent', { defaultValue: 'Code Sent' }), 
        t('auth.resetCodeSentDesc', { defaultValue: 'A 6-digit password reset verification code has been sent to your email.' }),
        [
          { 
            text: t('common.ok'), 
            onPress: () => navigation.navigate('ResetPassword', { email: trimmedEmail }) 
          }
        ]
      );
    } catch (err: any) {
      sanitizeLog('Forgot Password Request Error', err);
      let errMsg = t('auth.resetCodeSentFailed', { defaultValue: 'Failed to send reset code.' });
      if (err.errors?.[0]?.message) {
        errMsg = err.errors[0].message;
      }
      Alert.alert(t('common.error'), errMsg);
    } finally {
      setLoading(false);
    }
  };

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
            <Text style={styles.backLinkText}>{t('auth.backToLogin', { defaultValue: 'Back to Login' })}</Text>
          </TouchableOpacity>

          <View style={styles.header}>
            <View style={styles.logoContainer}>
              <Image 
                source={require('../../assets/logo.png')} 
                style={styles.logo}
                resizeMode="contain"
              />
            </View>
            <Text style={styles.appName}>{t('auth.forgotPassword', { defaultValue: 'Reset Password' })}</Text>
            <Text style={styles.subtext}>{t('auth.forgotPasswordDesc', { defaultValue: 'Enter your email to receive a password reset verification code' })}</Text>
          </View>

          <View style={styles.form}>
            <InputField
              label={t('auth.emailLabel')}
              placeholder={t('auth.emailPlaceholder')}
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
              editable={!loading}
            />

            <PrimaryButton 
              title={t('auth.sendCode')}
              onPress={handleRequestReset}
              loading={loading}
              style={styles.button}
            />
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
    marginTop: Theme.spacing.sm,
  },
});

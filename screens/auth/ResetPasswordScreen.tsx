import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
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
import { validatePassword } from '../../utils/passwordValidation';
import { checkRateLimit, recordFailedAttempt, resetRateLimit } from '../../utils/rateLimiter';
import { sanitizeLog, maskEmail } from '../../utils/securityConfig';

export const ResetPasswordScreen = ({ route, navigation }: any) => {
  const { t } = useTranslation();
  const { email } = route.params || {};
  const { signIn } = useSignIn() as any;

  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const passwordValidation = validatePassword(password);

  const handleResetPassword = async () => {
    if (!signIn) return;
    const trimmedCode = code.trim();

    if (!trimmedCode || !password || !confirmPassword) {
      Alert.alert(t('common.error'), t('validation.fill_fields', { defaultValue: 'Please fill in all fields.' }));
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert(t('common.error'), t('validation.passwords_dont_match', { defaultValue: 'Passwords do not match.' }));
      return;
    }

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
        `${t('validation.password_requirements', { defaultValue: 'New password does not meet security requirements:' })}\n• ${translatedErrors.join('\n• ')}`
      );
      return;
    }

    // Rate Limit Reset OTP Verification Attempts (max 5 per 10 minutes)
    const rateLimitKey = `reset_code_${email ? email.toLowerCase().trim() : 'session'}`;
    const rateLimit = await checkRateLimit(rateLimitKey, 5, 10 * 60 * 1000, 10 * 60 * 1000);

    if (!rateLimit.allowed) {
      const minutes = Math.ceil(rateLimit.retryAfterSeconds / 60);
      Alert.alert(
        t('common.error'),
        t('auth.tooManyResetAttempts', {
          defaultValue: `Too many invalid reset code attempts. Please wait ${minutes} minute(s) before trying again.`,
          minutes
        })
      );
      return;
    }

    setLoading(true);
    try {
      const { error: verifyError } = await signIn.resetPasswordEmailCode.verifyCode({
        code: trimmedCode,
      });

      if (verifyError) {
        throw verifyError;
      }

      const { error: submitError } = await signIn.resetPasswordEmailCode.submitPassword({
        password,
      });

      if (submitError) {
        throw submitError;
      }

      if (signIn.status === 'complete') {
        await resetRateLimit(rateLimitKey);
        setPassword('');
        setConfirmPassword('');
        await signIn.finalize({
          navigate: () => {
            // Success! The session is finalized, and AuthContext will synchronize automatically.
          },
        });
        Alert.alert(
          t('common.success'), 
          t('auth.resetSuccess', { defaultValue: 'Your password has been reset successfully!' }),
          [{ text: t('common.ok') }]
        );
      } else {
        await recordFailedAttempt(rateLimitKey);
        setPassword('');
        setConfirmPassword('');
        sanitizeLog('Password reset status incomplete', signIn.status);
        Alert.alert(t('common.error'), t('auth.resetIncomplete', { defaultValue: 'Could not complete the password reset. Please try again.' }));
      }
    } catch (err: any) {
      await recordFailedAttempt(rateLimitKey);
      setPassword(''); // Clear password memory
      setConfirmPassword('');
      sanitizeLog('Reset Password Error', err);

      let errMsg = t('auth.resetCodeSentFailed', { defaultValue: 'Failed to reset password. Please check the code and try again.' });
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
            <Text style={styles.backLinkText}>{t('common.cancel')}</Text>
          </TouchableOpacity>

          <View style={styles.header}>
            <Text style={styles.title}>{t('auth.resetPasswordTitle', { defaultValue: 'New Password' })}</Text>
            <Text style={styles.subtext}>
              {t('auth.resetPasswordDesc', { 
                defaultValue: `Enter the 6-digit code sent to ${email ? maskEmail(email) : 'your email'} and choose your new password`,
                email: email ? maskEmail(email) : t('auth.emailLabel')
              })}
            </Text>
          </View>

          <View style={styles.form}>
            <InputField
              label={t('auth.codeLabel')}
              placeholder={t('auth.codePlaceholder')}
              keyboardType="numeric"
              maxLength={6}
              value={code}
              onChangeText={setCode}
              editable={!loading}
            />

            <InputField
              label={t('auth.newPasswordLabel')}
              placeholder={t('auth.passwordPlaceholder', { defaultValue: 'Minimum 8 characters' })}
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
              title={t('auth.resetPassword')}
              onPress={handleResetPassword}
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
    marginTop: Theme.spacing.sm,
  },
  strengthContainer: {
    marginBottom: Theme.spacing.sm,
    paddingHorizontal: 4,
  },
  strengthLabel: {
    fontSize: 12,
    color: Colors.text.secondary,
  },
});

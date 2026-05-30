import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  KeyboardAvoidingView, 
  Platform,
  Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { Colors, Theme } from '../../constants/theme';
import { OTPInput } from '../../components/OTPInput';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import { useTranslation } from 'react-i18next';

export const OTPScreen = ({ route, navigation }: any) => {
  const { phone, role } = route.params;
  const { login } = useAuth();
  const { t } = useTranslation();
  const [otp, setOtp] = useState('');
  const [timer, setTimer] = useState(30);
  const [loading, setLoading] = useState(false);
  const [canResend, setCanResend] = useState(false);

  useEffect(() => {
    let interval: any;
    if (timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    } else {
      setCanResend(true);
    }
    return () => clearInterval(interval);
  }, [timer]);

  const handleVerify = async () => {
    if (otp.length !== 6) return;
    setLoading(true);
    try {
      const response = await api.verifyOtp(phone, otp);
      if (response.success && response.token) {
        // useAuth.login will set token and trigger App.tsx navigation logic
        await login(role.toLowerCase() as 'farmer' | 'buyer', response.token);
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!canResend) return;
    setCanResend(false);
    setTimer(30);
    try {
      await api.sendOtp(phone);
    } catch (error) {
      console.error(error);
    }
  };

  const maskedPhone = `+91 ${phone.slice(0, 2)}XXXXXX${phone.slice(-2)}`;

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <View style={styles.container}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.canGoBack() ? navigation.goBack() : navigation.navigate('RoleSelection')}
          >
            <ArrowLeft color={Colors.text.primary} size={24} />
          </TouchableOpacity>

          <View style={styles.content}>
            <Text style={styles.title}>{t('auth.enterOtp')}</Text>
            <Text style={styles.subtext}>
              {t('auth.sentTo')} <Text style={styles.phoneText}>{maskedPhone}</Text>
            </Text>

            <OTPInput onOTPChange={setOtp} />

            <TouchableOpacity
              style={[
                styles.button,
                loading || otp.length !== 6 ? styles.disabledButton : null
              ]}
              onPress={handleVerify}
              disabled={loading || otp.length !== 6}
            >
              <Text style={styles.buttonText}>
                {loading ? t('auth.verifying') : t('auth.verifyOtp')}
              </Text>
            </TouchableOpacity>

            <View style={styles.resendContainer}>
              <Text style={styles.resendText}>{t('auth.didntReceive')}</Text>
              <TouchableOpacity onPress={handleResend} disabled={!canResend}>
                <Text style={[
                  styles.resendLink,
                  !canResend && styles.disabledResend
                ]}>
                  {canResend ? t('auth.resendOtp') : `${t('auth.resendIn')} ${timer}s`}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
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
    flex: 1,
    padding: Theme.spacing.xl,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.card,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
    marginBottom: Theme.spacing.xl,
  },
  content: {
    flex: 1,
    marginTop: Theme.spacing.lg,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.text.primary,
    marginBottom: Theme.spacing.sm,
  },
  subtext: {
    fontSize: 16,
    color: Colors.text.secondary,
    lineHeight: 24,
  },
  phoneText: {
    color: Colors.primary,
    fontWeight: '700',
  },
  button: {
    backgroundColor: Colors.primary,
    height: 56,
    borderRadius: Theme.borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Theme.spacing.xl,
    elevation: 4,
  },
  disabledButton: {
    backgroundColor: Colors.border,
    elevation: 0,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  resendContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: Theme.spacing.xl,
  },
  resendText: {
    color: Colors.text.secondary,
    fontSize: 15,
  },
  resendLink: {
    color: Colors.primary,
    fontWeight: '700',
    fontSize: 15,
  },
  disabledResend: {
    color: Colors.text.secondary,
    fontWeight: '500',
  },
});

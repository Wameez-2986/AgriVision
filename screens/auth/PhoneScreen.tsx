import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Image, 
  TextInput, 
  TouchableOpacity, 
  KeyboardAvoidingView, 
  Platform,
  ScrollView 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Theme } from '../../constants/theme';
import { api } from '../../services/api';
import { PrimaryButton } from '../../components/PrimaryButton';
import { useTranslation } from 'react-i18next';

export const PhoneScreen = ({ route, navigation }: any) => {
  const initialRole = route.params?.role || 'Farmer';
  const { t } = useTranslation();
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<'Farmer' | 'Buyer'>(initialRole);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (route.params?.role) {
      setRole(route.params.role);
    }
  }, [route.params?.role]);

  const handleSendOtp = async () => {
    if (phone.length !== 10) return;
    setLoading(true);
    try {
      await api.sendOtp(phone);
      navigation.navigate('OTP', { phone, role });
    } catch (error) {
      console.error(error);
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
        <ScrollView contentContainerStyle={styles.container}>
          <TouchableOpacity 
            onPress={() => navigation.navigate('RoleSelection')}
            style={styles.backLink}
          >
            <Text style={styles.backLinkText}>{t('auth.changeRole')}</Text>
          </TouchableOpacity>

          <View style={styles.header}>
            <View style={styles.logoContainer}>
              <Image 
                source={require('../../assets/logo.png')} 
                style={styles.logo}
                resizeMode="contain"
              />
            </View>
            <Text style={styles.appName}>KisanSeva</Text>
            <Text style={styles.subtext}>{t('auth.authenticatingAs')} <Text style={styles.roleHighlight}>{role}</Text></Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.label}>{t('auth.enterPhone')}</Text>
            <View style={styles.inputContainer}>
              <Text style={styles.prefix}>+91</Text>
              <TextInput
                style={styles.input}
                placeholder="00000 00000"
                keyboardType="number-pad"
                maxLength={10}
                value={phone}
                onChangeText={setPhone}
              />
            </View>

            <PrimaryButton 
              title={t('auth.sendOtp')}
              onPress={handleSendOtp}
              loading={loading}
              disabled={phone.length !== 10}
              style={styles.button}
            />

            <Text style={styles.termsText}>
              {t('auth.terms')}
            </Text>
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
    left: 20,
    zIndex: 10,
  },
  backLinkText: {
    color: Colors.primary,
    fontWeight: '700',
    fontSize: 14,
  },
  header: {
    alignItems: 'center',
    marginBottom: Theme.spacing.xl * 2,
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
  },
  roleHighlight: {
    color: Colors.primary,
    fontWeight: '700',
  },
  form: {
    width: '100%',
  },
  label: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text.primary,
    marginBottom: Theme.spacing.sm,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: Theme.borderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Theme.spacing.md,
    height: 56,
  },
  prefix: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text.secondary,
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 18,
    fontWeight: '500',
    color: Colors.text.primary,
  },
  button: {
    marginTop: Theme.spacing.xl,
  },
  termsText: {
    textAlign: 'center',
    color: Colors.text.secondary,
    fontSize: 12,
    marginTop: 20,
    lineHeight: 18,
  }
});

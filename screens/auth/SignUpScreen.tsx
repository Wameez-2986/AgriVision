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

export const SignUpScreen = ({ navigation }: any) => {
  const { t } = useTranslation();
  const { signUp, fetchStatus } = useSignUp();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSignUpSubmit = async () => {
    if (!signUp) return;
    if (!email || !password || !confirmPassword) {
      Alert.alert('Validation Error', 'Please fill in all fields.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Validation Error', 'Passwords do not match.');
      return;
    }
    if (password.length < 8) {
      Alert.alert('Validation Error', 'Password must be at least 8 characters long.');
      return;
    }

    setLoading(true);
    try {
      const { error } = await signUp.password({
        emailAddress: email,
        password,
      });

      if (error) {
        throw error;
      }

      await signUp.verifications.sendEmailCode();
    } catch (err: any) {
      console.error('Sign-Up Error:', err);
      let errMsg = 'Failed to sign up.';
      if (err.errors?.[0]?.message) {
        errMsg = err.errors[0].message;
      }
      Alert.alert('Registration Failed', errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    if (!signUp) return;
    if (!code) {
      Alert.alert('Validation Error', 'Please enter the verification code.');
      return;
    }

    setLoading(true);
    try {
      const { error } = await signUp.verifications.verifyEmailCode({
        code,
      });

      if (error) {
        throw error;
      }

      if (signUp.status === 'complete') {
        await signUp.finalize({
          navigate: ({ session }) => {
            // Success! The session is finalized, and AuthContext will synchronize with Supabase automatically.
          },
        });
      } else {
        console.error('Verification succeeded but sign up not complete:', signUp);
        Alert.alert('Registration Incomplete', 'Sign-up status is incomplete. Please contact support.');
      }
    } catch (err: any) {
      console.error('Verification Error:', err);
      let errMsg = 'Invalid verification code.';
      if (err.errors?.[0]?.message) {
        errMsg = err.errors[0].message;
      }
      Alert.alert('Verification Failed', errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (!signUp) return;
    setLoading(true);
    try {
      await signUp.verifications.sendEmailCode();
      Alert.alert('Code Sent', 'A new verification code has been sent to your email.');
    } catch (err: any) {
      console.error('Resend Code Error:', err);
      let errMsg = 'Failed to resend code.';
      if (err.errors?.[0]?.message) {
        errMsg = err.errors[0].message;
      }
      Alert.alert('Error', errMsg);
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
              <Text style={styles.title}>Verify Account</Text>
              <Text style={styles.subtext}>We sent a verification code to your email address: {email}</Text>
            </View>

            <View style={styles.form}>
              <Text style={styles.label}>Verification Code</Text>
              <View style={styles.codeFieldContainer}>
                <TextInput
                  style={styles.codeInput}
                  placeholder="Enter 6-digit code"
                  placeholderTextColor={Colors.text.secondary}
                  keyboardType="numeric"
                  maxLength={6}
                  value={code}
                  onChangeText={setCode}
                  editable={!loading && fetchStatus !== 'fetching'}
                />
              </View>

              <PrimaryButton 
                title="Verify Email"
                onPress={handleVerifyCode}
                loading={loading || fetchStatus === 'fetching'}
                style={styles.button}
              />

              <TouchableOpacity 
                style={styles.resendLink} 
                onPress={handleResendCode}
                disabled={loading || fetchStatus === 'fetching'}
              >
                <Text style={styles.resendLinkText}>Resend Code</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.startOverLink} 
                onPress={handleStartOver}
                disabled={loading || fetchStatus === 'fetching'}
              >
                <Text style={styles.startOverLinkText}>Cancel & Go Back</Text>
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
          >
            <Text style={styles.backLinkText}>Back to Sign In</Text>
          </TouchableOpacity>

          <View style={styles.header}>
            <View style={styles.logoContainer}>
              <Image 
                source={require('../../assets/logo.png')} 
                style={styles.logo}
                resizeMode="contain"
              />
            </View>
            <Text style={styles.appName}>Create Account</Text>
            <Text style={styles.subtext}>Join KisanSeva for direct market access</Text>
          </View>

          <View style={styles.form}>
            <InputField
              label="Email Address"
              placeholder="Enter your email"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
              editable={!loading}
            />

            <InputField
              label="Password"
              placeholder="Minimum 8 characters"
              secureTextEntry={true}
              autoCapitalize="none"
              value={password}
              onChangeText={setPassword}
              editable={!loading}
            />

            <InputField
              label="Confirm Password"
              placeholder="Retype your password"
              secureTextEntry={true}
              autoCapitalize="none"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              editable={!loading}
            />

            <PrimaryButton 
              title="Sign Up"
              onPress={handleSignUpSubmit}
              loading={loading}
              style={styles.button}
            />

            <View style={styles.registerContainer}>
              <Text style={styles.registerLabel}>Already have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Login')} disabled={loading}>
                <Text style={styles.registerLink}>Sign In</Text>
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
    marginLeft: 4,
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

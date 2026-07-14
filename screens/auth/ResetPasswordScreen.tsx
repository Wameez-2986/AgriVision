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

export const ResetPasswordScreen = ({ route, navigation }: any) => {
  const { email } = route.params || {};
  const { signIn } = useSignIn();

  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleResetPassword = async () => {
    if (!signIn) return;
    if (!code || !password || !confirmPassword) {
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
      const { error: verifyError } = await signIn.resetPasswordEmailCode.verifyCode({
        code,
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
        await signIn.finalize({
          navigate: ({ session }) => {
            // Success! The session is finalized, and AuthContext will synchronize automatically.
          },
        });
        Alert.alert(
          'Success', 
          'Your password has been reset successfully!',
          [{ text: 'OK' }]
        );
      } else {
        console.error('Password reset status incomplete:', signIn.status);
        Alert.alert('Reset Incomplete', 'Could not complete the password reset. Please try again.');
      }
    } catch (err: any) {
      console.error('Reset Password Error:', err);
      let errMsg = 'Failed to reset password. Please check the code and try again.';
      if (err.errors?.[0]?.message) {
        errMsg = err.errors[0].message;
      }
      Alert.alert('Reset Failed', errMsg);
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
          >
            <Text style={styles.backLinkText}>Cancel</Text>
          </TouchableOpacity>

          <View style={styles.header}>
            <Text style={styles.title}>New Password</Text>
            <Text style={styles.subtext}>Enter the code sent to {email || 'your email'} and choose your new password</Text>
          </View>

          <View style={styles.form}>
            <InputField
              label="Verification Code"
              placeholder="Enter 6-digit code"
              keyboardType="numeric"
              maxLength={6}
              value={code}
              onChangeText={setCode}
              editable={!loading}
            />

            <InputField
              label="New Password"
              placeholder="Minimum 8 characters"
              secureTextEntry={true}
              autoCapitalize="none"
              value={password}
              onChangeText={setPassword}
              editable={!loading}
            />

            <InputField
              label="Confirm New Password"
              placeholder="Retype new password"
              secureTextEntry={true}
              autoCapitalize="none"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              editable={!loading}
            />

            <PrimaryButton 
              title="Reset Password"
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
});

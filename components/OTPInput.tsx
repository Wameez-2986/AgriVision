import React, { useRef, useState } from 'react';
import { View, TextInput, StyleSheet, NativeSyntheticEvent, TextInputKeyPressEventData } from 'react-native';
import { Colors, Theme } from '../constants/theme';

interface OTPInputProps {
  length?: number;
  onOTPChange: (otp: string) => void;
}

export const OTPInput: React.FC<OTPInputProps> = ({ length = 6, onOTPChange }) => {
  const [otp, setOtp] = useState<string[]>(new Array(length).fill(''));
  const inputs = useRef<TextInput[]>([]);

  const handleChange = (text: string, index: number) => {
    const newOtp = [...otp];
    newOtp[index] = text.slice(-1);
    setOtp(newOtp);
    onOTPChange(newOtp.join(''));

    if (text && index < length - 1) {
      inputs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (e: NativeSyntheticEvent<TextInputKeyPressEventData>, index: number) => {
    if (e.nativeEvent.key === 'Backspace' && !otp[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  };

  return (
    <View style={styles.container}>
      {otp.map((digit, index) => (
        <TextInput
          key={index}
          style={[
            styles.input,
            { borderColor: digit ? Colors.primary : Colors.border }
          ]}
          keyboardType="number-pad"
          maxLength={1}
          value={digit}
          onChangeText={(text) => handleChange(text, index)}
          onKeyPress={(e) => handleKeyPress(e, index)}
          ref={(ref) => { if (ref) inputs.current[index] = ref; }}
          autoFocus={index === 0}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    marginVertical: Theme.spacing.lg,
  },
  input: {
    width: 45,
    height: 55,
    borderWidth: 2,
    borderRadius: Theme.borderRadius.md,
    textAlign: 'center',
    fontSize: 24,
    fontWeight: '700',
    color: Colors.text.primary,
    backgroundColor: Colors.card,
  },
});

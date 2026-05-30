import React from 'react';
import { TouchableOpacity, Text, StyleSheet, View } from 'react-native';
import { Check, Square } from 'lucide-react-native';
import { Colors, Theme } from '../constants/theme';

interface CheckboxItemProps {
  label: string;
  checked: boolean;
  onPress: () => void;
  error?: string;
}

export const CheckboxItem: React.FC<CheckboxItemProps> = ({ label, checked, onPress, error }) => {
  return (
    <View style={styles.wrapper}>
      <TouchableOpacity
        style={styles.container}
        onPress={onPress}
        activeOpacity={0.7}
      >
        <View style={[
          styles.checkbox,
          checked && styles.checkedBox,
          error ? styles.errorBox : null
        ]}>
          {checked ? (
            <Check size={16} color="#FFFFFF" strokeWidth={3} />
          ) : null}
        </View>
        <Text style={styles.label}>{label}</Text>
      </TouchableOpacity>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: Theme.spacing.md,
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.md,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.card,
  },
  checkedBox: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  errorBox: {
    borderColor: '#D32F2F',
  },
  label: {
    flex: 1,
    fontSize: 14,
    color: Colors.text.primary,
    lineHeight: 20,
  },
  errorText: {
    color: '#D32F2F',
    fontSize: 12,
    marginTop: 4,
    marginLeft: 36,
  },
});

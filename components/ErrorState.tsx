import React from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ViewStyle 
} from 'react-native';
import { AlertCircle } from 'lucide-react-native';
import { Colors, Theme } from '../constants/theme';
import { PrimaryButton } from './PrimaryButton';

import { useTranslation } from 'react-i18next';

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  style?: ViewStyle;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title,
  message,
  onRetry,
  style
}) => {
  const { t } = useTranslation();
  const finalTitle = title || t('common.error');

  return (
    <View style={[styles.container, style]}>
      <View style={styles.iconContainer}>
        <AlertCircle size={64} color="#E53935" />
      </View>
      <Text style={styles.title}>{finalTitle}</Text>
      <Text style={styles.message}>{message}</Text>
      {onRetry && (
        <PrimaryButton 
          title={t('common.retry')} 
          onPress={onRetry} 
          style={styles.retryBtn} 
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Theme.spacing.xl,
  },
  iconContainer: {
    marginBottom: Theme.spacing.lg,
    backgroundColor: '#FFEBEE',
    padding: 16,
    borderRadius: 50,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.text.primary,
    marginBottom: Theme.spacing.sm,
    textAlign: 'center',
  },
  message: {
    fontSize: 15,
    color: Colors.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: Theme.spacing.xl,
  },
  retryBtn: {
    width: 200,
    backgroundColor: Colors.text.primary,
  },
});

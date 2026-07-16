import React from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ViewStyle 
} from 'react-native';
import { SearchX } from 'lucide-react-native';
import { Colors, Theme } from '../constants/theme';
import { PrimaryButton } from './PrimaryButton';

import { useTranslation } from 'react-i18next';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  message: string;
  onRetry?: () => void;
  retryText?: string;
  style?: ViewStyle;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon = <SearchX size={64} color={Colors.text.secondary} />,
  title,
  message,
  onRetry,
  retryText,
  style
}) => {
  const { t } = useTranslation();
  const finalRetryText = retryText || t('common.retry');
  return (
    <View style={[styles.container, style]}>
      <View style={styles.iconContainer}>{icon}</View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {onRetry && (
        <PrimaryButton 
          title={finalRetryText} 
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
    marginTop: 40,
  },
  iconContainer: {
    marginBottom: Theme.spacing.lg,
    opacity: 0.5,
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
  },
});

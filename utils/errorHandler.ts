import { Alert } from 'react-native';
import i18n from '../i18n';

/**
 * Maps technical errors, exception objects, rate limits, and raw translation keys
 * into clean, user-friendly, localized messages.
 */
export function getUserFriendlyErrorMessage(error: any, defaultMessage?: string): string {
  if (!error) {
    return defaultMessage || i18n.t('errors.unknown', { defaultValue: 'Something went wrong. Please try again.' });
  }

  // Handle string errors
  let rawMessage = '';
  if (typeof error === 'string') {
    rawMessage = error;
  } else if (error.errors && Array.isArray(error.errors) && error.errors.length > 0) {
    // Handle Clerk API errors
    const clerkErr = error.errors[0];
    if (clerkErr?.code) {
      const translationKey = `auth.errors.${clerkErr.code}`;
      if (i18n.exists(translationKey)) {
        return i18n.t(translationKey);
      }
      return i18n.t('errors.auth', { defaultValue: 'Authentication failed. Please try again.' });
    }
    rawMessage = clerkErr.longMessage || clerkErr.message || '';
  } else if (error.message && typeof error.message === 'string') {
    rawMessage = error.message;
  } else if (error.error_description && typeof error.error_description === 'string') {
    rawMessage = error.error_description;
  } else if (error.details && typeof error.details === 'string') {
    rawMessage = error.details;
  }

  // Check if rawMessage is an existing i18n key (e.g. 'validation.product_added')
  if (rawMessage && i18n.exists(rawMessage)) {
    const translated = i18n.t(rawMessage);
    if (translated && translated !== rawMessage) {
      return translated;
    }
  }

  const lowerMsg = rawMessage.toLowerCase();

  // Network Errors
  if (
    lowerMsg.includes('network request failed') ||
    lowerMsg.includes('failed to fetch') ||
    lowerMsg.includes('econnrefused') ||
    lowerMsg.includes('timeout') ||
    lowerMsg.includes('offline') ||
    lowerMsg.includes('networkerror')
  ) {
    return i18n.t('errors.network', {
      defaultValue: 'Unable to connect. Please check your internet connection and try again.',
    });
  }

  // Authentication Errors
  if (
    lowerMsg.includes('401') ||
    lowerMsg.includes('unauthorized') ||
    lowerMsg.includes('jwt') ||
    lowerMsg.includes('session expired') ||
    lowerMsg.includes('auth') ||
    lowerMsg.includes('invalid credentials')
  ) {
    return i18n.t('errors.auth', {
      defaultValue: 'Authentication failed. Please try again.',
    });
  }

  // Database / Server / Internal API Errors
  if (
    lowerMsg.includes('500') ||
    lowerMsg.includes('internal server error') ||
    lowerMsg.includes('postgrest') ||
    lowerMsg.includes('database') ||
    lowerMsg.includes('relation') ||
    lowerMsg.includes('violates foreign key') ||
    lowerMsg.includes('pg::') ||
    lowerMsg.includes('supabase')
  ) {
    return i18n.t('errors.server', {
      defaultValue: 'Something went wrong on our side. Please try again later.',
    });
  }

  // Validation Errors
  if (lowerMsg.includes('validation error') || lowerMsg.includes('zod') || lowerMsg.includes('invalid input')) {
    return defaultMessage || i18n.t('errors.validation', {
      defaultValue: 'Please check the entered details and try again.',
    });
  }

  const isErrorObject = typeof error === 'object' && error !== null;

  // If rawMessage looks like a technical error code or key (e.g. error.something, validation.foo, ERR_BAD_REQUEST)
  if (/^[a-zA-Z0-9_\.\-]+$/.test(rawMessage) && (rawMessage.includes('.') || rawMessage.includes('_') || rawMessage.includes('ERR'))) {
    return defaultMessage || i18n.t('errors.unknown', { defaultValue: 'Something went wrong. Please try again.' });
  }

  // If rawMessage is human readable text from a direct string argument (not an Error object), return it if safe
  if (!isErrorObject && rawMessage && !rawMessage.includes('{') && !rawMessage.includes('Stack:') && !rawMessage.includes('at ')) {
    return rawMessage;
  }

  return defaultMessage || i18n.t('errors.unknown', { defaultValue: 'Something went wrong. Please try again.' });
}

/**
 * Standardized success alert trigger
 */
export function showSuccess(message: string, title?: string, onOk?: () => void) {
  const alertTitle = title || i18n.t('common.success', { defaultValue: 'Success' });
  Alert.alert(alertTitle, message, [
    {
      text: i18n.t('common.ok', { defaultValue: 'OK' }),
      onPress: onOk,
    },
  ]);
}

/**
 * Standardized error alert trigger
 */
export function showError(error: any, fallbackTitle?: string, fallbackMessage?: string, onOk?: () => void) {
  const alertTitle = fallbackTitle || i18n.t('common.error', { defaultValue: 'Error' });
  const userMessage = getUserFriendlyErrorMessage(error, fallbackMessage);
  Alert.alert(alertTitle, userMessage, [
    {
      text: i18n.t('common.ok', { defaultValue: 'OK' }),
      onPress: onOk,
    },
  ]);
}

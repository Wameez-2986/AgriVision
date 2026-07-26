/**
 * Security Configuration and Utilities
 * Ensures authentication secrets are protected and network calls enforce HTTPS.
 */

/**
 * Audit environment variables at startup to ensure service role keys or database master passwords
 * are never bundled into the client application.
 */
export const auditEnvironmentSecrets = (): { safe: boolean; warnings: string[] } => {
  const warnings: string[] = [];

  // Check if service role or admin keys are improperly exposed
  if (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.EXPO_PUBLIC_SUPABASE_SERVICE_ROLE_KEY) {
    warnings.push('CRITICAL: Supabase Service Role Key is exposed in environment variables! Remove immediately.');
  }

  if (process.env.DATABASE_URL || process.env.EXPO_PUBLIC_DATABASE_URL) {
    warnings.push('CRITICAL: Database connection string is exposed in environment variables!');
  }

  if (__DEV__ && warnings.length > 0) {
    warnings.forEach(w => console.error(`[SECRET_AUDIT_WARNING] ${w}`));
  }

  return {
    safe: warnings.length === 0,
    warnings,
  };
};

/**
 * Validates that an API URL uses HTTPS transport protocol.
 * Rejects plain HTTP connections to prevent MITM attacks.
 */
export const assertHttpsUrl = (url: string, serviceName: string = 'Service'): string => {
  if (!url) return url;
  
  if (url.startsWith('http://') && !url.includes('localhost') && !url.includes('127.0.0.1')) {
    const httpsUrl = url.replace('http://', 'https://');
    console.warn(`[HTTPS Guard] Upgrade unencrypted endpoint for ${serviceName}: ${url} -> ${httpsUrl}`);
    return httpsUrl;
  }
  return url;
};

export const sanitizeLog = (message: string, data?: any): void => {
  if (__DEV__) {
    // Mask sensitive fields if present in object
    if (data && typeof data === 'object') {
      const sanitized = { ...data };
      ['password', 'token', 'secret', 'code', 'apiKey', 'authorization', 'key'].forEach(key => {
        if (key in sanitized) {
          sanitized[key] = '***REDACTED***';
        }
      });
      console.log(`[SecurityLog] ${message}`, sanitized);
      return;
    }
    console.log(`[SecurityLog] ${message}`);
  }
};

export const maskEmail = (email: string): string => {
  if (!email || !email.includes('@')) return '***';
  const [name, domain] = email.split('@');
  if (name.length <= 2) {
    return `${name[0]}***@${domain}`;
  }
  return `${name.substring(0, 2)}***${name.substring(name.length - 1)}@${domain}`;
};

export const SECURITY_POLICIES = {
  MAX_LOGIN_ATTEMPTS: 5,
  LOGIN_LOCKOUT_MS: 15 * 60 * 1000, // 15 minutes
  OTP_EXPIRY_MS: 10 * 60 * 1000, // 10 minutes
  PASSWORD_MIN_LENGTH: 8,
  ENFORCE_HTTPS: true,
};

// Execute startup secret audit
auditEnvironmentSecrets();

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

  // Check if EXPO_PUBLIC_ client-bundle variables improperly expose secrets
  if (process.env.EXPO_PUBLIC_SUPABASE_SERVICE_ROLE_KEY) {
    warnings.push('CRITICAL: Supabase Service Role Key is exposed in client environment variables!');
  }

  if (process.env.EXPO_PUBLIC_DATABASE_URL) {
    warnings.push('CRITICAL: Database connection string is exposed in client environment variables!');
  }

  if (warnings.length > 0) {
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
  
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'http:' && parsed.hostname !== 'localhost' && parsed.hostname !== '127.0.0.1') {
      throw new Error(`[HTTPS Guard] Insecure plain HTTP connection rejected for ${serviceName}: ${url}`);
    }
  } catch (err: any) {
    if (err.message?.includes('[HTTPS Guard]')) {
      throw err;
    }
    // Fallback string matching if URL parsing fails
    if (url.startsWith('http://') && !url.startsWith('http://localhost') && !url.startsWith('http://127.0.0.1')) {
      throw new Error(`[HTTPS Guard] Insecure plain HTTP connection rejected for ${serviceName}: ${url}`);
    }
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

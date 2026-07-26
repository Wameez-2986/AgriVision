import { checkRateLimit, recordFailedAttempt, resetRateLimit } from './rateLimiter';
import { securityAuditLogger } from './securityAuditLogger';

export type AbuseBucket = 
  | 'AI_GENERATION' 
  | 'ACCOUNT_CREATION' 
  | 'PUBLIC_API_SCRAPE' 
  | 'LOGIN_ATTEMPT';

interface AbusePolicy {
  maxAttempts: number;
  windowMs: number;
  lockoutMs: number;
}

const BUCKET_POLICIES: Record<AbuseBucket, AbusePolicy> = {
  AI_GENERATION: {
    maxAttempts: 5,
    windowMs: 10 * 60 * 1000, // 10 minutes
    lockoutMs: 10 * 60 * 1000,
  },
  ACCOUNT_CREATION: {
    maxAttempts: 3,
    windowMs: 30 * 60 * 1000, // 30 minutes
    lockoutMs: 30 * 60 * 1000,
  },
  PUBLIC_API_SCRAPE: {
    maxAttempts: 30,
    windowMs: 60 * 1000, // 1 minute
    lockoutMs: 5 * 60 * 1000, // 5 minutes
  },
  LOGIN_ATTEMPT: {
    maxAttempts: 5,
    windowMs: 15 * 60 * 1000, // 15 minutes
    lockoutMs: 15 * 60 * 1000,
  },
};

export const abuseProtection = {
  /**
   * Check whether an action exceeds abuse prevention threshold.
   */
  async checkRateLimit(
    bucket: AbuseBucket,
    identifier: string = 'global'
  ): Promise<{ allowed: boolean; remainingAttempts: number; retryAfterSeconds: number }> {
    const policy = BUCKET_POLICIES[bucket];
    const actionKey = `abuse_${bucket.toLowerCase()}_${identifier.toLowerCase().trim()}`;

    const result = await checkRateLimit(
      actionKey,
      policy.maxAttempts,
      policy.windowMs,
      policy.lockoutMs
    );

    if (!result.allowed) {
      securityAuditLogger.logEvent(
        'TRAFFIC_ANOMALY',
        'WARN',
        `Rate limit exceeded for bucket ${bucket}`,
        { identifier, retryAfterSeconds: result.retryAfterSeconds }
      );
    }

    return result;
  },

  /**
   * Record a rate-limited or monitored attempt.
   */
  async recordAttempt(bucket: AbuseBucket, identifier: string = 'global'): Promise<void> {
    const policy = BUCKET_POLICIES[bucket];
    const actionKey = `abuse_${bucket.toLowerCase()}_${identifier.toLowerCase().trim()}`;
    await recordFailedAttempt(
      actionKey,
      policy.maxAttempts,
      policy.windowMs,
      policy.lockoutMs
    );
  },

  /**
   * Reset rate limit counter on success (where applicable).
   */
  async resetLimit(bucket: AbuseBucket, identifier: string = 'global'): Promise<void> {
    const actionKey = `abuse_${bucket.toLowerCase()}_${identifier.toLowerCase().trim()}`;
    await resetRateLimit(actionKey);
  },

  /**
   * Validate honeypot form field. Returns true if automated bot activity is detected.
   */
  isBotHoneypotTriggered(honeypotValue?: string, formName: string = 'Form'): boolean {
    if (honeypotValue && honeypotValue.trim().length > 0) {
      securityAuditLogger.logEvent(
        'SECURITY_VIOLATION',
        'CRITICAL',
        `Automated bot activity detected via honeypot trap in ${formName}`,
        { honeypotLength: honeypotValue.trim().length }
      );
      return true;
    }
    return false;
  },
};

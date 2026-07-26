import { sanitizeLog, maskEmail } from './securityConfig';

export type SecurityEventCategory = 
  | 'AUTH_EVENT' 
  | 'API_ERROR' 
  | 'TRAFFIC_ANOMALY' 
  | 'IDOR_ATTEMPT' 
  | 'SECURITY_VIOLATION';

export type SecurityEventSeverity = 'INFO' | 'WARN' | 'ERROR' | 'CRITICAL';

export interface SecurityAuditEvent {
  id: string;
  timestamp: string;
  category: SecurityEventCategory;
  severity: SecurityEventSeverity;
  action: string;
  userId?: string;
  details?: Record<string, any>;
  ipOrDevice?: string;
}

// In-memory traffic anomaly monitor (tracks request timestamps per endpoint/action)
const requestTracker: Record<string, number[]> = {};

class SecurityAuditLogger {
  private logBuffer: SecurityAuditEvent[] = [];
  private maxBufferSize = 50;

  /**
   * Log a security event.
   */
  logEvent(
    category: SecurityEventCategory,
    severity: SecurityEventSeverity,
    action: string,
    details?: Record<string, any>,
    userId?: string
  ): void {
    const event: SecurityAuditEvent = {
      id: Math.random().toString(36).substring(2, 11),
      timestamp: new Date().toISOString(),
      category,
      severity,
      action,
      userId,
      details: details ? this.sanitizeDetails(details) : undefined,
    };

    this.logBuffer.push(event);
    if (this.logBuffer.length > this.maxBufferSize) {
      this.logBuffer.shift(); // Keep buffer bounded
    }

    // Console output in dev/production with appropriate log level
    const prefix = `[SECURITY_AUDIT][${severity}][${category}] ${action}`;
    if (severity === 'CRITICAL' || severity === 'ERROR') {
      console.error(prefix, event.details || '');
    } else if (severity === 'WARN') {
      console.warn(prefix, event.details || '');
    } else {
      sanitizeLog(prefix, event.details);
    }
  }

  /**
   * Monitor for unusual traffic patterns or rapid burst requests.
   * @returns true if an anomaly (burst request pattern) is detected.
   */
  detectTrafficAnomaly(
    endpointOrAction: string,
    thresholdCount: number = 10,
    windowMs: number = 5000
  ): boolean {
    const now = Date.now();
    if (!requestTracker[endpointOrAction]) {
      requestTracker[endpointOrAction] = [];
    }

    // Filter requests within window
    const recentRequests = requestTracker[endpointOrAction].filter(ts => now - ts < windowMs);
    recentRequests.push(now);
    requestTracker[endpointOrAction] = recentRequests;

    if (recentRequests.length >= thresholdCount) {
      this.logEvent(
        'TRAFFIC_ANOMALY',
        'WARN',
        `Unusual burst traffic detected on ${endpointOrAction}`,
        { requestCount: recentRequests.length, windowMs }
      );
      return true;
    }

    return false;
  }

  /**
   * Log authentication attempts (login, logout, signup, password reset).
   */
  logAuthAttempt(
    action: 'LOGIN_SUCCESS' | 'LOGIN_FAILURE' | 'LOCKOUT' | 'SIGNUP' | 'RESET_PASSWORD' | 'LOGOUT',
    email?: string,
    userId?: string,
    errorDetails?: any
  ): void {
    const severity: SecurityEventSeverity = 
      action === 'LOGIN_FAILURE' || action === 'LOCKOUT' ? 'WARN' : 'INFO';

    this.logEvent(
      'AUTH_EVENT',
      severity,
      `AUTH_${action}`,
      {
        email: email ? maskEmail(email) : undefined,
        error: errorDetails?.message || errorDetails,
      },
      userId
    );
  }

  /**
   * Log API failures and HTTP errors.
   */
  logApiError(
    endpoint: string,
    error: any,
    statusCode?: number,
    userId?: string
  ): void {
    const severity: SecurityEventSeverity = statusCode && statusCode >= 500 ? 'ERROR' : 'WARN';
    this.logEvent(
      'API_ERROR',
      severity,
      `API_FAILURE: ${endpoint}`,
      {
        statusCode,
        errorMessage: error?.message || String(error),
      },
      userId
    );
  }

  /**
   * Sanitize objects to ensure sensitive tokens, passwords, and secrets are never logged.
   */
  private sanitizeDetails(details: Record<string, any>): Record<string, any> {
    try {
      const sanitized = { ...details };
      const sensitiveKeys = ['password', 'token', 'secret', 'apiKey', 'code', 'authorization', 'cookie'];
      
      for (const key of Object.keys(sanitized)) {
        const lowerKey = key.toLowerCase();
        if (sensitiveKeys.some(sk => lowerKey === sk.toLowerCase() || lowerKey.endsWith(`_${sk.toLowerCase()}`) || lowerKey.endsWith(`-${sk.toLowerCase()}`))) {
          sanitized[key] = '***REDACTED***';
        }
      }
      return sanitized;
    } catch (e) {
      return { redacted: true };
    }
  }

  /**
   * Retrieve buffered security audit events.
   */
  getRecentAuditLogs(): SecurityAuditEvent[] {
    return [...this.logBuffer];
  }
}

export const securityAuditLogger = new SecurityAuditLogger();

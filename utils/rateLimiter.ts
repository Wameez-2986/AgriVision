import * as SecureStore from 'expo-secure-store';

interface AttemptRecord {
  timestamps: number[];
  lockedUntil?: number;
}

const memoryStore: Record<string, AttemptRecord> = {};

const getRecord = async (key: string): Promise<AttemptRecord> => {
  try {
    const data = await SecureStore.getItemAsync(`rate_limit_${key}`);
    if (data) {
      return JSON.parse(data);
    }
  } catch (err) {
    // Fallback to memory store if SecureStore fails
  }
  return memoryStore[key] || { timestamps: [] };
};

const saveRecord = async (key: string, record: AttemptRecord): Promise<void> => {
  memoryStore[key] = record;
  try {
    await SecureStore.setItemAsync(`rate_limit_${key}`, JSON.stringify(record));
  } catch (err) {
    // Ignore secure store write failure
  }
};

/**
 * Check if an action is allowed based on rate limiting rules.
 * @param actionKey Identifier for the rate limit target (e.g. `login_user@example.com`)
 * @param maxAttempts Maximum allowed failed attempts within the window
 * @param windowMs Window duration in milliseconds (e.g. 15 minutes = 900,000 ms)
 * @param lockoutMs Lockout period in milliseconds if max attempts are exceeded (e.g. 15 minutes)
 */
export const checkRateLimit = async (
  actionKey: string,
  maxAttempts: number = 5,
  windowMs: number = 15 * 60 * 1000,
  lockoutMs: number = 15 * 60 * 1000
): Promise<{ allowed: boolean; remainingAttempts: number; retryAfterSeconds: number }> => {
  const now = Date.now();
  const record = await getRecord(actionKey);

  // Check lockout
  if (record.lockedUntil && now < record.lockedUntil) {
    const retryAfterSeconds = Math.ceil((record.lockedUntil - now) / 1000);
    return {
      allowed: false,
      remainingAttempts: 0,
      retryAfterSeconds,
    };
  }

  // Filter timestamps within current window
  const validTimestamps = record.timestamps.filter(ts => now - ts < windowMs);

  if (validTimestamps.length >= maxAttempts) {
    record.lockedUntil = now + lockoutMs;
    record.timestamps = validTimestamps;
    await saveRecord(actionKey, record);
    const retryAfterSeconds = Math.ceil(lockoutMs / 1000);
    return {
      allowed: false,
      remainingAttempts: 0,
      retryAfterSeconds,
    };
  }

  return {
    allowed: true,
    remainingAttempts: maxAttempts - validTimestamps.length,
    retryAfterSeconds: 0,
  };
};

/**
 * Record a failed attempt for rate limiting.
 */
export const recordFailedAttempt = async (
  actionKey: string,
  maxAttempts: number = 5,
  windowMs: number = 15 * 60 * 1000,
  lockoutMs: number = 15 * 60 * 1000
): Promise<void> => {
  const now = Date.now();
  const record = await getRecord(actionKey);

  // Clean old timestamps
  const validTimestamps = record.timestamps.filter(ts => now - ts < windowMs);
  validTimestamps.push(now);

  if (validTimestamps.length >= maxAttempts) {
    record.lockedUntil = now + lockoutMs;
  }

  record.timestamps = validTimestamps;
  await saveRecord(actionKey, record);
};

/**
 * Reset rate limit counter upon successful action (e.g., successful login).
 */
export const resetRateLimit = async (actionKey: string): Promise<void> => {
  delete memoryStore[actionKey];
  try {
    await SecureStore.deleteItemAsync(`rate_limit_${actionKey}`);
  } catch (err) {
    // Ignore error
  }
};

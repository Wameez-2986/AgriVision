export interface PasswordValidationResult {
  isValid: boolean;
  errors: string[];
  score: number; // 0 to 4
  strengthLabel: 'Weak' | 'Medium' | 'Strong' | 'Very Strong';
}

export const validatePassword = (password: string): PasswordValidationResult => {
  const errors: string[] = [];
  let score = 0;

  if (!password) {
    return {
      isValid: false,
      errors: ['Password cannot be empty.'],
      score: 0,
      strengthLabel: 'Weak',
    };
  }

  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long.');
  } else {
    score += 1;
  }

  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter.');
  } else {
    score += 1;
  }

  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter.');
  }

  if (!/[0-9]/.test(password)) {
    errors.push('Password must contain at least one number.');
  } else {
    score += 1;
  }

  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    errors.push('Password must contain at least one special character (!@#$%^&*...).');
  } else {
    score += 1;
  }

  let strengthLabel: 'Weak' | 'Medium' | 'Strong' | 'Very Strong' = 'Weak';
  if (score === 2) strengthLabel = 'Medium';
  if (score === 3) strengthLabel = 'Strong';
  if (score === 4) strengthLabel = 'Very Strong';

  return {
    isValid: errors.length === 0,
    errors,
    score,
    strengthLabel,
  };
};

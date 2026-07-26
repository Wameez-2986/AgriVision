export interface PasswordValidationResult {
  isValid: boolean;
  errors: string[];
  score: number; // 0 to 5
  strengthLabel: 'Weak' | 'Medium' | 'Strong' | 'Very Strong';
}

export const validatePassword = (password: string): PasswordValidationResult => {
  const errors: string[] = [];
  let score = 0;

  if (!password) {
    return {
      isValid: false,
      errors: ['validation.password_empty'],
      score: 0,
      strengthLabel: 'Weak',
    };
  }

  if (password.length < 8) {
    errors.push('validation.password_length');
  } else {
    score += 1;
  }

  if (!/[A-Z]/.test(password)) {
    errors.push('validation.password_uppercase');
  } else {
    score += 1;
  }

  if (!/[a-z]/.test(password)) {
    errors.push('validation.password_lowercase');
  } else {
    score += 1;
  }

  if (!/[0-9]/.test(password)) {
    errors.push('validation.password_number');
  } else {
    score += 1;
  }

  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    errors.push('validation.password_special');
  } else {
    score += 1;
  }

  let strengthLabel: 'Weak' | 'Medium' | 'Strong' | 'Very Strong' = 'Weak';
  if (score === 3) strengthLabel = 'Medium';
  if (score === 4) strengthLabel = 'Strong';
  if (score === 5) strengthLabel = 'Very Strong';

  return {
    isValid: errors.length === 0,
    errors,
    score,
    strengthLabel,
  };
};

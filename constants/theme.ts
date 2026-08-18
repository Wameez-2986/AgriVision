export const Colors = {
  primary: '#2E7D32', // Deep green
  primaryLight: '#E8F5E9',
  primaryDark: '#1B5E20',
  secondary: '#81C784', // Soft leaf green
  accent: '#FF8F00', // Amber action accent
  accentLight: '#FFF8E1',
  background: '#F8F9FA',
  surface: '#FFFFFF',
  card: '#FFFFFF',
  text: {
    primary: '#1A1A1A',
    secondary: '#5F6368',
    muted: '#70757A',
    white: '#FFFFFF',
  },
  border: '#E0E0E0',
  borderLight: '#F1F3F4',
  error: '#D32F2F',
  errorLight: '#FFEBEE',
  success: '#388E3C',
  successLight: '#E8F5E9',
  info: '#1976D2',
  infoLight: '#E3F2FD',
};

export const Theme = {
  colors: Colors,
  spacing: {
    xxs: 2,
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    xxl: 40,
  },
  borderRadius: {
    xs: 4,
    sm: 6,
    md: 10,
    lg: 14,
    xl: 20,
    full: 9999,
  },
  typography: {
    fontSize: {
      xs: 12,
      sm: 14,
      md: 16,
      lg: 18,
      xl: 22,
      xxl: 28,
    },
    fontWeight: {
      regular: '400' as const,
      medium: '500' as const,
      semibold: '600' as const,
      bold: '700' as const,
    },
  },
  shadows: {
    sm: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 2,
      elevation: 1,
    },
    md: {
      shadowColor: '#2E7D32',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 8,
      elevation: 3,
    },
    lg: {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.12,
      shadowRadius: 16,
      elevation: 6,
    },
  },
};


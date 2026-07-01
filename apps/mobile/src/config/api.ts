const getLocalIp = () => {
  if (__DEV__) {
    console.log({ backend_url: process.env.EXPO_PUBLIC_API_URL });
    return process.env.EXPO_PUBLIC_API_URL || 'http://192.168.1.143:5000';
  }
  return 'http://localhost:5000';
};

export const API_BASE_URL = `${getLocalIp()}/api/v1`;

export const SOCKET_URL = getLocalIp();

export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    ME: '/auth/me',
  },
  USERS: '/users',
  ALERTS: '/alerts',
  VERIFY: '/verify',
  LOCATION: '/location/update',
} as const;

export const APP_CONFIG = {
  name: 'Tourist Safety Application',
  version: '2.0.0',
  qrExpirationHours: 24,
};

export const COLORS = {
  primary: '#10B981',
  secondary: '#0F172A',
  danger: '#EF4444',
  warning: '#F59E0B',
  success: '#10B981',
  info: '#06B6D4',
  light: '#F8FAFC',
  dark: '#020617',
  white: '#ffffff',
  gray: '#64748B',
  lightGray: '#E2E8F0',
};

import axios, { AxiosError } from 'axios';
import { router } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import { API_BASE_URL, API_ENDPOINTS } from '../config/api';
import { AuthResponse, LoginFormData, RegisterFormData, User } from '../types';

const TOKEN_KEY = 'auth_token';
const USER_KEY = 'user_data';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    if (error.response?.status === 401) {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
      await SecureStore.deleteItemAsync(USER_KEY);
      router.replace('/auth/login');
    }
    return Promise.reject(error);
  },
);

export const tokenManager = {
  setToken: async (token: string) => SecureStore.setItemAsync(TOKEN_KEY, token),
  getToken: async () => SecureStore.getItemAsync(TOKEN_KEY),
  removeToken: async () => SecureStore.deleteItemAsync(TOKEN_KEY),
  setUser: async (user: User) => SecureStore.setItemAsync(USER_KEY, JSON.stringify(user)),
  getUser: async (): Promise<User | null> => {
    const data = await SecureStore.getItemAsync(USER_KEY);
    return data ? JSON.parse(data) : null;
  },
  removeUser: async () => SecureStore.deleteItemAsync(USER_KEY),
  clear: async () => {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    await SecureStore.deleteItemAsync(USER_KEY);
  },
};

export const authApi = {
  login: async (data: LoginFormData): Promise<AuthResponse> => {
    const response = await api.post(API_ENDPOINTS.AUTH.LOGIN, data);
    return response.data;
  },
  register: async (data: RegisterFormData): Promise<AuthResponse> => {
    const payload: Record<string, string> = {
      name: data.name,
      email: data.email,
      password: data.password,
      phone: data.phone,
    };
    if (data.emergencyContact) {
      payload.emergencyContact = data.emergencyContact;
    }
    const response = await api.post(API_ENDPOINTS.AUTH.REGISTER, payload);
    return response.data;
  },
  getProfile: async (): Promise<User> => {
    const response = await api.get(API_ENDPOINTS.AUTH.ME);
    return response.data.user;
  },
};

export const alertApi = {
  create: async (data: { type: string; latitude: number; longitude: number; message?: string }) => {
    const response = await api.post(API_ENDPOINTS.ALERTS, data);
    return response.data;
  },
  getMyAlerts: async () => {
    const response = await api.get(`${API_ENDPOINTS.ALERTS}/my`);
    return response.data;
  },
};

export const locationApi = {
  update: async (latitude: number, longitude: number) => {
    const response = await api.post(API_ENDPOINTS.LOCATION, { latitude, longitude });
    return response.data;
  },
};

export const verificationApi = {
  generateQR: async (digitalId: string) => {
    const response = await api.get(`/verify/qr-public/${digitalId}`);
    return response.data;
  },
  verifyDigitalId: async (digitalId: string) => {
    const response = await api.get(`/verify/${digitalId}`);
    return response.data;
  },
  verifyQR: async (qrData: string) => {
    const response = await api.post('/verify/qr', { qrData });
    return response.data;
  },
};

export default api;

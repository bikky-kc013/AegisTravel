export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  emergencyContact: string;
  role: string;
  digitalId: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface LoginFormData {
  email: string;
  password: string;
}

export interface RegisterFormData {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  phone: string;
  emergencyContact: string;
}

export interface LocationData {
  latitude: number;
  longitude: number;
  accuracy?: number;
  altitude?: number;
  speed?: number;
  timestamp: Date;
}

export interface EmergencyAlert {
  id?: string;
  type: AlertType;
  message?: string;
  location: LocationData;
  timestamp?: Date;
  status?: AlertStatusType;
  priority?: AlertPriorityType;
}

export type AlertType =
  | 'panic'
  | 'medical'
  | 'accident'
  | 'theft'
  | 'harassment'
  | 'lost'
  | 'natural_disaster'
  | 'fire'
  | 'violence'
  | 'suspicious_activity'
  | 'transport'
  | 'other';

export type AlertStatusType = 'sent' | 'received' | 'resolved';
export type AlertPriorityType = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  token?: string;
  user?: User;
  users?: User[];
  alerts?: EmergencyAlert[];
}

export interface EmergencyTypeInfo {
  type: AlertType;
  label: string;
  icon: string;
  color: string;
  priority: AlertPriorityType;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export interface WeatherData {
  temperature: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  windDirection: number;
  weatherCode: number;
  weatherDescription: string;
  weatherIcon: string;
  isDay: boolean;
}

export interface DailyForecast {
  date: string;
  tempMax: number;
  tempMin: number;
  weatherCode: number;
  weatherDescription: string;
  weatherIcon: string;
  precipitation: number;
}

export interface NepalLocation {
  name: string;
  latitude: number;
  longitude: number;
  altitude: number;
  region: string;
}

export interface WeatherResponse {
  current: WeatherData;
  daily: DailyForecast[];
  location: NepalLocation;
}

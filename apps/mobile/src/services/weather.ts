import type { NepalLocation, WeatherData, DailyForecast, WeatherResponse } from '../types';

const API_BASE = 'https://api.open-meteo.com/v1/forecast';

const WMO_CODES: Record<number, { description: string; icon: string }> = {
  0: { description: 'Clear sky', icon: 'sunny' },
  1: { description: 'Mainly clear', icon: 'mostly-sunny' },
  2: { description: 'Partly cloudy', icon: 'partly-cloudy' },
  3: { description: 'Overcast', icon: 'cloudy' },
  45: { description: 'Foggy', icon: 'foggy' },
  48: { description: 'Depositing rime fog', icon: 'foggy' },
  51: { description: 'Light drizzle', icon: 'drizzle' },
  53: { description: 'Moderate drizzle', icon: 'drizzle' },
  55: { description: 'Dense drizzle', icon: 'drizzle' },
  56: { description: 'Light freezing drizzle', icon: 'drizzle' },
  57: { description: 'Dense freezing drizzle', icon: 'drizzle' },
  61: { description: 'Slight rain', icon: 'rain' },
  63: { description: 'Moderate rain', icon: 'rain' },
  65: { description: 'Heavy rain', icon: 'heavy-rain' },
  66: { description: 'Light freezing rain', icon: 'rain' },
  67: { description: 'Heavy freezing rain', icon: 'heavy-rain' },
  71: { description: 'Slight snow', icon: 'snow' },
  73: { description: 'Moderate snow', icon: 'snow' },
  75: { description: 'Heavy snow', icon: 'heavy-snow' },
  77: { description: 'Snow grains', icon: 'snow' },
  80: { description: 'Slight rain showers', icon: 'rain' },
  81: { description: 'Moderate rain showers', icon: 'rain' },
  82: { description: 'Violent rain showers', icon: 'heavy-rain' },
  85: { description: 'Slight snow showers', icon: 'snow' },
  86: { description: 'Heavy snow showers', icon: 'heavy-snow' },
  95: { description: 'Thunderstorm', icon: 'thunderstorm' },
  96: { description: 'Thunderstorm with slight hail', icon: 'thunderstorm' },
  99: { description: 'Thunderstorm with heavy hail', icon: 'thunderstorm' },
};

export const NEPAL_LOCATIONS: NepalLocation[] = [
  { name: 'Kathmandu', latitude: 27.7172, longitude: 85.324, altitude: 1400, region: 'Central' },
  { name: 'Pokhara', latitude: 28.2096, longitude: 83.9856, altitude: 822, region: 'Western' },
  {
    name: 'Everest Base Camp',
    latitude: 27.9881,
    longitude: 86.925,
    altitude: 5364,
    region: 'Eastern',
  },
  {
    name: 'Annapurna Base Camp',
    latitude: 28.5317,
    longitude: 83.8775,
    altitude: 4130,
    region: 'Western',
  },
  { name: 'Chitwan', latitude: 27.6078, longitude: 84.1967, altitude: 415, region: 'Central' },
  { name: 'Lumbini', latitude: 27.4808, longitude: 83.275, altitude: 150, region: 'Western' },
  { name: 'Nagarkot', latitude: 27.7153, longitude: 85.5192, altitude: 2195, region: 'Central' },
  { name: 'Jomsom', latitude: 28.7844, longitude: 83.735, altitude: 2743, region: 'Western' },
  { name: 'Lukla', latitude: 27.6873, longitude: 86.7314, altitude: 2840, region: 'Eastern' },
  { name: 'Biratnagar', latitude: 26.4525, longitude: 87.2718, altitude: 72, region: 'Eastern' },
  { name: 'Bandipur', latitude: 27.9333, longitude: 84.4167, altitude: 1030, region: 'Western' },
  { name: 'Janakpur', latitude: 26.7288, longitude: 85.9282, altitude: 74, region: 'Central' },
  { name: 'Patan', latitude: 27.6725, longitude: 85.3269, altitude: 1350, region: 'Central' },
  { name: 'Bhaktaapur', latitude: 27.672, longitude: 85.4299, altitude: 1401, region: 'Central' },
  { name: 'Manang', latitude: 28.6667, longitude: 84.0167, altitude: 3519, region: 'Western' },
];

function getWeatherInfo(code: number): { description: string; icon: string } {
  return WMO_CODES[code] || { description: 'Unknown', icon: 'cloudy' };
}

function iconToEmoji(icon: string): string {
  const map: Record<string, string> = {
    sunny: '☀️',
    'mostly-sunny': '🌤️',
    'partly-cloudy': '⛅',
    cloudy: '☁️',
    foggy: '🌫️',
    drizzle: '🌦️',
    rain: '🌧️',
    'heavy-rain': '🌧️',
    snow: '❄️',
    'heavy-snow': '❄️',
    thunderstorm: '⛈️',
  };
  return map[icon] || '🌤️';
}

function getWindDirection(degrees: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(degrees / 45) % 8];
}

export async function fetchWeather(location: NepalLocation): Promise<WeatherResponse> {
  const url =
    `${API_BASE}?latitude=${location.latitude}&longitude=${location.longitude}` +
    `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,wind_direction_10m,is_day` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum` +
    `&timezone=auto`;

  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch weather');
  const data = await res.json();

  const current = data.current;
  const daily = data.daily;

  const weatherCode = current.weather_code;
  const info = getWeatherInfo(weatherCode);

  const currentWeather: WeatherData = {
    temperature: Math.round(current.temperature_2m),
    feelsLike: Math.round(current.apparent_temperature),
    humidity: current.relative_humidity_2m,
    windSpeed: Math.round(current.wind_speed_10m),
    windDirection: current.wind_direction_10m,
    weatherCode,
    weatherDescription: info.description,
    weatherIcon: iconToEmoji(weatherCode),
    isDay: current.is_day === 1,
  };

  const forecasts: DailyForecast[] = daily.time.map((date: string, i: number) => {
    const code = daily.weather_code[i];
    const dInfo = getWeatherInfo(code);
    return {
      date,
      tempMax: Math.round(daily.temperature_2m_max[i]),
      tempMin: Math.round(daily.temperature_2m_min[i]),
      weatherCode: code,
      weatherDescription: dInfo.description,
      weatherIcon: iconToEmoji(code),
      precipitation: daily.precipitation_sum[i] || 0,
    };
  });

  return { current: currentWeather, daily: forecasts, location };
}

export async function fetchWeatherByCoords(lat: number, lng: number): Promise<WeatherResponse> {
  const fallback: NepalLocation = {
    name: 'Current Location',
    latitude: lat,
    longitude: lng,
    altitude: 0,
    region: '',
  };
  return fetchWeather(fallback);
}

import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fetchWeather, NEPAL_LOCATIONS } from '../../services/weather';
import type { WeatherResponse, NepalLocation } from '../../types';

const SCREEN_WIDTH = Dimensions.get('window').width;
const ACCENT = '#0EA5E9';
const CARD_BG = '#FFFFFF';

function getWindArrow(deg: number) {
  const dirs = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
  return dirs[Math.round(deg / 45) % 8];
}

function getWindLabel(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(deg / 45) % 8];
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr + 'T12:00:00');
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const today = new Date();
  if (d.toDateString() === today.toDateString()) return 'Today';
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  if (d.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
  return days[d.getDay()];
}

export default function WeatherScreen() {
  const insets = useSafeAreaInsets();
  const [weather, setWeather] = useState<WeatherResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<NepalLocation>(NEPAL_LOCATIONS[0]);
  const [showLocations, setShowLocations] = useState(false);

  const loadWeather = useCallback(async (loc: NepalLocation) => {
    try {
      const data = await fetchWeather(loc);
      setWeather(data);
    } catch {
      setWeather(null);
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    loadWeather(selectedLocation).finally(() => setLoading(false));
  }, [selectedLocation]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadWeather(selectedLocation);
    setRefreshing(false);
  }, [selectedLocation, loadWeather]);

  const selectLocation = (loc: NepalLocation) => {
    setSelectedLocation(loc);
    setShowLocations(false);
  };

  if (loading && !weather) {
    return (
      <View style={[styles.loadingWrap, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={ACCENT} />
        <Text style={styles.loadingText}>Loading weather...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.locationBtn}
          onPress={() => setShowLocations(!showLocations)}
        >
          <Ionicons name="location" size={18} color={ACCENT} />
          <Text style={styles.locationText}>{selectedLocation.name}</Text>
          <Ionicons
            name={showLocations ? 'chevron-up' : 'chevron-down'}
            size={16}
            color="#64748B"
          />
        </TouchableOpacity>
        <Text style={styles.regionText}>
          {selectedLocation.region} · {selectedLocation.altitude}m
        </Text>
      </View>

      {showLocations && (
        <View style={styles.locationDropdown}>
          <ScrollView style={styles.locationList} showsVerticalScrollIndicator={false}>
            {NEPAL_LOCATIONS.map((loc) => (
              <TouchableOpacity
                key={loc.name}
                style={[
                  styles.locationItem,
                  loc.name === selectedLocation.name && styles.locationItemActive,
                ]}
                onPress={() => selectLocation(loc)}
              >
                <Ionicons
                  name="location-outline"
                  size={16}
                  color={loc.name === selectedLocation.name ? ACCENT : '#64748B'}
                />
                <Text
                  style={[
                    styles.locationItemText,
                    loc.name === selectedLocation.name && styles.locationItemTextActive,
                  ]}
                >
                  {loc.name}
                </Text>
                <Text style={styles.locationItemAlt}>{loc.altitude}m</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={ACCENT} />
        }
      >
        {weather && (
          <>
            <View style={styles.currentWrap}>
              <View style={styles.currentTop}>
                <Text style={styles.currentTemp}>{weather.current.temperature}°</Text>
                <Text style={styles.currentIcon}>{weather.current.weatherIcon}</Text>
              </View>
              <Text style={styles.currentDesc}>{weather.current.weatherDescription}</Text>
              <Text style={styles.currentFeels}>
                Feels like {weather.current.feelsLike}° · {weather.current.humidity}% humidity
              </Text>

              <View style={styles.statsRow}>
                <View style={styles.statCard}>
                  <Ionicons name="water-outline" size={20} color={ACCENT} />
                  <Text style={styles.statValue}>{weather.current.humidity}%</Text>
                  <Text style={styles.statLabel}>Humidity</Text>
                </View>
                <View style={styles.statCard}>
                  <Ionicons name="speedometer-outline" size={20} color={ACCENT} />
                  <Text style={styles.statValue}>{weather.current.windSpeed}</Text>
                  <Text style={styles.statLabel}>km/h Wind</Text>
                </View>
                <View style={styles.statCard}>
                  <Ionicons name="compass-outline" size={20} color={ACCENT} />
                  <Text style={styles.statValue}>
                    {getWindArrow(weather.current.windDirection)}
                  </Text>
                  <Text style={styles.statLabel}>
                    {getWindLabel(weather.current.windDirection)}
                  </Text>
                </View>
                <View style={styles.statCard}>
                  <Ionicons name="thermometer-outline" size={20} color={ACCENT} />
                  <Text style={styles.statValue}>{weather.current.feelsLike}°</Text>
                  <Text style={styles.statLabel}>Feels Like</Text>
                </View>
              </View>
            </View>

            <View style={styles.sectionHeader}>
              <Ionicons name="calendar-outline" size={18} color="#0F172A" />
              <Text style={styles.sectionTitle}>5-Day Forecast</Text>
            </View>

            <View style={styles.forecastWrap}>
              {weather.daily.slice(0, 5).map((day) => (
                <View key={day.date} style={styles.forecastRow}>
                  <Text style={styles.forecastDay}>{formatDate(day.date)}</Text>
                  <Text style={styles.forecastIcon}>{day.weatherIcon}</Text>
                  <Text style={styles.forecastDesc} numberOfLines={1}>
                    {day.weatherDescription}
                  </Text>
                  <View style={styles.forecastTemps}>
                    <Text style={styles.forecastHigh}>{day.tempMax}°</Text>
                    <Text style={styles.forecastLow}>{day.tempMin}°</Text>
                  </View>
                  {day.precipitation > 0 && (
                    <View style={styles.precipBadge}>
                      <Ionicons name="umbrella-outline" size={10} color={ACCENT} />
                      <Text style={styles.precipText}>{day.precipitation}mm</Text>
                    </View>
                  )}
                </View>
              ))}
            </View>

            <View style={styles.trekAdvice}>
              <View style={styles.adviceHeader}>
                <Ionicons name="information-circle-outline" size={18} color={ACCENT} />
                <Text style={styles.adviceTitle}>Trekking Advice</Text>
              </View>
              <Text style={styles.adviceText}>
                {weather.current.temperature < 5
                  ? 'Very cold conditions. Pack thermal layers, gloves, and a windproof jacket.'
                  : weather.current.temperature < 15
                    ? 'Cool conditions. Bring a warm jacket and layers for higher altitudes.'
                    : weather.current.temperature < 25
                      ? 'Pleasant weather. Light layers recommended. Carry sun protection.'
                      : 'Warm conditions. Stay hydrated, use sunscreen, and wear a hat.'}
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F0F4F8' },
  flex: { flex: 1 },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F0F4F8',
  },
  loadingText: { marginTop: 10, fontSize: 14, color: '#64748B' },
  header: { paddingHorizontal: 20, paddingVertical: 12, alignItems: 'center' },
  locationBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  locationText: { fontSize: 20, fontWeight: '700', color: '#0F172A' },
  regionText: { fontSize: 12, color: '#64748B', marginTop: 2 },
  locationDropdown: {
    position: 'absolute',
    top: 70,
    left: 20,
    right: 20,
    zIndex: 100,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    maxHeight: 280,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 1,
    borderColor: '#E8E8E8',
  },
  locationList: { padding: 8 },
  locationItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 8,
    gap: 8,
  },
  locationItemActive: { backgroundColor: '#F0F9FF' },
  locationItemText: { fontSize: 14, fontWeight: '600', color: '#374151', flex: 1 },
  locationItemTextActive: { color: ACCENT },
  locationItemAlt: { fontSize: 11, color: '#94A3B8' },
  scrollContent: { paddingBottom: 30 },
  currentWrap: { alignItems: 'center', paddingVertical: 16, paddingHorizontal: 20 },
  currentTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  currentTemp: { fontSize: 72, fontWeight: '200', color: '#0F172A', lineHeight: 80 },
  currentIcon: { fontSize: 48, marginTop: 8 },
  currentDesc: { fontSize: 18, fontWeight: '600', color: '#334155', marginTop: 4 },
  currentFeels: { fontSize: 13, color: '#64748B', marginTop: 2 },
  statsRow: { flexDirection: 'row', gap: 8, marginTop: 20, width: '100%' },
  statCard: {
    flex: 1,
    backgroundColor: CARD_BG,
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E8E8E8',
  },
  statValue: { fontSize: 16, fontWeight: '700', color: '#0F172A', marginTop: 4 },
  statLabel: { fontSize: 10, color: '#94A3B8', marginTop: 1 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginTop: 4,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  forecastWrap: {
    marginHorizontal: 16,
    backgroundColor: CARD_BG,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E8E8E8',
    overflow: 'hidden',
  },
  forecastRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  forecastDay: { width: 60, fontSize: 14, fontWeight: '600', color: '#374151' },
  forecastIcon: { fontSize: 18, marginRight: 8 },
  forecastDesc: { flex: 1, fontSize: 13, color: '#64748B', marginRight: 8 },
  forecastTemps: { flexDirection: 'row', gap: 6, marginRight: 8 },
  forecastHigh: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  forecastLow: { fontSize: 14, fontWeight: '500', color: '#94A3B8' },
  precipBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: '#F0F9FF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  precipText: { fontSize: 10, color: ACCENT, fontWeight: '600' },
  trekAdvice: {
    marginHorizontal: 16,
    marginTop: 12,
    backgroundColor: '#F0F9FF',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#BAE6FD',
  },
  adviceHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  adviceTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  adviceText: { fontSize: 13, color: '#334155', lineHeight: 19 },
});

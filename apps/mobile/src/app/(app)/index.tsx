import { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  RefreshControl,
  ScrollView,
  Dimensions,
  Platform,
  StatusBar,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { tokenManager, locationApi } from '../../services/api';
import { locationService } from '../../services/location';
import socketService from '../../services/socket';
import { User, LocationData, WeatherResponse } from '../../types';
import { COLORS } from '../../config/api';
import { fetchWeather, NEPAL_LOCATIONS } from '../../services/weather';
import { getMeshManager } from '../../modules/offlineMesh';

const { width } = Dimensions.get('window');

const QUICK_ACTIONS = [
  {
    id: 'sos',
    label: 'SOS Alert',
    desc: 'Send emergency signal',
    icon: 'alert-circle' as const,
    bg: '#FFF1F1',
    iconColor: '#EF4444',
    accentColor: '#EF4444',
    route: '/emergency',
  },
  {
    id: 'id',
    label: 'Digital ID',
    desc: 'View & share your pass',
    icon: 'card' as const,
    bg: '#F0FDF4',
    iconColor: '#10B981',
    accentColor: '#10B981',
    route: '/digital-id',
  },
  {
    id: 'contacts',
    label: 'Contacts',
    desc: 'Manage your trustees',
    icon: 'people' as const,
    bg: '#FFFBEB',
    iconColor: '#F59E0B',
    accentColor: '#F59E0B',
    route: '/emergency-contact',
  },
  {
    id: 'tracking',
    label: 'Live Track',
    desc: 'Broadcast location',
    icon: 'location' as const,
    bg: '#EFF6FF',
    iconColor: '#3B82F6',
    accentColor: '#3B82F6',
    route: null,
  },
];

export default function DashboardScreen() {
  const [user, setUser] = useState<User | null>(null);
  const [location, setLocation] = useState<LocationData | null>(null);
  const [isTracking, setIsTracking] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [weather, setWeather] = useState<WeatherResponse | null>(null);

  const loadUser = async () => {
    const u = await tokenManager.getUser();
    setUser(u);
  };

  const pushLocation = useCallback((loc: LocationData) => {
    socketService.sendLocation(loc.latitude, loc.longitude, loc.accuracy);
    locationApi.update(loc.latitude, loc.longitude).catch((err) => {
      console.warn('Location API update:', err);
      // Offline fallback: save to mesh
      const mesh = getMeshManager();
      if (mesh) {
        mesh.updateLocation(loc.latitude, loc.longitude).catch(() => {});
      }
    });
  }, []);

  const getLocation = async () => {
    try {
      const loc = await locationService.getCurrentLocation();
      setLocation(loc);
      pushLocation(loc);
    } catch (e) {
      console.error('Location error:', e);
    }
  };

  const requestLocation = async () => {
    const granted = await locationService.requestPermission();
    if (granted) getLocation();
  };

  const loadWeather = useCallback(async () => {
    try {
      const data = await fetchWeather(NEPAL_LOCATIONS[0]);
      setWeather(data);
    } catch {}
  }, []);

  useEffect(() => {
    loadUser();
    requestLocation();
    loadWeather();
  }, []);

  const toggleTracking = useCallback(() => {
    if (isTracking) {
      locationService.stopTracking();
      setIsTracking(false);
    } else {
      locationService.startTracking(
        (loc) => {
          setLocation(loc);
          pushLocation(loc);
        },
        (err) => Alert.alert('Tracking Error', err.message),
      );
      setIsTracking(true);
    }
  }, [isTracking, pushLocation]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadUser();
    await getLocation();
    await loadWeather();
    setRefreshing(false);
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          locationService.stopTracking();
          socketService.disconnect();
          await tokenManager.clear();
          router.replace('/auth/login');
        },
      },
    ]);
  };

  const handleActionPress = (action: (typeof QUICK_ACTIONS)[0]) => {
    if (action.id === 'tracking') {
      toggleTracking();
      return;
    }
    if (action.id === 'sos') {
      Alert.alert('Emergency Alert', 'Send SOS to emergency services?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Send SOS', style: 'destructive', onPress: () => router.push('/emergency') },
      ]);
      return;
    }
    if (action.route) router.push(action.route as any);
  };

  const firstName = user?.name?.split(' ')[0] ?? 'Tourist';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerGreeting}>{greeting},</Text>
            <Text style={styles.headerName}>{firstName} 👋</Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.6}>
              <Ionicons name="log-out-outline" size={20} color="#EF4444" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.avatarBtn} activeOpacity={0.8}>
              <Text style={styles.avatarText}>{firstName.charAt(0).toUpperCase()}</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.statusStrip}>
          <View style={[styles.statusChip, { backgroundColor: location ? '#F0FDF4' : '#FEF2F2' }]}>
            <View
              style={[styles.statusDot, { backgroundColor: location ? '#10B981' : '#EF4444' }]}
            />
            <Text style={[styles.statusChipText, { color: location ? '#065F46' : '#991B1B' }]}>
              {location ? 'GPS Active' : 'GPS Off'}
            </Text>
          </View>
          <View
            style={[styles.statusChip, { backgroundColor: isTracking ? '#F0FDF4' : '#F6F6F6' }]}
          >
            <View
              style={[styles.statusDot, { backgroundColor: isTracking ? '#10B981' : '#ADADAD' }]}
            />
            <Text style={[styles.statusChipText, { color: isTracking ? '#065F46' : '#757575' }]}>
              {isTracking ? 'Broadcasting' : 'Standby'}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.idCard}
          onPress={() => router.push('/digital-id')}
          activeOpacity={0.92}
        >
          <View style={styles.idCardLeft}>
            <Text style={styles.idCardBadge}>TOURIST PASS</Text>
            <Text style={styles.idCardName}>{user?.name ?? '—'}</Text>
            <Text style={styles.idCardId}>{user?.digitalId ?? '• • • • • • • •'}</Text>
          </View>
          <View style={styles.idCardRight}>
            <View style={styles.idVerifiedBadge}>
              <Ionicons name="shield-checkmark" size={14} color="#10B981" />
              <Text style={styles.idVerifiedText}>VERIFIED</Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color="#FFFFFF60"
              style={{ marginTop: 16 }}
            />
          </View>
        </TouchableOpacity>

        {weather && (
          <TouchableOpacity
            style={styles.weatherCard}
            onPress={() => router.push('/weather')}
            activeOpacity={0.92}
          >
            <View style={styles.weatherLeft}>
              <Text style={styles.weatherTemp}>{weather.current.temperature}°</Text>
              <Text style={styles.weatherIcon}>{weather.current.weatherIcon}</Text>
            </View>
            <View style={styles.weatherRight}>
              <View style={styles.weatherLocationRow}>
                <Ionicons name="location" size={12} color="#0EA5E9" />
                <Text style={styles.weatherLocation}>{weather.location.name}</Text>
              </View>
              <Text style={styles.weatherDesc}>{weather.current.weatherDescription}</Text>
              <View style={styles.weatherMeta}>
                <Text style={styles.weatherMetaText}>
                  H: {weather.daily[0]?.tempMax ?? '?'}° L: {weather.daily[0]?.tempMin ?? '?'}°
                </Text>
                <Text style={styles.weatherMetaDot}>·</Text>
                <Ionicons name="water-outline" size={11} color="#64748B" />
                <Text style={styles.weatherMetaText}>{weather.current.humidity}%</Text>
                <Text style={styles.weatherMetaDot}>·</Text>
                <Ionicons name="speedometer-outline" size={11} color="#64748B" />
                <Text style={styles.weatherMetaText}>{weather.current.windSpeed} km/h</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#CBD5E1" />
          </TouchableOpacity>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Quick Actions</Text>
          <View style={styles.actionsGrid}>
            {QUICK_ACTIONS.map((action) => {
              const isTrackCard = action.id === 'tracking';
              const active = isTrackCard && isTracking;
              return (
                <TouchableOpacity
                  key={action.id}
                  style={[
                    styles.actionCard,
                    active && { borderColor: action.accentColor, borderWidth: 1.5 },
                  ]}
                  onPress={() => handleActionPress(action)}
                  activeOpacity={0.88}
                >
                  <View style={[styles.actionIconWrap, { backgroundColor: action.bg }]}>
                    <Ionicons
                      name={isTrackCard && active ? 'stop-circle' : action.icon}
                      size={26}
                      color={action.iconColor}
                    />
                  </View>
                  <Text style={styles.actionLabel}>
                    {isTrackCard && active ? 'Stop Track' : action.label}
                  </Text>
                  <Text style={styles.actionDesc}>
                    {isTrackCard && active ? 'Tap to stop' : action.desc}
                  </Text>
                  <View style={[styles.actionArrow, { backgroundColor: action.bg }]}>
                    <Ionicons name="arrow-forward" size={12} color={action.iconColor} />
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {location && (
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>Your Location</Text>
            <View style={styles.locationCard}>
              <View style={styles.locationCardRow}>
                <View style={styles.locationIconWrap}>
                  <Ionicons name="navigate" size={18} color="#10B981" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.locationCoords}>
                    {locationService.formatCoordinates(location.latitude, location.longitude)}
                  </Text>
                  <Text style={styles.locationMeta}>
                    Accuracy ±{location.accuracy?.toFixed(0) ?? '?'}m
                  </Text>
                </View>
                <TouchableOpacity onPress={getLocation} style={styles.refreshBtn}>
                  <Ionicons name="refresh" size={16} color="#10B981" />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}

        {/* ── Safety Tip ── */}
        <View style={styles.section}>
          <View style={styles.tipCard}>
            <Ionicons name="information-circle" size={20} color="#3B82F6" />
            <Text style={styles.tipText}>
              Keep your Digital ID handy. Local authorities can verify your identity instantly via
              QR scan.
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F6F6F6' },
  scroll: { flex: 1 },
  content: { paddingBottom: 32 },

  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'ios' ? 60 : 44,
    paddingBottom: 20,
  },
  headerLeft: {},
  headerGreeting: { fontSize: 14, color: '#757575', fontWeight: '500' },
  headerName: { fontSize: 26, fontWeight: '800', color: '#000', letterSpacing: -0.5, marginTop: 2 },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logoutBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#fff', fontSize: 18, fontWeight: '800' },

  statusStrip: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#fff',
    paddingHorizontal: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#EBEBEB',
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 100,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusChipText: { fontSize: 12, fontWeight: '700' },

  weatherCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EBEBEB',
    gap: 12,
  },
  weatherLeft: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  weatherTemp: { fontSize: 34, fontWeight: '200', color: '#0F172A' },
  weatherIcon: { fontSize: 28 },
  weatherRight: { flex: 1 },
  weatherLocationRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  weatherLocation: { fontSize: 12, fontWeight: '600', color: '#0EA5E9' },
  weatherDesc: { fontSize: 14, fontWeight: '700', color: '#0F172A', marginTop: 1 },
  weatherMeta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  weatherMetaText: { fontSize: 11, color: '#64748B', fontWeight: '500' },
  weatherMetaDot: { fontSize: 11, color: '#CBD5E1' },

  idCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#000',
    marginHorizontal: 16,
    marginTop: 20,
    borderRadius: 20,
    padding: 22,
  },
  idCardLeft: { flex: 1 },
  idCardBadge: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FFFFFF60',
    letterSpacing: 2,
    marginBottom: 8,
  },
  idCardName: { fontSize: 20, fontWeight: '800', color: '#fff', marginBottom: 6 },
  idCardId: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF80',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    letterSpacing: 1,
  },
  idCardRight: { alignItems: 'flex-end' },
  idVerifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF15',
    borderRadius: 100,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  idVerifiedText: { fontSize: 10, fontWeight: '800', color: '#10B981' },

  section: { paddingHorizontal: 16, marginTop: 24 },
  sectionLabel: {
    fontSize: 18,
    fontWeight: '800',
    color: '#000',
    marginBottom: 14,
    letterSpacing: -0.3,
  },

  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  actionCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 18,
    width: (width - 32 - 12) / 2,
    borderWidth: 1,
    borderColor: '#EBEBEB',
    position: 'relative',
  },
  actionIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  actionLabel: { fontSize: 15, fontWeight: '800', color: '#000', marginBottom: 3 },
  actionDesc: { fontSize: 12, color: '#757575', fontWeight: '500' },
  actionArrow: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  locationCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EBEBEB',
  },
  locationCardRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  locationIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationCoords: {
    fontSize: 14,
    fontWeight: '700',
    color: '#000',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  locationMeta: { fontSize: 12, color: '#757575', marginTop: 2 },
  refreshBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center',
  },

  tipCard: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
    backgroundColor: '#EFF6FF',
    borderRadius: 14,
    padding: 14,
  },
  tipText: { flex: 1, fontSize: 13, color: '#1E40AF', fontWeight: '500', lineHeight: 19 },
});

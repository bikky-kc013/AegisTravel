import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  TextInput,
  ScrollView,
  Platform,
  StatusBar,
  Animated,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { alertApi, tokenManager } from '../../services/api';
import { emergencyContactService } from '../../services/emergencyContact';
import { locationService } from '../../services/location';
import socketService from '../../services/socket';
import { EmergencyAlert, LocationData, User, EmergencyTypeInfo } from '../../types';
import { COLORS } from '../../config/api';
import { getMeshManager } from '../../modules/offlineMesh';

const TYPES: EmergencyTypeInfo[] = [
  { type: 'panic', label: 'General', icon: 'alert-circle', color: '#EF4444', priority: 'HIGH' },
  { type: 'medical', label: 'Medical', icon: 'medkit', color: '#F59E0B', priority: 'CRITICAL' },
  { type: 'accident', label: 'Accident', icon: 'car', color: '#EA580C', priority: 'HIGH' },
  { type: 'theft', label: 'Theft', icon: 'lock-open', color: '#D97706', priority: 'MEDIUM' },
  { type: 'harassment', label: 'Harassment', icon: 'warning', color: '#EF4444', priority: 'HIGH' },
  { type: 'lost', label: 'Lost', icon: 'navigate', color: '#8B5CF6', priority: 'MEDIUM' },
  { type: 'fire', label: 'Fire', icon: 'flame', color: '#EF4444', priority: 'CRITICAL' },
  { type: 'violence', label: 'Violence', icon: 'shield', color: '#7C3AED', priority: 'CRITICAL' },
  {
    type: 'other',
    label: 'Other',
    icon: 'ellipsis-horizontal',
    color: '#64748B',
    priority: 'MEDIUM',
  },
];

export default function EmergencyScreen() {
  const [selectedType, setSelectedType] = useState<EmergencyAlert['type']>('panic');
  const [message, setMessage] = useState('');
  const [location, setLocation] = useState<LocationData | null>(null);
  const [sending, setSending] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [msgFocused, setMsgFocused] = useState(false);
  const [pulseAnim] = useState(new Animated.Value(1));

  const startPulse = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.08, duration: 900, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 900, useNativeDriver: true }),
      ]),
    ).start();
  };

  const loadUser = async () => {
    const u = await tokenManager.getUser();
    setUser(u);
  };

  const getLocation = async () => {
    const granted = await locationService.requestPermission();
    if (granted) {
      try {
        const loc = await locationService.getCurrentLocation();
        setLocation(loc);
      } catch (err) {
        console.warn('Location failed:', err);
      }
    }
  };

  useEffect(() => {
    loadUser();
    getLocation();
    startPulse();
  }, []);

  const confirmSend = async () => {
    if (!location) return;
    setSending(true);
    try {
      const sent = socketService.sendEmergencyAlert(
        location.latitude,
        location.longitude,
        message,
        selectedType,
      );
      if (!sent) {
        try {
          await alertApi.create({
            type: selectedType,
            latitude: location.latitude,
            longitude: location.longitude,
            message: message || undefined,
          });
        } catch {
          const mesh = getMeshManager();
          if (mesh) {
            mesh
              .sendSOS(location.latitude, location.longitude, selectedType, message || undefined)
              .catch(() => {});
          }
        }
      }

      const ec = user?.emergencyContact;
      if (ec) {
        const sms = emergencyContactService.buildEmergencyMessage(
          user!.name,
          user!.digitalId,
          location.latitude,
          location.longitude,
          message,
        );
        Alert.alert('Alert Sent', 'Authorities notified. Notify your contact?', [
          { text: 'Skip', onPress: () => router.back() },
          {
            text: 'Send SMS',
            onPress: async () => {
              await emergencyContactService.sendSMS(ec, sms);
              router.back();
            },
          },
        ]);
      } else {
        Alert.alert('Alert Sent', 'Emergency services have been notified.', [
          { text: 'OK', onPress: () => router.back() },
        ]);
      }
    } catch {
      Alert.alert('Error', 'Failed to send alert.');
    } finally {
      setSending(false);
    }
  };

  const sendAlert = () => {
    if (!location) {
      Alert.alert('Location Required', 'Enable location to send alert.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Enable', onPress: getLocation },
      ]);
      return;
    }
    const name = TYPES.find((t) => t.type === selectedType)?.label;
    Alert.alert('Confirm', `Send "${name}" emergency alert?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Send Now', style: 'destructive', onPress: confirmSend },
    ]);
  };

  const quickPanic = () => {
    Alert.alert('PANIC', 'Send immediate SOS alert?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'SEND NOW',
        style: 'destructive',
        onPress: () => {
          setSelectedType('panic');
          setMessage('PANIC – IMMEDIATE HELP NEEDED');
          setTimeout(() => {
            if (location) confirmSend();
          }, 100);
        },
      },
    ]);
  };

  const selected = TYPES.find((t) => t.type === selectedType)!;

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="#EF4444" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backBtn}
            activeOpacity={0.7}
          >
            <Ionicons name="arrow-back" size={20} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Emergency SOS</Text>
          <View style={{ width: 44 }} />
        </View>

        {/* Panic Button */}
        <View style={styles.panicWrap}>
          <Text style={styles.panicHint}>Press for immediate help</Text>
          <TouchableOpacity onPress={quickPanic} disabled={sending} activeOpacity={0.85}>
            <View style={styles.panicRing}>
              <Animated.View style={[styles.panicBtn, { transform: [{ scale: pulseAnim }] }]}>
                <Ionicons name="alert-circle" size={48} color="#fff" />
                <Text style={styles.panicLabel}>PANIC</Text>
              </Animated.View>
            </View>
          </TouchableOpacity>
          <Text style={styles.panicNote}>Alerts local authorities immediately</Text>
        </View>

        {/* Type selector */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Emergency Type</Text>
          <View style={styles.typeGrid}>
            {TYPES.map((t) => {
              const active = selectedType === t.type;
              return (
                <TouchableOpacity
                  key={t.type}
                  style={[
                    styles.typeBtn,
                    active && { backgroundColor: t.color + '18', borderColor: t.color },
                  ]}
                  onPress={() => setSelectedType(t.type)}
                  activeOpacity={0.8}
                >
                  <Ionicons name={t.icon as any} size={20} color={active ? t.color : '#ADADAD'} />
                  <Text style={[styles.typeLabel, active && { color: t.color, fontWeight: '700' }]}>
                    {t.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Selected type highlight */}
        <View
          style={[
            styles.selectedBanner,
            { backgroundColor: selected.color + '10', borderColor: selected.color + '30' },
          ]}
        >
          <Ionicons name={selected.icon as any} size={16} color={selected.color} />
          <Text style={[styles.selectedBannerText, { color: selected.color }]}>
            {selected.label} — {selected.priority} priority
          </Text>
        </View>

        {/* Message input */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Additional Details</Text>
          <TextInput
            style={[styles.msgInput, msgFocused && styles.msgInputActive]}
            placeholder="Describe your situation (symptoms, location details, etc.)..."
            placeholderTextColor="#BDBDBD"
            multiline
            numberOfLines={3}
            value={message}
            onChangeText={setMessage}
            editable={!sending}
            onFocus={() => setMsgFocused(true)}
            onBlur={() => setMsgFocused(false)}
          />
        </View>

        {/* Location */}
        {location && (
          <View style={styles.locationRow}>
            <View style={styles.locationIcon}>
              <Ionicons name="navigate" size={16} color="#10B981" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.locationCoords}>
                {locationService.formatCoordinates(location.latitude, location.longitude)}
              </Text>
              <Text style={styles.locationMeta}>
                Accuracy ±{location.accuracy?.toFixed(0) ?? '?'}m
              </Text>
            </View>
            <View style={styles.liveTag}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>LIVE</Text>
            </View>
          </View>
        )}

        {/* Send */}
        <TouchableOpacity
          style={[styles.sendBtn, sending && styles.sendBtnDisabled]}
          onPress={sendAlert}
          disabled={sending}
          activeOpacity={0.88}
        >
          {sending ? (
            <Text style={styles.sendBtnText}>Dispatching...</Text>
          ) : (
            <>
              <Ionicons name="send" size={18} color="#fff" style={{ marginRight: 8 }} />
              <Text style={styles.sendBtnText}>Send SOS Alert</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F6F6F6' },
  content: { paddingBottom: 40 },

  header: {
    backgroundColor: '#EF4444',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 60 : 44,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 17, fontWeight: '800', color: '#fff' },

  panicWrap: {
    backgroundColor: '#EF4444',
    alignItems: 'center',
    paddingBottom: 36,
    paddingTop: 8,
  },
  panicHint: { color: 'rgba(255,255,255,0.7)', fontSize: 13, fontWeight: '600', marginBottom: 24 },
  panicRing: {
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  panicBtn: {
    width: 148,
    height: 148,
    borderRadius: 74,
    backgroundColor: '#C41E1E',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 10,
  },
  panicLabel: { color: '#fff', fontSize: 20, fontWeight: '900', letterSpacing: 1, marginTop: 4 },
  panicNote: { color: 'rgba(255,255,255,0.6)', fontSize: 12, marginTop: 20, fontWeight: '500' },

  card: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: '#EBEBEB',
  },
  cardTitle: { fontSize: 15, fontWeight: '800', color: '#000', marginBottom: 14 },

  typeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  typeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#EBEBEB',
    backgroundColor: '#F6F6F6',
  },
  typeLabel: { fontSize: 12, fontWeight: '600', color: '#757575' },

  selectedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  selectedBannerText: { fontSize: 13, fontWeight: '700' },

  msgInput: {
    backgroundColor: '#F6F6F6',
    borderWidth: 1.5,
    borderColor: 'transparent',
    borderRadius: 12,
    padding: 14,
    fontSize: 14,
    color: '#000',
    minHeight: 80,
    textAlignVertical: 'top',
  },
  msgInputActive: { borderColor: '#EF4444', backgroundColor: '#fff' },

  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#EBEBEB',
  },
  locationIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationCoords: {
    fontSize: 13,
    fontWeight: '700',
    color: '#000',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  locationMeta: { fontSize: 11, color: '#757575', marginTop: 1 },
  liveTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 100,
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#10B981' },
  liveText: { fontSize: 9, fontWeight: '900', color: '#065F46' },

  sendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EF4444',
    marginHorizontal: 16,
    marginTop: 20,
    borderRadius: 14,
    height: 56,
  },
  sendBtnDisabled: { backgroundColor: '#FECACA' },
  sendBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
});

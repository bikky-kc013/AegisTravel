import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
  StatusBar,
  Switch,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../config/api';
import {
  getMeshManager,
  MeshStatus,
  MeshConfig,
  NearbyDevice,
  MeshMessage,
} from '../../modules/offlineMesh';

export default function MeshSettingsScreen() {
  const manager = getMeshManager();

  const [status, setStatus] = useState<MeshStatus | null>(null);
  const [config, setConfig] = useState<MeshConfig | null>(null);
  const [nearbyDevices, setNearbyDevices] = useState<NearbyDevice[]>([]);
  const [pendingMessages, setPendingMessages] = useState<MeshMessage[]>([]);
  const [pendingAlerts, setPendingAlerts] = useState<any[]>([]);
  const [stats, setStats] = useState({ totalMessages: 0, pendingForward: 0, pendingSync: 0 });

  const refresh = useCallback(async () => {
    if (!manager) return;

    setStatus(manager.getStatus());
    setConfig(manager.getConfig());
    setNearbyDevices(await manager.getNearbyDevices());
    setPendingMessages(await manager.getPendingMessages());
    setPendingAlerts(await manager.getPendingAlerts());
    setStats(await manager.getStats());
  }, [manager]);

  useEffect(() => {
    if (!manager) return;

    const unsub = manager.onStatusChange(() => refresh());
    refresh();

    return () => {
      unsub();
    };
  }, [manager, refresh]);

  const handleToggle = async (value: boolean) => {
    await manager?.setEnabled(value);
    refresh();
  };

  if (!manager) {
    return (
      <View style={styles.root}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <View style={styles.center}>
          <Ionicons name="bluetooth-outline" size={48} color="#ADADAD" />
          <Text style={styles.emptyText}>Mesh system not initialized</Text>
        </View>
      </View>
    );
  }

  const modeColors: Record<string, string> = {
    ONLINE: '#10B981',
    OFFLINE: '#EF4444',
    MESH: '#3B82F6',
  };

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={20} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Mesh Network</Text>
          <TouchableOpacity onPress={refresh} style={styles.refreshBtn}>
            <Ionicons name="refresh" size={20} color={COLORS.primary} />
          </TouchableOpacity>
        </View>

        {status && (
          <View style={[styles.modeBanner, { backgroundColor: modeColors[status.mode] + '15' }]}>
            <View style={[styles.modeDot, { backgroundColor: modeColors[status.mode] }]} />
            <Text style={[styles.modeText, { color: modeColors[status.mode] }]}>{status.mode}</Text>
            <Text style={styles.modeSubText}>
              {status.mode === 'ONLINE'
                ? 'Using internet'
                : status.mode === 'MESH'
                  ? 'Mesh active, no internet'
                  : 'No connection'}
            </Text>
          </View>
        )}

        <View style={styles.card}>
          <View style={styles.cardRow}>
            <View style={styles.cardRowLeft}>
              <Ionicons name="bluetooth" size={20} color={COLORS.primary} />
              <View>
                <Text style={styles.cardLabel}>Mesh Networking</Text>
                <Text style={styles.cardDesc}>{config?.enabled ? 'Active' : 'Disabled'}</Text>
              </View>
            </View>
            <Switch
              value={config?.enabled ?? false}
              onValueChange={handleToggle}
              trackColor={{ false: '#EBEBEB', true: COLORS.primary + '60' }}
              thumbColor={config?.enabled ? COLORS.primary : '#ADADAD'}
            />
          </View>
        </View>

        {status && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Status</Text>
            <View style={styles.statGrid}>
              <StatItem
                icon="scan-outline"
                label="Scanning"
                value={status.isScanning ? 'Yes' : 'No'}
                color={status.isScanning ? COLORS.primary : '#ADADAD'}
              />
              <StatItem
                icon="radio-outline"
                label="Advertising"
                value={status.isAdvertising ? 'Yes' : 'No'}
                color={status.isAdvertising ? COLORS.primary : '#ADADAD'}
              />
              <StatItem
                icon="wifi-outline"
                label="Internet"
                value={status.isInternetAvailable ? 'Online' : 'Offline'}
                color={status.isInternetAvailable ? '#10B981' : '#EF4444'}
              />
              <StatItem
                icon="bluetooth"
                label="Bluetooth"
                value={status.bluetoothEnabled ? 'On' : 'Off'}
                color={status.bluetoothEnabled ? '#10B981' : '#EF4444'}
              />
            </View>
          </View>
        )}

        {status && (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Statistics</Text>
            <View style={styles.statGrid}>
              <StatItem
                icon="mail"
                label="Messages"
                value={String(stats.totalMessages)}
                color={COLORS.primary}
              />
              <StatItem
                icon="arrow-forward"
                label="Pending Forward"
                value={String(stats.pendingForward)}
                color="#F59E0B"
              />
              <StatItem
                icon="cloud-upload"
                label="Pending Sync"
                value={String(stats.pendingSync)}
                color="#3B82F6"
              />
              <StatItem
                icon="repeat"
                label="Relayed"
                value={String(status.totalRelayed)}
                color="#8B5CF6"
              />
            </View>
          </View>
        )}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Nearby Devices ({nearbyDevices.length})</Text>
          {nearbyDevices.length === 0 ? (
            <Text style={styles.emptyText}>No devices found yet. Sync to discover.</Text>
          ) : (
            nearbyDevices.slice(0, 5).map((d) => (
              <View key={d.deviceId} style={styles.deviceRow}>
                <Ionicons name="phone-portrait" size={16} color="#64748B" />
                <Text style={styles.deviceId}>{d.userId.slice(0, 12)}</Text>
                <Text style={styles.deviceRssi}>{d.rssi} dBm</Text>
              </View>
            ))
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Pending</Text>
          <View style={styles.statGrid}>
            <StatItem
              icon="alert-circle"
              label="SOS Alerts"
              value={String(pendingAlerts.length)}
              color="#EF4444"
            />
            <StatItem
              icon="chatbubbles"
              label="Messages"
              value={String(pendingMessages.length)}
              color="#F59E0B"
            />
          </View>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={async () => {
              await manager?.syncNow();
              refresh();
            }}
          >
            <Ionicons name="sync" size={18} color="#fff" />
            <Text style={styles.actionBtnText}>Sync Now</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, styles.actionBtnOutline]}
            onPress={async () => {
              await manager?.cleanupOldData();
              refresh();
              Alert.alert('Cleaned', 'Old data removed.');
            }}
          >
            <Ionicons name="trash-outline" size={18} color="#EF4444" />
            <Text style={[styles.actionBtnText, { color: '#EF4444' }]}>Cleanup</Text>
          </TouchableOpacity>
        </View>

        {/* Info */}
        <View style={styles.infoCard}>
          <Ionicons name="information-circle" size={18} color="#3B82F6" />
          <Text style={styles.infoText}>
            Mesh networking allows your phone to communicate with nearby devices without internet.
            SOS alerts and locations are relayed device-to-device until one reaches the internet.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

function StatItem({
  icon,
  label,
  value,
  color,
}: {
  icon: string;
  label: string;
  value: string;
  color: string;
}) {
  return (
    <View style={styles.statItem}>
      <Ionicons name={icon as any} size={16} color={color} />
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F6F6F6' },
  content: { paddingBottom: 40 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingTop: 100 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 60 : 44,
    paddingBottom: 16,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#F6F6F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 17, fontWeight: '800', color: '#000' },
  refreshBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center',
  },

  modeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 16,
    padding: 14,
    borderRadius: 14,
  },
  modeDot: { width: 10, height: 10, borderRadius: 5 },
  modeText: { fontSize: 16, fontWeight: '900', letterSpacing: 1 },
  modeSubText: { fontSize: 12, color: '#757575', fontWeight: '500', marginLeft: 'auto' },

  card: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#EBEBEB',
  },
  cardRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardRowLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardLabel: { fontSize: 15, fontWeight: '700', color: '#000' },
  cardDesc: { fontSize: 12, color: '#757575', marginTop: 1 },

  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#757575',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
  },

  statGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  statItem: {
    width: '47%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F6F6F6',
    padding: 10,
    borderRadius: 10,
  },
  statLabel: { fontSize: 12, color: '#757575', fontWeight: '500', flex: 1 },
  statValue: { fontSize: 14, fontWeight: '800' },

  emptyText: {
    fontSize: 13,
    color: '#ADADAD',
    fontWeight: '500',
    textAlign: 'center',
    paddingVertical: 12,
  },

  deviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F6F6F6',
  },
  deviceId: { fontSize: 13, fontWeight: '600', color: '#000', flex: 1 },
  deviceRssi: { fontSize: 11, color: '#757575', fontWeight: '500' },

  actions: { flexDirection: 'row', gap: 12, marginHorizontal: 16, marginTop: 16 },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    padding: 14,
  },
  actionBtnOutline: { backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA' },
  actionBtnText: { fontSize: 14, fontWeight: '700', color: '#fff' },

  infoCard: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
    backgroundColor: '#EFF6FF',
    marginHorizontal: 16,
    marginTop: 16,
    padding: 14,
    borderRadius: 14,
  },
  infoText: { flex: 1, fontSize: 12, color: '#1E40AF', fontWeight: '500', lineHeight: 18 },
});

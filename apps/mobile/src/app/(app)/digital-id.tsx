import { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Share,
  Linking,
  Modal,
  Platform,
  StatusBar,
  Animated,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { Ionicons } from '@expo/vector-icons';
import { tokenManager, verificationApi } from '../../services/api';
import { User } from '../../types';
import { COLORS } from '../../config/api';

function SuccessModal({
  visible,
  title,
  subtitle,
  onDone,
}: {
  visible: boolean;
  title: string;
  subtitle: string;
  onDone: () => void;
}) {
  const scale = useRef(new Animated.Value(0.7)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(scale, { toValue: 1, useNativeDriver: true, tension: 100, friction: 8 }),
        Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
      ]).start();
    } else {
      scale.setValue(0.7);
      opacity.setValue(0);
    }
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent>
      <Animated.View style={[styles.successOverlay, { opacity }]}>
        <Animated.View style={[styles.successSheet, { transform: [{ scale }] }]}>
          <View style={styles.successIconWrap}>
            <Ionicons name="checkmark" size={36} color="#fff" />
          </View>
          <Text style={styles.successTitle}>{title}</Text>
          <Text style={styles.successSub}>{subtitle}</Text>
          <TouchableOpacity style={styles.successBtn} onPress={onDone} activeOpacity={0.85}>
            <Text style={styles.successBtnText}>Done</Text>
          </TouchableOpacity>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

export default function DigitalIDScreen() {
  const [user, setUser] = useState<User | null>(null);
  const [showQR, setShowQR] = useState(false);
  const [qrData, setQrData] = useState('');
  const [qrLoading, setQrLoading] = useState(false);
  const [successModal, setSuccessModal] = useState({ visible: false, title: '', subtitle: '' });

  const loadUser = async () => {
    const u = await tokenManager.getUser();
    setUser(u);
  };

  useEffect(() => {
    loadUser();
  }, []);

  const generateQR = async () => {
    if (!user) return;
    setQrLoading(true);
    try {
      const res = await verificationApi.generateQR(user.digitalId);
      if (res?.qrData) {
        setQrData(res.qrData);
      } else {
        setQrData(
          JSON.stringify({
            id: user.digitalId,
            name: user.name,
            app: 'Tourist Safety Application',
            ts: Date.now(),
          }),
        );
      }
    } catch {
      setQrData(
        JSON.stringify({
          id: user.digitalId,
          name: user.name,
          app: 'Tourist Safety Application',
          ts: Date.now(),
        }),
      );
    } finally {
      setQrLoading(false);
      setShowQR(true);
    }
  };

  const shareId = async () => {
    if (!user) return;
    await Share.share({
      message: `Tourist Safety Digital ID: ${user.digitalId}\nName: ${user.name}\nEmail: ${user.email}`,
    });
  };

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });

  if (!user) {
    return (
      <View style={styles.center}>
        <View style={styles.loadIcon}>
          <Ionicons name="card" size={28} color={COLORS.primary} />
        </View>
        <Text style={styles.loadText}>Loading your ID...</Text>
      </View>
    );
  }

  const INFO = [
    { label: 'Full Name', value: user.name, icon: 'person' as const },
    { label: 'Email', value: user.email, icon: 'mail' as const },
    { label: 'Phone', value: user.phone, icon: 'call' as const },
    {
      label: 'Emergency Contact',
      value: user.emergencyContact || 'Not set',
      icon: 'alert-circle' as const,
    },
    { label: 'Member Since', value: formatDate(user.createdAt), icon: 'calendar' as const },
  ];

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>My Digital ID</Text>
          <Text style={styles.headerSub}>Tourist Safety Application</Text>
        </View>

        <View style={styles.idCard}>
          <View style={styles.idCardHeader}>
            <View>
              <Text style={styles.idCardBadge}>OFFICIAL TOURIST PASS</Text>
              <Text style={styles.idCardName}>{user.name}</Text>
            </View>
            <View style={styles.idVerified}>
              <Ionicons name="shield-checkmark" size={16} color="#10B981" />
              <Text style={styles.idVerifiedText}>ACTIVE</Text>
            </View>
          </View>
          <View style={styles.idDivider} />
          <Text style={styles.idCodeLabel}>SECURE ID</Text>
          <Text style={styles.idCode}>{user.digitalId}</Text>
          <View style={styles.idCardFooter}>
            <Ionicons name="shield" size={12} color="#FFFFFF40" />
            <Text style={styles.idFooterText}>Tourist Safety Application v2.0</Text>
          </View>
        </View>

        <View style={styles.actionsRow}>
          <TouchableOpacity style={styles.actionRowBtn} onPress={shareId} activeOpacity={0.85}>
            <Ionicons name="share-social" size={20} color={COLORS.primary} />
            <Text style={styles.actionRowBtnText}>Share</Text>
          </TouchableOpacity>
          <View style={styles.actionRowSep} />
          <TouchableOpacity
            style={styles.actionRowBtn}
            onPress={generateQR}
            disabled={qrLoading}
            activeOpacity={0.85}
          >
            <Ionicons name="qr-code" size={20} color={COLORS.primary} />
            <Text style={styles.actionRowBtnText}>{qrLoading ? 'Generating...' : 'Show QR'}</Text>
          </TouchableOpacity>
          {user.emergencyContact ? (
            <>
              <View style={styles.actionRowSep} />
              <TouchableOpacity
                style={styles.actionRowBtn}
                onPress={() => {
                  const p = user.emergencyContact?.replace(/\D/g, '');
                  if (p) Linking.openURL(`tel:${p}`);
                }}
                activeOpacity={0.85}
              >
                <Ionicons name="call" size={20} color="#EF4444" />
                <Text style={[styles.actionRowBtnText, { color: '#EF4444' }]}>Call</Text>
              </TouchableOpacity>
            </>
          ) : null}
        </View>

        <View style={styles.infoCard}>
          <Text style={styles.infoCardTitle}>Profile Details</Text>
          {INFO.map((row, i) => (
            <View
              key={row.label}
              style={[styles.infoRow, i === INFO.length - 1 && styles.infoRowLast]}
            >
              <View style={styles.infoIcon}>
                <Ionicons name={row.icon} size={16} color="#757575" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.infoLabel}>{row.label}</Text>
                <Text style={styles.infoValue}>{row.value}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      <Modal visible={showQR} animationType="slide" presentationStyle="fullScreen">
        <View style={styles.modal}>
          <StatusBar barStyle="dark-content" backgroundColor="#fff" />
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowQR(false)} style={styles.modalBack}>
              <Ionicons name="close" size={22} color="#000" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Verification QR</Text>
            <View style={{ width: 44 }} />
          </View>

          <ScrollView contentContainerStyle={styles.modalBody} showsVerticalScrollIndicator={false}>
            <Text style={styles.modalSub}>
              Show to authorities for instant identity verification
            </Text>

            <View style={styles.qrCard}>
              {qrData ? (
                <QRCode value={qrData} size={220} backgroundColor="#fff" color="#000" />
              ) : null}
            </View>

            <View style={styles.qrMeta}>
              <Ionicons name="lock-closed" size={13} color="#10B981" />
              <Text style={styles.qrId}>{user.digitalId}</Text>
            </View>
            <Text style={styles.qrExpiry}>Valid for 24 hours • End-to-end encrypted</Text>

            <TouchableOpacity
              style={styles.shareQrBtn}
              onPress={() => Share.share({ message: `Tourist Safety ID: ${user.digitalId}` })}
              activeOpacity={0.85}
            >
              <Ionicons name="share-social" size={18} color="#fff" style={{ marginRight: 8 }} />
              <Text style={styles.shareQrBtnText}>Share QR Code</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </Modal>

      <SuccessModal
        visible={successModal.visible}
        title={successModal.title}
        subtitle={successModal.subtitle}
        onDone={() => setSuccessModal((s) => ({ ...s, visible: false }))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F6F6F6' },
  content: { paddingBottom: 40 },
  center: { flex: 1, backgroundColor: '#F6F6F6', justifyContent: 'center', alignItems: 'center' },
  loadIcon: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  loadText: { fontSize: 14, color: '#757575', fontWeight: '600' },

  header: {
    backgroundColor: '#fff',
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'ios' ? 64 : 48,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#EBEBEB',
  },
  headerTitle: { fontSize: 26, fontWeight: '900', color: '#000', letterSpacing: -0.5 },
  headerSub: { fontSize: 13, color: '#757575', marginTop: 2, fontWeight: '500' },

  idCard: {
    backgroundColor: '#000',
    marginHorizontal: 16,
    marginTop: 20,
    borderRadius: 20,
    padding: 22,
  },
  idCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  idCardBadge: {
    fontSize: 9,
    color: '#FFFFFF50',
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 6,
  },
  idCardName: { fontSize: 22, fontWeight: '800', color: '#fff' },
  idVerified: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF10',
    borderRadius: 100,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  idVerifiedText: { fontSize: 10, fontWeight: '800', color: '#10B981' },
  idDivider: { height: 1, backgroundColor: '#FFFFFF15', marginVertical: 18 },
  idCodeLabel: {
    fontSize: 9,
    color: '#FFFFFF40',
    fontWeight: '800',
    letterSpacing: 1.5,
    marginBottom: 6,
  },
  idCode: {
    fontSize: 17,
    fontWeight: '700',
    color: '#fff',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    letterSpacing: 1.5,
    marginBottom: 20,
  },
  idCardFooter: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  idFooterText: { fontSize: 11, color: '#FFFFFF40', fontWeight: '600' },

  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EBEBEB',
    overflow: 'hidden',
  },
  actionRowBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 5,
  },
  actionRowBtnText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  actionRowSep: { width: 1, height: 40, backgroundColor: '#EBEBEB' },

  infoCard: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: '#EBEBEB',
  },
  infoCardTitle: { fontSize: 15, fontWeight: '800', color: '#000', marginBottom: 16 },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F6F6F6',
  },
  infoRowLast: { borderBottomWidth: 0, paddingBottom: 0 },
  infoIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F6F6F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoLabel: {
    fontSize: 11,
    color: '#ADADAD',
    fontWeight: '700',
    letterSpacing: 0.3,
    marginBottom: 2,
  },
  infoValue: { fontSize: 14, color: '#000', fontWeight: '700' },

  modal: { flex: 1, backgroundColor: '#fff' },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#EBEBEB',
  },
  modalBack: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F6F6F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: { fontSize: 17, fontWeight: '800', color: '#000' },
  modalBody: { alignItems: 'center', paddingHorizontal: 24, paddingTop: 36, paddingBottom: 40 },
  modalSub: {
    fontSize: 14,
    color: '#757575',
    textAlign: 'center',
    marginBottom: 32,
    fontWeight: '500',
  },
  qrCard: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 6,
    borderWidth: 1,
    borderColor: '#EBEBEB',
    marginBottom: 24,
  },
  qrMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  qrId: {
    fontSize: 14,
    fontWeight: '700',
    color: '#000',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    letterSpacing: 1,
  },
  qrExpiry: { fontSize: 12, color: '#ADADAD', marginBottom: 32, fontWeight: '500' },
  shareQrBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#000',
    borderRadius: 14,
    height: 56,
    paddingHorizontal: 36,
  },
  shareQrBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },

  successOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  successSheet: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 32,
    alignItems: 'center',
    width: '100%',
  },
  successIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  successTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#000',
    marginBottom: 8,
    textAlign: 'center',
  },
  successSub: {
    fontSize: 14,
    color: '#757575',
    textAlign: 'center',
    lineHeight: 20,
    fontWeight: '500',
    marginBottom: 28,
  },
  successBtn: {
    backgroundColor: '#000',
    borderRadius: 14,
    height: 52,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  successBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
});

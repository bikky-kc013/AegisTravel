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
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { tokenManager } from '../../services/api';
import { emergencyContactService } from '../../services/emergencyContact';
import { User } from '../../types';
import { COLORS } from '../../config/api';

export default function EmergencyContactScreen() {
  const [user, setUser] = useState<User | null>(null);
  const [editing, setEditing] = useState(false);
  const [contact, setContact] = useState('');
  const [contactName, setContactName] = useState('');
  const [focused, setFocused] = useState<string | null>(null);

  const loadUser = async () => {
    const u = await tokenManager.getUser();
    setUser(u);
    if (u?.emergencyContact) setContact(u.emergencyContact);
  };

  useEffect(() => {
    loadUser();
  }, []);

  const validate = (p: string) => p.replace(/\D/g, '').length >= 10;

  const saveContact = async () => {
    if (!validate(contact)) {
      Alert.alert('Invalid', 'Please enter a valid phone number (10+ digits).');
      return;
    }
    if (user) {
      const updated = { ...user, emergencyContact: contact };
      await tokenManager.setUser(updated);
      setUser(updated);
    }
    Alert.alert('Saved', 'Emergency contact updated successfully.');
    setEditing(false);
  };

  const formatPhone = (p: string) => {
    const d = p.replace(/\D/g, '');
    if (d.length === 10) return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`;
    return p;
  };

  if (!user) {
    return (
      <View style={styles.center}>
        <View style={styles.loadIcon}>
          <Ionicons name="people" size={28} color={COLORS.primary} />
        </View>
        <Text style={styles.loadText}>Loading contacts...</Text>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backBtn}
            activeOpacity={0.7}
          >
            <Ionicons name="arrow-back" size={20} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Emergency Contact</Text>
          <View style={{ width: 44 }} />
        </View>

        {/* Banner */}
        <View style={styles.banner}>
          <View style={styles.bannerIcon}>
            <Ionicons name="notifications" size={20} color={COLORS.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerTitle}>Auto-Alert System</Text>
            <Text style={styles.bannerSub}>
              Your contact receives your GPS location via SMS when SOS is triggered.
            </Text>
          </View>
        </View>

        {/* Contact Card */}
        {user.emergencyContact ? (
          <View style={styles.contactCard}>
            <View style={styles.contactCardTop}>
              <View style={styles.contactAvatar}>
                <Text style={styles.contactAvatarText}>
                  {(contactName || 'T').charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.contactName}>{contactName || 'Emergency Contact'}</Text>
                <Text style={styles.contactPhone}>{formatPhone(user.emergencyContact)}</Text>
                <View style={styles.activeChip}>
                  <View style={styles.activeDot} />
                  <Text style={styles.activeChipText}>Active Trustee</Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => setEditing(true)}
                style={styles.editIconBtn}
                activeOpacity={0.7}
              >
                <Ionicons name="pencil" size={16} color="#757575" />
              </TouchableOpacity>
            </View>

            <View style={styles.contactDivider} />

            <View style={styles.contactActions}>
              <TouchableOpacity
                style={styles.contactActionBtn}
                onPress={() => emergencyContactService.callEmergencyContact(user.emergencyContact)}
                activeOpacity={0.8}
              >
                <View style={[styles.contactActionIcon, { backgroundColor: '#F0FDF4' }]}>
                  <Ionicons name="call" size={20} color="#10B981" />
                </View>
                <Text style={styles.contactActionText}>Call</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.contactActionBtn}
                onPress={() => {
                  const msg = emergencyContactService.buildEmergencyMessage(
                    user.name,
                    user.digitalId,
                  );
                  emergencyContactService.sendSMS(user.emergencyContact, msg);
                }}
                activeOpacity={0.8}
              >
                <View style={[styles.contactActionIcon, { backgroundColor: '#EFF6FF' }]}>
                  <Ionicons name="chatbubble" size={20} color="#3B82F6" />
                </View>
                <Text style={styles.contactActionText}>Message</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.contactActionBtn}
                onPress={() =>
                  Alert.alert('Remove Contact', 'Are you sure?', [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Remove',
                      style: 'destructive',
                      onPress: async () => {
                        const updated = { ...user, emergencyContact: '' };
                        await tokenManager.setUser(updated);
                        setUser(updated);
                        setContact('');
                      },
                    },
                  ])
                }
                activeOpacity={0.8}
              >
                <View style={[styles.contactActionIcon, { backgroundColor: '#FEF2F2' }]}>
                  <Ionicons name="trash" size={20} color="#EF4444" />
                </View>
                <Text style={styles.contactActionText}>Remove</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconWrap}>
              <Ionicons name="person-add" size={32} color="#ADADAD" />
            </View>
            <Text style={styles.emptyTitle}>No contact added</Text>
            <Text style={styles.emptySub}>
              Add a trusted person who will be alerted when you trigger SOS.
            </Text>
            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => setEditing(true)}
              activeOpacity={0.88}
            >
              <Ionicons name="add" size={18} color="#fff" style={{ marginRight: 6 }} />
              <Text style={styles.addBtnText}>Add Contact</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Edit Form */}
        {editing && (
          <View style={styles.editCard}>
            <Text style={styles.editTitle}>
              {user.emergencyContact ? 'Update Contact' : 'Add Contact'}
            </Text>

            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Phone Number *</Text>
              <View style={[styles.inputRow, focused === 'phone' && styles.inputRowActive]}>
                <Ionicons
                  name="call-outline"
                  size={18}
                  color={focused === 'phone' ? COLORS.primary : '#ADADAD'}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="+1 234 567 8900"
                  placeholderTextColor="#BDBDBD"
                  value={contact}
                  onChangeText={setContact}
                  keyboardType="phone-pad"
                  onFocus={() => setFocused('phone')}
                  onBlur={() => setFocused(null)}
                />
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Name (optional)</Text>
              <View style={[styles.inputRow, focused === 'name' && styles.inputRowActive]}>
                <Ionicons
                  name="person-outline"
                  size={18}
                  color={focused === 'name' ? COLORS.primary : '#ADADAD'}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Mom, Sarah"
                  placeholderTextColor="#BDBDBD"
                  value={contactName}
                  onChangeText={setContactName}
                  onFocus={() => setFocused('name')}
                  onBlur={() => setFocused(null)}
                />
              </View>
            </View>

            <View style={styles.editActions}>
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={() => setEditing(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={saveContact} activeOpacity={0.8}>
                <Text style={styles.saveBtnText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Note */}
        <View style={styles.note}>
          <Ionicons
            name="information-circle-outline"
            size={16}
            color="#3B82F6"
            style={{ marginTop: 1 }}
          />
          <Text style={styles.noteText}>
            SMS includes your name, Digital ID, and live GPS coordinates for rapid location sharing.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F6F6F6' },
  content: { paddingBottom: 40 },
  center: { flex: 1, backgroundColor: '#F6F6F6', alignItems: 'center', justifyContent: 'center' },
  loadIcon: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  loadText: { fontSize: 14, color: '#757575', fontWeight: '600' },

  header: {
    backgroundColor: '#fff',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 60 : 44,
    paddingBottom: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#EBEBEB',
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F6F6F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 17, fontWeight: '800', color: '#000' },

  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: '#F0FDF4',
    marginHorizontal: 16,
    marginTop: 16,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#D1FAE5',
  },
  bannerIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTitle: { fontSize: 14, fontWeight: '800', color: '#065F46', marginBottom: 3 },
  bannerSub: { fontSize: 13, color: '#047857', fontWeight: '500', lineHeight: 18 },

  contactCard: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: '#EBEBEB',
  },
  contactCardTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  contactAvatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactAvatarText: { color: '#fff', fontSize: 20, fontWeight: '800' },
  contactName: { fontSize: 17, fontWeight: '800', color: '#000', marginBottom: 2 },
  contactPhone: {
    fontSize: 14,
    fontWeight: '600',
    color: '#757575',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    marginBottom: 8,
  },
  activeChip: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  activeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.primary },
  activeChipText: { fontSize: 11, fontWeight: '700', color: COLORS.primary },
  editIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F6F6F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactDivider: { height: 1, backgroundColor: '#F6F6F6', marginVertical: 16 },
  contactActions: { flexDirection: 'row', gap: 8 },
  contactActionBtn: { flex: 1, alignItems: 'center', gap: 8, paddingVertical: 4 },
  contactActionIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactActionText: { fontSize: 12, fontWeight: '700', color: '#000' },

  emptyCard: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 18,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EBEBEB',
  },
  emptyIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: '#F6F6F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: '#000', marginBottom: 8 },
  emptySub: {
    fontSize: 13,
    color: '#757575',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#000',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 24,
  },
  addBtnText: { color: '#fff', fontWeight: '800', fontSize: 15 },

  editCard: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: '#EBEBEB',
  },
  editTitle: { fontSize: 17, fontWeight: '800', color: '#000', marginBottom: 18 },
  field: { marginBottom: 14 },
  fieldLabel: { fontSize: 13, fontWeight: '700', color: '#000', marginBottom: 8 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F6F6F6',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: 'transparent',
    paddingHorizontal: 14,
    height: 54,
  },
  inputRowActive: { borderColor: COLORS.primary, backgroundColor: '#fff' },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontSize: 15, color: '#000', fontWeight: '500' },
  editActions: { flexDirection: 'row', gap: 10, marginTop: 6 },
  cancelBtn: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: '#EBEBEB',
    borderRadius: 14,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: { color: '#757575', fontWeight: '700', fontSize: 15 },
  saveBtn: {
    flex: 1,
    backgroundColor: '#000',
    borderRadius: 14,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },

  note: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
    marginHorizontal: 16,
    marginTop: 16,
    backgroundColor: '#EFF6FF',
    padding: 14,
    borderRadius: 14,
  },
  noteText: { flex: 1, fontSize: 13, color: '#1E40AF', lineHeight: 19, fontWeight: '500' },
});

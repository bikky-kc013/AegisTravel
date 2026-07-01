import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Alert, ActivityIndicator, KeyboardAvoidingView, Platform,
  ScrollView, StatusBar,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { authApi, tokenManager } from '../../services/api';
import { COLORS } from '../../config/api';

type FieldKey = 'name' | 'email' | 'phone' | 'password' | 'confirmPassword';

const FORM_FIELDS: { key: FieldKey; label: string; placeholder: string; icon: React.ComponentProps<typeof Ionicons>['name']; secure?: boolean; keyboard?: any }[] = [
  { key: 'name',            label: 'Full Name',       placeholder: 'John Doe',         icon: 'person-outline' },
  { key: 'email',           label: 'Email',           placeholder: 'you@example.com',  icon: 'mail-outline',          keyboard: 'email-address' },
  { key: 'phone',           label: 'Phone',           placeholder: '+1 234 567 8900',  icon: 'call-outline',          keyboard: 'phone-pad' },
  { key: 'password',        label: 'Password',        placeholder: 'Min 8 characters', icon: 'lock-closed-outline',   secure: true },
  { key: 'confirmPassword', label: 'Confirm Password',placeholder: 'Repeat password',  icon: 'shield-outline',        secure: true },
];

export default function RegisterScreen() {
  const [form, setForm] = useState<Record<FieldKey, string>>({ name: '', email: '', phone: '', password: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState<string | null>(null);
  const [showPass, setShowPass] = useState(false);

  const set = (k: FieldKey, v: string) => setForm(p => ({ ...p, [k]: v }));

  const handleRegister = async () => {
    if (!form.name.trim() || !form.email.trim() || !form.phone.trim() || !form.password) {
      Alert.alert('Required', 'Please fill in all fields.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      Alert.alert('Mismatch', 'Passwords do not match.');
      return;
    }
    if (form.password.length < 8) {
      Alert.alert('Too short', 'Password must be at least 8 characters.');
      return;
    }
    setLoading(true);
    try {
      const response = await authApi.register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
        emergencyContact: '',
      });
      await tokenManager.setToken(response.token);
      await tokenManager.setUser(response.user);
      router.replace('/');
    } catch (error: any) {
      Alert.alert('Registration failed', error.response?.data?.message ?? 'Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

        {/* Back */}
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={20} color="#000" />
        </TouchableOpacity>

        <Text style={styles.heading}>Create account</Text>
        <Text style={styles.sub}>Join the Tourist Safety network and travel confidently.</Text>

        {FORM_FIELDS.map((field) => {
          const isPass = field.key === 'password' || field.key === 'confirmPassword';
          return (
            <View key={field.key} style={styles.field}>
              <Text style={styles.fieldLabel}>{field.label}</Text>
              <View style={[styles.inputRow, focused === field.key && styles.inputRowActive]}>
                <Ionicons
                  name={field.icon}
                  size={18}
                  color={focused === field.key ? COLORS.primary : '#ADADAD'}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder={field.placeholder}
                  placeholderTextColor="#BDBDBD"
                  value={form[field.key]}
                  onChangeText={(v) => set(field.key, v)}
                  keyboardType={field.keyboard ?? 'default'}
                  autoCapitalize={field.key === 'name' ? 'words' : 'none'}
                  secureTextEntry={isPass && !showPass}
                  onFocus={() => setFocused(field.key)}
                  onBlur={() => setFocused(null)}
                />
                {isPass && field.key === 'password' && (
                  <TouchableOpacity onPress={() => setShowPass(!showPass)} style={styles.eyeBtn}>
                    <Ionicons name={showPass ? 'eye' : 'eye-off'} size={18} color="#ADADAD" />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        })}

        <TouchableOpacity
          style={[styles.btn, loading && styles.btnDisabled]}
          onPress={handleRegister}
          disabled={loading}
          activeOpacity={0.88}
        >
          {loading
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.btnText}>Create Account</Text>}
        </TouchableOpacity>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account?  </Text>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.footerLink}>Sign in</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  scroll: { paddingHorizontal: 24, paddingTop: Platform.OS === 'ios' ? 60 : 44, paddingBottom: 40 },

  backBtn: {
    width: 44, height: 44, borderRadius: 12,
    backgroundColor: '#F6F6F6', alignItems: 'center', justifyContent: 'center', marginBottom: 32,
  },

  heading: { fontSize: 30, fontWeight: '900', color: '#000', letterSpacing: -0.5, marginBottom: 8 },
  sub: { fontSize: 15, color: '#757575', fontWeight: '500', marginBottom: 32, lineHeight: 22 },

  field: { marginBottom: 16 },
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
  inputRowActive: { borderColor: '#10B981', backgroundColor: '#fff' },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontSize: 15, color: '#000', fontWeight: '500' },
  eyeBtn: { padding: 4 },

  btn: {
    backgroundColor: '#000',
    borderRadius: 14,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  btnDisabled: { backgroundColor: '#ADADAD' },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '800' },

  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 28 },
  footerText: { fontSize: 14, color: '#757575' },
  footerLink: { fontSize: 14, color: COLORS.primary, fontWeight: '800' },
});

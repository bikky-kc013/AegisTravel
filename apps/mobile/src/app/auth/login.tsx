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

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState<string | null>(null);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Required', 'Please fill in all fields.');
      return;
    }
    setLoading(true);
    try {
      const response = await authApi.login({ email: email.trim(), password });
      await tokenManager.setToken(response.token);
      await tokenManager.setUser(response.user);
      router.replace('/');
    } catch (error: any) {
      Alert.alert('Sign in failed', error.response?.data?.message ?? 'Check your credentials and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

        {/* Brand */}
        <View style={styles.brand}>
          <View style={styles.logoBox}>
            <Ionicons name="shield-checkmark" size={32} color="#10B981" />
          </View>
          <Text style={styles.brandName}>Tourist Safety</Text>
          <Text style={styles.brandTagline}>Secure travel, anywhere in the world.</Text>
        </View>

        {/* Form */}
        <Text style={styles.formHeading}>Sign in</Text>

        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Email</Text>
          <View style={[styles.inputRow, focused === 'email' && styles.inputRowActive]}>
            <Ionicons name="mail-outline" size={18} color={focused === 'email' ? COLORS.primary : '#ADADAD'} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="you@example.com"
              placeholderTextColor="#BDBDBD"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              onFocus={() => setFocused('email')}
              onBlur={() => setFocused(null)}
            />
          </View>
        </View>

        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Password</Text>
          <View style={[styles.inputRow, focused === 'pass' && styles.inputRowActive]}>
            <Ionicons name="lock-closed-outline" size={18} color={focused === 'pass' ? COLORS.primary : '#ADADAD'} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="Your password"
              placeholderTextColor="#BDBDBD"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPass}
              autoCapitalize="none"
              onFocus={() => setFocused('pass')}
              onBlur={() => setFocused(null)}
            />
            <TouchableOpacity onPress={() => setShowPass(!showPass)} style={styles.eyeBtn}>
              <Ionicons name={showPass ? 'eye' : 'eye-off'} size={18} color="#ADADAD" />
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.btn, loading && styles.btnDisabled]}
          onPress={handleLogin}
          disabled={loading}
          activeOpacity={0.88}
        >
          {loading
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.btnText}>Sign In</Text>}
        </TouchableOpacity>

        <View style={styles.divider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>New here?</Text>
          <View style={styles.dividerLine} />
        </View>

        <TouchableOpacity style={styles.outlineBtn} onPress={() => router.push('/auth/register')} activeOpacity={0.88}>
          <Text style={styles.outlineBtnText}>Create an account</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fff' },
  scroll: { paddingHorizontal: 24, paddingTop: Platform.OS === 'ios' ? 80 : 60, paddingBottom: 40 },

  brand: { alignItems: 'center', marginBottom: 52 },
  logoBox: {
    width: 68, height: 68, borderRadius: 18,
    backgroundColor: '#F0FDF4', alignItems: 'center', justifyContent: 'center', marginBottom: 16,
  },
  brandName: { fontSize: 26, fontWeight: '900', color: '#000', letterSpacing: -0.5 },
  brandTagline: { fontSize: 14, color: '#757575', marginTop: 4, fontWeight: '500' },

  formHeading: { fontSize: 28, fontWeight: '800', color: '#000', letterSpacing: -0.5, marginBottom: 28 },

  field: { marginBottom: 18 },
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
    marginTop: 8,
  },
  btnDisabled: { backgroundColor: '#ADADAD' },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '800' },

  divider: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 28 },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#EBEBEB' },
  dividerText: { fontSize: 13, color: '#757575', fontWeight: '500' },

  outlineBtn: {
    borderWidth: 1.5,
    borderColor: '#EBEBEB',
    borderRadius: 14,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineBtnText: { color: '#000', fontSize: 16, fontWeight: '700' },
});

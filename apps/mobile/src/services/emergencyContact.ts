import { Linking, Alert, Platform } from 'react-native';

export const emergencyContactService = {
  async sendSMS(phone: string, message: string): Promise<boolean> {
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10) {
      Alert.alert('Invalid Phone', 'Please enter a valid phone number');
      return false;
    }

    const smsUrl =
      Platform.OS === 'android'
        ? `sms:${digits}?body=${encodeURIComponent(message)}`
        : `sms:${digits}&body=${encodeURIComponent(message)}`;

    try {
      const supported = await Linking.canOpenURL(smsUrl);
      if (supported) {
        await Linking.openURL(smsUrl);
        return true;
      }
      Alert.alert('SMS Not Available', 'SMS is not available on this device');
      return false;
    } catch {
      Alert.alert('Error', 'Failed to send SMS');
      return false;
    }
  },

  async callEmergencyContact(phone: string): Promise<void> {
    const digits = phone.replace(/\D/g, '');
    if (!digits) return;

    try {
      await Linking.openURL(`tel:${digits}`);
    } catch {
      Alert.alert('Error', 'Failed to initiate call');
    }
  },

  showEmergencyContactDialog(
    phone: string,
    data?: { name: string; digitalId: string; location?: string; message?: string },
  ) {
    const smsBody = data
      ? `EMERGENCY - ${data.name} (ID: ${data.digitalId}) needs help! Location: ${data.location || 'Unknown'}. ${data.message || ''}`
      : '';

    Alert.alert('Emergency Contact', 'Choose action:', [
      { text: 'Call', onPress: () => this.callEmergencyContact(phone) },
      {
        text: data ? 'Send SMS Alert' : 'Cancel',
        onPress: () => data && this.sendSMS(phone, smsBody),
      },
      { text: 'Dismiss', style: 'cancel' },
    ]);
  },

  buildEmergencyMessage(
    name: string,
    digitalId: string,
    lat?: number,
    lng?: number,
    msg?: string,
  ): string {
    const mapLink = lat && lng ? `https://maps.google.com/maps?q=${lat},${lng}` : '';
    return [
      `🚨 EMERGENCY ALERT - ${name}`,
      `ID: ${digitalId}`,
      mapLink ? `📍 Location: ${mapLink}` : '',
      msg ? `📝 ${msg}` : '',
      `⏰ ${new Date().toLocaleString()}`,
      '',
      'Sent via Tourist Safety Application - Smart Tourist Safety System',
    ]
      .filter(Boolean)
      .join('\n');
  },
};

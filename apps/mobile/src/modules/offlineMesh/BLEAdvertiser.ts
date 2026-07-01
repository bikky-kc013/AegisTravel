import { Platform } from 'react-native';
import { MESH_SERVICE_UUID } from './MeshMessage';

export interface AdvertisementData {
  deviceId: string;
  userId: string;
  appVersion: string;
}

let NativeAdvertiserAvailable = false;

const RNBLEAdvertiser = require('react-native-ble-advertiser');
if (RNBLEAdvertiser) NativeAdvertiserAvailable = true;

const NativeAdvertiser = {
  async startAdvertising(serviceUuid: string, serviceData: string): Promise<void> {
    if (Platform.OS !== 'android') return;
    try {
      const RNBLEAdvertiser = require('react-native-ble-advertiser');
      await RNBLEAdvertiser.startAdvertising(serviceUuid, serviceData);
    } catch {
      throw new Error('BLE advertising not available');
    }
  },

  async stopAdvertising(): Promise<void> {
    if (Platform.OS !== 'android') return;
    const RNBLEAdvertiser = require('react-native-ble-advertiser');
    await RNBLEAdvertiser.stopAdvertising();
  },
};

export class BLEAdvertiser {
  private isAdvertising = false;
  private currentData: AdvertisementData | null = null;

  async start(data: AdvertisementData): Promise<void> {
    if (this.isAdvertising) return;
    if (!NativeAdvertiserAvailable) {
      console.log('[Mesh-BLE] Advertising requires development build');
      this.currentData = data;
      return;
    }

    try {
      this.currentData = data;
      const payload = JSON.stringify({
        d: data.deviceId,
        u: data.userId,
        v: data.appVersion,
      });

      await NativeAdvertiser.startAdvertising(MESH_SERVICE_UUID, toBase64(payload));
      this.isAdvertising = true;
    } catch (error) {
      console.warn('[Mesh-BLE] Failed to start advertising:', error);
      this.isAdvertising = false;
    }
  }

  async stop(): Promise<void> {
    if (!this.isAdvertising) return;

    try {
      if (NativeAdvertiserAvailable) {
        await NativeAdvertiser.stopAdvertising();
      }
      this.isAdvertising = false;
      this.currentData = null;
    } catch (error) {
      console.warn('[Mesh-BLE] Failed to stop advertising:', error);
    }
  }

  getIsAdvertising(): boolean {
    return this.isAdvertising;
  }

  getCurrentData(): AdvertisementData | null {
    return this.currentData;
  }

  isAvailable(): boolean {
    return NativeAdvertiserAvailable;
  }

  async updateUserId(userId: string): Promise<void> {
    if (this.currentData) {
      this.currentData.userId = userId;
      if (this.isAdvertising) {
        await this.stop();
        await this.start(this.currentData);
      }
    }
  }
}

function toBase64(str: string): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
  let output = '';
  const bytes: number[] = [];
  for (let i = 0; i < str.length; i++) {
    bytes.push(str.charCodeAt(i));
  }
  for (let i = 0; i < bytes.length; i += 3) {
    const b1 = bytes[i];
    const b2 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b3 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    output += chars.charAt(b1 >> 2);
    output += chars.charAt(((b1 & 3) << 4) | (b2 >> 4));
    output += i + 1 < bytes.length ? chars.charAt(((b2 & 15) << 2) | (b3 >> 6)) : '=';
    output += i + 2 < bytes.length ? chars.charAt(b3 & 63) : '=';
  }
  return output;
}

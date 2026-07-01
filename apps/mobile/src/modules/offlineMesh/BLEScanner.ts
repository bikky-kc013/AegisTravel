import { MESH_SERVICE_UUID, MESH_MESSAGE_CHAR_UUID, NearbyDevice } from './MeshMessage';

let BlePlx: any = null;
let BleManager: any = null;

try {
  BlePlx = require('react-native-ble-plx');
  BleManager = BlePlx.BleManager;
} catch {
  console.log('[Mesh-BLE] react-native-ble-plx not available');
}

export type ScanCallback = (devices: NearbyDevice[]) => void;
export type MessageReceivedCallback = (deviceId: string, data: string) => void;

export class BLEScanner {
  private manager: any = null;
  private isScanning = false;
  private discoveredDevices: Map<string, NearbyDevice> = new Map();
  private onDevicesFound: ScanCallback | null = null;
  private onMessageReceived: MessageReceivedCallback | null = null;
  private scanTimeout: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    if (BleManager) {
      try {
        this.manager = new BleManager();
      } catch {
        console.warn('[Mesh-BLE] Failed to create BleManager');
      }
    }
  }

  setOnDevicesFound(callback: ScanCallback): void {
    this.onDevicesFound = callback;
  }

  setOnMessageReceived(callback: MessageReceivedCallback): void {
    this.onMessageReceived = callback;
  }

  async startScan(durationMs: number = 15000): Promise<NearbyDevice[]> {
    if (this.isScanning || !this.manager) return [];

    this.isScanning = true;
    this.discoveredDevices.clear();

    return new Promise((resolve) => {
      try {
        this.manager.startDeviceScan(
          [MESH_SERVICE_UUID],
          { allowDuplicates: false },
          (error: any, scannedDevice: any) => {
            if (error) {
              console.warn('[Mesh-BLE] Scan error:', error.message);
              this.stopScan();
              resolve([]);
              return;
            }

            if (scannedDevice && scannedDevice.serviceUUIDs?.includes(MESH_SERVICE_UUID)) {
              this.addDevice(scannedDevice);
            }
          },
        );
      } catch {
        this.isScanning = false;
        resolve([]);
        return;
      }

      this.scanTimeout = setTimeout(() => {
        this.stopScan();
        const devices = Array.from(this.discoveredDevices.values());
        this.onDevicesFound?.(devices);
        resolve(devices);
      }, durationMs);
    });
  }

  stopScan(): void {
    if (!this.isScanning || !this.manager) return;
    this.manager.stopDeviceScan();
    this.isScanning = false;

    if (this.scanTimeout) {
      clearTimeout(this.scanTimeout);
      this.scanTimeout = null;
    }
  }

  async connectAndExchange(deviceId: string, messages: string[]): Promise<string[]> {
    if (!this.manager) return [];

    const receivedMessages: string[] = [];
    let device: any = null;

    try {
      device = await this.manager.connectToDevice(deviceId, { timeout: 10000 });
      await device.discoverAllServicesAndCharacteristics();

      for (const msg of messages) {
        try {
          const base64Msg = stringToBase64(msg);
          await device.writeCharacteristicWithResponseForService(
            MESH_SERVICE_UUID,
            MESH_MESSAGE_CHAR_UUID,
            base64Msg,
          );
        } catch (writeError) {
          console.warn('[Mesh-BLE] Failed to write message:', writeError);
        }
      }

      try {
        const characteristic = await device.readCharacteristic(
          MESH_SERVICE_UUID,
          MESH_MESSAGE_CHAR_UUID,
        );
        if (characteristic.value) {
          const decoded = base64ToString(characteristic.value);
          receivedMessages.push(decoded);
        }
      } catch {}
    } catch (error) {
      console.warn('[Mesh-BLE] Connection/exchange failed:', error);
    } finally {
      if (device) {
        try {
          await device.cancelConnection();
        } catch {}
      }
    }

    return receivedMessages;
  }

  getDiscoveredDevices(): NearbyDevice[] {
    return Array.from(this.discoveredDevices.values());
  }

  getIsScanning(): boolean {
    return this.isScanning;
  }

  isAvailable(): boolean {
    return !!this.manager;
  }

  private addDevice(scannedDevice: any): void {
    const deviceId = scannedDevice.id;
    const data = parseManufacturerData(scannedDevice);

    const nearby: NearbyDevice = {
      deviceId,
      userId: data?.userId || 'unknown',
      appVersion: data?.appVersion || '1.0.0',
      rssi: scannedDevice.rssi || -100,
      lastSeen: Date.now(),
    };

    this.discoveredDevices.set(deviceId, nearby);
  }
}

function parseManufacturerData(device: any): { userId: string; appVersion: string } | null {
  try {
    if (device.serviceData && device.serviceData[MESH_SERVICE_UUID]) {
      const raw = device.serviceData[MESH_SERVICE_UUID];
      if (typeof raw === 'string') {
        const decoded = base64ToString(raw);
        const parsed = JSON.parse(decoded);
        return {
          userId: parsed.u || 'unknown',
          appVersion: parsed.v || '1.0.0',
        };
      }
    }
  } catch {}
  return null;
}

function stringToBase64(str: string): string {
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

function base64ToString(base64: string): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
  let output = '';
  const bytes: number[] = [];
  for (let i = 0; i < base64.length; i++) {
    const c = base64.charAt(i);
    if (c === '=') break;
    const idx = chars.indexOf(c);
    if (idx === -1) continue;
    bytes.push(idx);
  }
  for (let i = 0; i < bytes.length; i += 4) {
    const b1 = bytes[i];
    const b2 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b3 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const b4 = i + 3 < bytes.length ? bytes[i + 3] : 0;
    output += String.fromCharCode((b1 << 2) | (b2 >> 4));
    if (i + 2 < bytes.length) output += String.fromCharCode(((b2 & 15) << 4) | (b3 >> 2));
    if (i + 3 < bytes.length) output += String.fromCharCode(((b3 & 3) << 6) | b4);
  }
  return output;
}

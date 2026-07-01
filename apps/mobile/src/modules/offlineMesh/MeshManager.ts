import { Platform, PermissionsAndroid } from 'react-native';
import {
  MeshConfig,
  NearbyDevice,
  MeshMessage,
  DEFAULT_MESH_CONFIG,
  createMeshMessage,
  MeshMessageType,
} from './MeshMessage';
import { BLEScanner } from './BLEScanner';
import { BLEAdvertiser } from './BLEAdvertiser';
import { MeshSync, SyncEvent } from './MeshSync';
import { BackgroundMeshService } from './BackgroundMeshService';
import * as MeshDatabase from './MeshDatabase';
import * as MeshStorage from './MeshStorage';

export type MeshMode = 'ONLINE' | 'OFFLINE' | 'MESH';
export type MeshStatusCallback = (status: MeshStatus) => void;

export interface MeshStatus {
  enabled: boolean;
  mode: MeshMode;
  isScanning: boolean;
  isAdvertising: boolean;
  lastScan: number | null;
  nearbyDevices: number;
  pendingMessages: number;
  pendingSOS: number;
  totalRelayed: number;
  isInternetAvailable: boolean;
  bluetoothEnabled: boolean;
}

export class MeshManager {
  private scanner: BLEScanner;
  private advertiser: BLEAdvertiser;
  private sync: MeshSync;
  private config: MeshConfig = DEFAULT_MESH_CONFIG;

  private deviceId: string = '';
  private userId: string = '';
  private appVersion: string = '2.0.0';

  private isRunning = false;
  private isForeground = true;
  private isInternetAvailable = true;
  private isBluetoothEnabled = false;
  private lastScanTime: number | null = null;
  private syncTimer: ReturnType<typeof setInterval> | null = null;
  private locationTimer: ReturnType<typeof setInterval> | null = null;
  private lastLatitude = 0;
  private lastLongitude = 0;
  private totalRelayed = 0;

  private statusListeners: Set<MeshStatusCallback> = new Set();

  private syncEvents: SyncEvent[] = [];
  private readonly MAX_SYNC_EVENTS = 100;

  constructor() {
    this.scanner = new BLEScanner();
    this.advertiser = new BLEAdvertiser();
    this.sync = new MeshSync(
      this.scanner,
      this.advertiser,
      this.deviceId,
      this.userId,
      this.appVersion,
    );
  }

  async initialize(userId: string): Promise<void> {
    this.userId = userId;
    this.deviceId = await this.getOrCreateDeviceId();
    this.config = await MeshStorage.loadMeshConfig();

    this.sync = new MeshSync(
      this.scanner,
      this.advertiser,
      this.deviceId,
      this.userId,
      this.appVersion,
    );
    this.sync.setOnEvent((event) => this.handleSyncEvent(event));

    BackgroundMeshService.registerMeshManager(this);
  }

  async start(): Promise<void> {
    if (this.isRunning) return;

    const bleEnabled = await this.checkBluetooth();
    if (!bleEnabled) {
      console.warn('[Mesh] Bluetooth not enabled');
      return;
    }

    this.isRunning = true;
    this.config = await MeshStorage.loadMeshConfig();

    if (!this.config.enabled) return;

    if (this.config.advertiseEnabled) {
      await this.advertiser.start({
        deviceId: this.deviceId,
        userId: this.userId,
        appVersion: this.appVersion,
      });
    }

    if (this.isForeground) {
      this.startForegroundSync();
    }

    await BackgroundMeshService.start();
    this.startLocationUpdates();

    this.emitStatus();
  }

  async stop(): Promise<void> {
    this.isRunning = false;

    this.stopForegroundSync();
    this.stopLocationUpdates();
    this.scanner.stopScan();
    await this.advertiser.stop();
    await BackgroundMeshService.stop();

    this.emitStatus();
  }

  async setEnabled(enabled: boolean): Promise<void> {
    this.config.enabled = enabled;
    await MeshStorage.saveMeshConfig(this.config);

    if (enabled) {
      await this.start();
    } else {
      await this.stop();
    }

    this.emitStatus();
  }

  async setSyncInterval(intervalMs: number): Promise<void> {
    this.config.syncInterval = intervalMs;
    await MeshStorage.saveMeshConfig(this.config);

    if (this.isRunning) {
      this.stopForegroundSync();
      this.startForegroundSync();
      await BackgroundMeshService.updateInterval(intervalMs);
    }

    this.emitStatus();
  }

  async setScanDuration(durationMs: number): Promise<void> {
    this.config.scanDuration = durationMs;
    await MeshStorage.saveMeshConfig(this.config);
    this.emitStatus();
  }

  setForeground(foreground: boolean): void {
    this.isForeground = foreground;

    if (this.isRunning && this.config.enabled) {
      if (foreground) {
        this.startForegroundSync();
      } else {
        this.stopForegroundSync();
      }
    }
  }

  setInternetAvailable(available: boolean): void {
    this.isInternetAvailable = available;
    this.emitStatus();
  }

  setBluetoothEnabled(enabled: boolean): void {
    this.isBluetoothEnabled = enabled;
    this.emitStatus();
  }

  async sendSOS(
    latitude: number,
    longitude: number,
    alertType: string,
    message?: string,
  ): Promise<MeshMessage> {
    const sosMsg = await this.sync.createSOSMessage(latitude, longitude, alertType, message);

    if (this.config.enabled && this.isRunning && !this.isInternetAvailable) {
      if (this.isForeground) {
        await this.sync.performSync(this.config.scanDuration);
      }
    }

    this.emitStatus();
    return sosMsg;
  }

  async updateLocation(latitude: number, longitude: number): Promise<void> {
    if (!this.config.enabled || !this.isRunning) return;
    if (this.isInternetAvailable) return;

    this.lastLatitude = latitude;
    this.lastLongitude = longitude;

    await this.sync.storeLocation(latitude, longitude);
  }

  async performBackgroundSync(): Promise<void> {
    if (!this.config.enabled || !this.isRunning || this.isInternetAvailable) return;
    if (this.scanner.getIsScanning()) return;

    this.lastScanTime = Date.now();
    await this.sync.performSync(this.config.scanDuration);
    this.emitStatus();
  }

  async syncNow(): Promise<void> {
    if (!this.config.enabled || !this.isRunning) return;
    if (!this.isInternetAvailable) {
      this.lastScanTime = Date.now();
      await this.sync.performSync(this.config.scanDuration);
      this.emitStatus();
    }
  }

  async getPendingMessages(): Promise<MeshMessage[]> {
    return MeshDatabase.getUnforwardedMessages();
  }

  async getPendingAlerts(): Promise<any[]> {
    return MeshDatabase.getPendingAlerts();
  }

  async getStats(): Promise<{
    totalMessages: number;
    pendingForward: number;
    pendingSync: number;
  }> {
    return MeshDatabase.getStats();
  }

  async getRecentEvents(): Promise<SyncEvent[]> {
    return [...this.syncEvents];
  }

  getConfig(): MeshConfig {
    return { ...this.config };
  }

  getStatus(): MeshStatus {
    const modes: MeshMode[] = ['ONLINE', 'OFFLINE', 'MESH'];
    const mode: MeshMode = this.isInternetAvailable
      ? 'ONLINE'
      : this.config.enabled
        ? 'MESH'
        : 'OFFLINE';

    return {
      enabled: this.config.enabled,
      mode,
      isScanning: this.scanner.getIsScanning(),
      isAdvertising: this.advertiser.getIsAdvertising(),
      lastScan: this.lastScanTime,
      nearbyDevices: this.scanner.getDiscoveredDevices().length,
      pendingMessages: 0,
      pendingSOS: 0,
      totalRelayed: this.totalRelayed,
      isInternetAvailable: this.isInternetAvailable,
      bluetoothEnabled: this.isBluetoothEnabled,
    };
  }

  onStatusChange(callback: MeshStatusCallback): () => void {
    this.statusListeners.add(callback);
    return () => this.statusListeners.delete(callback);
  }

  async destroy(): Promise<void> {
    await this.stop();
    BackgroundMeshService.unregisterMeshManager();
    this.statusListeners.clear();
  }

  private startForegroundSync(): void {
    this.stopForegroundSync();
    this.syncTimer = setInterval(async () => {
      if (!this.isInternetAvailable && this.config.enabled) {
        await this.sync.performSync(this.config.scanDuration);
        this.emitStatus();
      }
    }, this.config.syncInterval);
  }

  private stopForegroundSync(): void {
    if (this.syncTimer) {
      clearInterval(this.syncTimer);
      this.syncTimer = null;
    }
  }

  private startLocationUpdates(): void {
    this.stopLocationUpdates();
    this.locationTimer = setInterval(
      async () => {
        if (!this.isInternetAvailable && this.lastLatitude !== 0) {
          await this.sync.storeLocation(this.lastLatitude, this.lastLongitude);
        }
      },
      5 * 60 * 1000,
    );
  }

  private stopLocationUpdates(): void {
    if (this.locationTimer) {
      clearInterval(this.locationTimer);
      this.locationTimer = null;
    }
  }

  private async handleSyncEvent(event: SyncEvent): Promise<void> {
    this.syncEvents.unshift(event);
    if (this.syncEvents.length > this.MAX_SYNC_EVENTS) {
      this.syncEvents.pop();
    }

    if (event.type === 'message_forwarded') {
      this.totalRelayed++;
      this.emitStatus();
    }

    if (event.type === 'message_received') {
      this.emitStatus();
    }
  }

  private async checkBluetooth(): Promise<boolean> {
    if (Platform.OS !== 'android') return false;
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      );
      const available = this.scanner.isAvailable();
      this.isBluetoothEnabled = available;
      return available;
    } catch {
      return false;
    }
  }

  private async getOrCreateDeviceId(): Promise<string> {
    const existing = await MeshStorage.getDeviceId();
    if (existing) return existing;

    const id = 'mesh-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    await MeshStorage.saveDeviceId(id);
    return id;
  }

  private emitStatus(): void {
    const status = this.getStatus();
    this.statusListeners.forEach((cb) => cb(status));
  }

  async getNearbyDevices(): Promise<NearbyDevice[]> {
    return this.scanner.getDiscoveredDevices();
  }

  async cleanupOldData(): Promise<void> {
    await MeshDatabase.deleteOldMessages();
  }
}

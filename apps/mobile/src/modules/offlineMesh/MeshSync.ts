import {
  MeshMessage,
  NearbyDevice,
  createMeshMessage,
  MeshMessageType,
  canForward,
  decreaseTTL,
  isExpired,
} from './MeshMessage';
import * as MeshDatabase from './MeshDatabase';
import { BLEScanner } from './BLEScanner';
import { BLEAdvertiser } from './BLEAdvertiser';

export type SyncEventCallback = (event: SyncEvent) => void;

export interface SyncEvent {
  type:
    | 'scan_start'
    | 'scan_end'
    | 'device_found'
    | 'exchange_start'
    | 'exchange_end'
    | 'message_received'
    | 'message_forwarded'
    | 'error';
  data?: unknown;
  timestamp: number;
}

export class MeshSync {
  private scanner: BLEScanner;
  private advertiser: BLEAdvertiser;
  private deviceId: string;
  private userId: string;
  private appVersion: string;
  private onEvent: SyncEventCallback | null = null;

  constructor(
    scanner: BLEScanner,
    advertiser: BLEAdvertiser,
    deviceId: string,
    userId: string,
    appVersion: string,
  ) {
    this.scanner = scanner;
    this.advertiser = advertiser;
    this.deviceId = deviceId;
    this.userId = userId;
    this.appVersion = appVersion;
  }

  setOnEvent(callback: SyncEventCallback): void {
    this.onEvent = callback;
  }

  async performSync(scanDurationMs: number): Promise<void> {
    this.emitEvent('scan_start');

    const nearbyDevices = await this.scanner.startScan(scanDurationMs);

    this.emitEvent('scan_end', { count: nearbyDevices.length });

    if (nearbyDevices.length === 0) return;

    for (const nearby of nearbyDevices) {
      this.emitEvent('device_found', { deviceId: nearby.deviceId, rssi: nearby.rssi });
      await this.exchangeWithDevice(nearby);
    }
  }

  private async exchangeWithDevice(nearby: NearbyDevice): Promise<void> {
    this.emitEvent('exchange_start', { deviceId: nearby.deviceId });

    try {
      const unforwardedMessages = await MeshDatabase.getUnforwardedMessages();
      const localLocation = await this.getLastKnownLocation();

      const outboundMessages: string[] = [];

      if (localLocation) {
        const locationMsg = createMeshMessage(this.userId, MeshMessageType.LOCATION, {
          latitude: localLocation.lat,
          longitude: localLocation.lng,
        });
        outboundMessages.push(JSON.stringify(locationMsg));
      }

      for (const msg of unforwardedMessages) {
        outboundMessages.push(JSON.stringify(msg));
      }

      const receivedRaw = await this.scanner.connectAndExchange(nearby.deviceId, outboundMessages);

      for (const raw of receivedRaw) {
        await this.processReceivedMessage(raw, nearby.deviceId);
      }

      for (const msg of unforwardedMessages) {
        await MeshDatabase.markForwarded(msg.id);
        this.emitEvent('message_forwarded', { messageId: msg.id });
      }
    } catch (error) {
      this.emitEvent('error', { deviceId: nearby.deviceId, error });
    }

    this.emitEvent('exchange_end', { deviceId: nearby.deviceId });
  }

  private async processReceivedMessage(raw: string, fromDeviceId: string): Promise<void> {
    try {
      const message: MeshMessage = JSON.parse(raw);

      if (!message.id || !message.senderId || !message.type) return;

      const alreadySeen = await MeshDatabase.isSeen(message.id, this.deviceId);
      if (alreadySeen) return;

      await MeshDatabase.markSeen(message.id, this.deviceId);

      if (isExpired(message)) return;

      const existing = await MeshDatabase.messageExists(message.id);
      if (existing) return;

      const stored = decreaseTTL(message);
      await MeshDatabase.saveMessage(stored);

      this.emitEvent('message_received', {
        messageId: stored.id,
        type: stored.type,
        senderId: stored.senderId,
      });

      if (stored.type === MeshMessageType.SOS) {
        await this.handleReceivedSOS(stored);
      }
    } catch (error) {
      console.warn('[Mesh-Sync] Failed to process message:', error);
    }
  }

  private async handleReceivedSOS(message: MeshMessage): Promise<void> {
    if (message.payload.alertType && message.payload.latitude && message.payload.longitude) {
      await MeshDatabase.savePendingAlert(
        message.id,
        message.payload.alertType,
        message.payload.latitude,
        message.payload.longitude,
        message.payload.text,
      );
    }
  }

  private async getLastKnownLocation(): Promise<{ lat: number; lng: number } | null> {
    try {
      const raw = await MeshDatabase.getConfig('last_location');
      if (raw) return JSON.parse(raw);
    } catch {
      // No location available
    }
    return null;
  }

  async storeLocation(latitude: number, longitude: number): Promise<void> {
    await MeshDatabase.saveConfig(
      'last_location',
      JSON.stringify({ lat: latitude, lng: longitude }),
    );

    const locationMsg = createMeshMessage(this.userId, MeshMessageType.LOCATION, {
      latitude,
      longitude,
    });
    await MeshDatabase.saveMessage(locationMsg);
  }

  async createSOSMessage(
    latitude: number,
    longitude: number,
    alertType: string,
    message?: string,
  ): Promise<MeshMessage> {
    const sosMsg = createMeshMessage(
      this.userId,
      MeshMessageType.SOS,
      {
        latitude,
        longitude,
        text: message || 'EMERGENCY SOS',
        alertType,
      },
      15,
    );

    await MeshDatabase.saveMessage(sosMsg);
    await MeshDatabase.savePendingAlert(sosMsg.id, alertType, latitude, longitude, message);

    return sosMsg;
  }

  async getMessagesForSync(): Promise<MeshMessage[]> {
    return MeshDatabase.getUnforwardedMessages();
  }

  private emitEvent(type: SyncEvent['type'], data?: unknown): void {
    this.onEvent?.({ type, data, timestamp: Date.now() });
  }
}

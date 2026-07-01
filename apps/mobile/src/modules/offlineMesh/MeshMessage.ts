export enum MeshMessageType {
  SOS = 'SOS',
  LOCATION = 'LOCATION',
  MESSAGE = 'MESSAGE',
  ACK = 'ACK',
}

export interface MeshPayload {
  latitude?: number;
  longitude?: number;
  text?: string;
  alertType?: string;
}

export interface MeshMessage {
  id: string;
  senderId: string;
  type: MeshMessageType;
  payload: MeshPayload;
  createdAt: number;
  ttl: number;
  hopCount: number;
  forwarded: boolean;
  signature?: string;
}

export interface SeenMessage {
  messageId: string;
  deviceId: string;
  receivedAt: number;
}

export interface NearbyDevice {
  deviceId: string;
  userId: string;
  appVersion: string;
  rssi: number;
  lastSeen: number;
}

export interface MeshConfig {
  enabled: boolean;
  syncInterval: number;
  scanDuration: number;
  advertiseEnabled: boolean;
}

export function createMeshMessage(
  senderId: string,
  type: MeshMessageType,
  payload: MeshPayload,
  ttl: number = 10,
): MeshMessage {
  return {
    id: generateUUID(),
    senderId,
    type,
    payload,
    createdAt: Date.now(),
    ttl,
    hopCount: 0,
    forwarded: false,
  };
}

export function isExpired(message: MeshMessage): boolean {
  return message.ttl <= 0;
}

export function canForward(message: MeshMessage): boolean {
  return message.ttl > 0 && !message.forwarded && message.hopCount < 20;
}

export function decreaseTTL(message: MeshMessage): MeshMessage {
  return { ...message, ttl: message.ttl - 1, hopCount: message.hopCount + 1, forwarded: false };
}

function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export const DEFAULT_MESH_CONFIG: MeshConfig = {
  enabled: false,
  syncInterval: 60000,
  scanDuration: 15000,
  advertiseEnabled: true,
};

export const MESH_SERVICE_UUID = 'a3e6b8c0-1d4e-4f5a-9b2c-3d8e7f6a5b4c';
export const MESH_DISCOVERY_CHAR_UUID = 'b4e6b8c0-1d4e-4f5a-9b2c-3d8e7f6a5b4d';
export const MESH_MESSAGE_CHAR_UUID = 'c4e6b8c0-1d4e-4f5a-9b2c-3d8e7f6a5b4e';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { MeshConfig, DEFAULT_MESH_CONFIG } from './MeshMessage';

const KEYS = {
  MESH_CONFIG: '@mesh_config',
  LAST_SCAN: '@mesh_last_scan',
  NEARBY_DEVICES: '@mesh_nearby_devices',
  USER_ID: '@mesh_user_id',
  DEVICE_ID: '@mesh_device_id',
};

export async function saveMeshConfig(config: MeshConfig): Promise<void> {
  await AsyncStorage.setItem(KEYS.MESH_CONFIG, JSON.stringify(config));
}

export async function loadMeshConfig(): Promise<MeshConfig> {
  const raw = await AsyncStorage.getItem(KEYS.MESH_CONFIG);
  if (!raw) return DEFAULT_MESH_CONFIG;
  return { ...DEFAULT_MESH_CONFIG, ...JSON.parse(raw) };
}

export async function saveLastScan(timestamp: number): Promise<void> {
  await AsyncStorage.setItem(KEYS.LAST_SCAN, String(timestamp));
}

export async function getLastScan(): Promise<number | null> {
  const raw = await AsyncStorage.getItem(KEYS.LAST_SCAN);
  return raw ? parseInt(raw, 10) : null;
}

export async function saveUserId(userId: string): Promise<void> {
  await AsyncStorage.setItem(KEYS.USER_ID, userId);
}

export async function getUserId(): Promise<string | null> {
  return AsyncStorage.getItem(KEYS.USER_ID);
}

export async function saveDeviceId(deviceId: string): Promise<void> {
  await AsyncStorage.setItem(KEYS.DEVICE_ID, deviceId);
}

export async function getDeviceId(): Promise<string | null> {
  return AsyncStorage.getItem(KEYS.DEVICE_ID);
}

export async function clearAllMeshData(): Promise<void> {
  const keys = Object.values(KEYS);
  await AsyncStorage.multiRemove(keys);
}

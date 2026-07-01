import { useState, useEffect, useCallback, useRef } from 'react';
import { MeshManager, MeshStatus, MeshMode } from './MeshManager';
import { MeshMessage, NearbyDevice, MeshConfig } from './MeshMessage';
import { SyncEvent } from './MeshSync';
import { NetworkMonitor } from './utils/NetworkMonitor';

export interface UseMeshReturn {
  status: MeshStatus;
  config: MeshConfig;
  start: () => Promise<void>;
  stop: () => Promise<void>;
  setEnabled: (enabled: boolean) => Promise<void>;
  sendSOS: (
    latitude: number,
    longitude: number,
    alertType: string,
    message?: string,
  ) => Promise<void>;
  sendLocation: (latitude: number, longitude: number) => Promise<void>;
  getPendingMessages: () => Promise<MeshMessage[]>;
  getPendingAlerts: () => Promise<any[]>;
  syncNow: () => Promise<void>;
  getStats: () => Promise<{ totalMessages: number; pendingForward: number; pendingSync: number }>;
  getRecentEvents: () => Promise<SyncEvent[]>;
  getNearbyDevices: () => Promise<NearbyDevice[]>;
  setSyncInterval: (ms: number) => Promise<void>;
  setScanDuration: (ms: number) => Promise<void>;
}

let globalMeshManager: MeshManager | null = null;

export function getMeshManager(): MeshManager | null {
  return globalMeshManager;
}

export function setMeshManager(manager: MeshManager): void {
  globalMeshManager = manager;
}

export function useMesh(): UseMeshReturn {
  const [status, setStatus] = useState<MeshStatus>({
    enabled: false,
    mode: 'ONLINE' as MeshMode,
    isScanning: false,
    isAdvertising: false,
    lastScan: null,
    nearbyDevices: 0,
    pendingMessages: 0,
    pendingSOS: 0,
    totalRelayed: 0,
    isInternetAvailable: true,
    bluetoothEnabled: false,
  });

  const [config, setConfig] = useState<MeshConfig>({
    enabled: false,
    syncInterval: 60000,
    scanDuration: 15000,
    advertiseEnabled: true,
  });

  const managerRef = useRef<MeshManager | null>(null);

  useEffect(() => {
    const manager = globalMeshManager;
    if (!manager) return;

    managerRef.current = manager;

    const unsubStatus = manager.onStatusChange(setStatus);
    setConfig(manager.getConfig());

    const unsubNet = NetworkMonitor.onStatusChange((connected) => {
      manager.setInternetAvailable(connected);
    });

    NetworkMonitor.start();

    return () => {
      unsubStatus();
      unsubNet();
      NetworkMonitor.stop();
    };
  }, []);

  const start = useCallback(async () => {
    await managerRef.current?.start();
    if (managerRef.current) {
      setConfig(managerRef.current.getConfig());
    }
  }, []);

  const stop = useCallback(async () => {
    await managerRef.current?.stop();
  }, []);

  const setEnabled = useCallback(async (enabled: boolean) => {
    await managerRef.current?.setEnabled(enabled);
    if (managerRef.current) {
      setConfig(managerRef.current.getConfig());
    }
  }, []);

  const sendSOS = useCallback(
    async (latitude: number, longitude: number, alertType: string, message?: string) => {
      await managerRef.current?.sendSOS(latitude, longitude, alertType, message);
    },
    [],
  );

  const sendLocation = useCallback(async (latitude: number, longitude: number) => {
    await managerRef.current?.updateLocation(latitude, longitude);
  }, []);

  const getPendingMessages = useCallback(async () => {
    return managerRef.current?.getPendingMessages() ?? Promise.resolve([]);
  }, []);

  const getPendingAlerts = useCallback(async () => {
    return managerRef.current?.getPendingAlerts() ?? Promise.resolve([]);
  }, []);

  const syncNow = useCallback(async () => {
    await managerRef.current?.syncNow();
  }, []);

  const getStats = useCallback(async () => {
    return (
      managerRef.current?.getStats() ??
      Promise.resolve({ totalMessages: 0, pendingForward: 0, pendingSync: 0 })
    );
  }, []);

  const getRecentEvents = useCallback(async () => {
    return managerRef.current?.getRecentEvents() ?? Promise.resolve([]);
  }, []);

  const getNearbyDevices = useCallback(async () => {
    return managerRef.current?.getNearbyDevices() ?? Promise.resolve([]);
  }, []);

  const setSyncInterval = useCallback(async (ms: number) => {
    await managerRef.current?.setSyncInterval(ms);
    if (managerRef.current) {
      setConfig(managerRef.current.getConfig());
    }
  }, []);

  const setScanDuration = useCallback(async (ms: number) => {
    await managerRef.current?.setScanDuration(ms);
  }, []);

  return {
    status,
    config,
    start,
    stop,
    setEnabled,
    sendSOS,
    sendLocation,
    getPendingMessages,
    getPendingAlerts,
    syncNow,
    getStats,
    getRecentEvents,
    getNearbyDevices,
    setSyncInterval,
    setScanDuration,
  };
}

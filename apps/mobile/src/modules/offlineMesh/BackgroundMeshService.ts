import { Platform, AppState, AppStateStatus } from 'react-native';
import { MeshManager } from './MeshManager';
import { DEFAULT_MESH_CONFIG } from './MeshMessage';

let BackgroundActions: any = null;

try {
  BackgroundActions = require('react-native-background-actions');
} catch {
  console.log('[Mesh-Background] react-native-background-actions not available');
}

const BACKGROUND_OPTIONS = {
  taskName: 'MeshSync',
  taskTitle: 'Tourist Safety',
  taskDesc: 'Mesh network sync running',
  taskIcon: { name: 'ic_launcher', type: 'mipmap' },
  color: '#10B981',
  linkingURI: 'touristsafety://',
  parameters: { delay: DEFAULT_MESH_CONFIG.syncInterval },
};

const backgroundTask = async (taskData: { delay?: number }) => {
  const delay = taskData.delay || DEFAULT_MESH_CONFIG.syncInterval;

  while (BackgroundActions && BackgroundActions.isRunning()) {
    if (BackgroundMeshService.instance) {
      try {
        await BackgroundMeshService.instance.performBackgroundSync();
      } catch (error) {
        console.warn('[Mesh-Background] Sync failed:', error);
      }
    }
    await sleep(delay);
  }
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class BackgroundMeshService {
  static instance: MeshManager | null = null;
  private static isRunning = false;

  static registerMeshManager(manager: MeshManager): void {
    BackgroundMeshService.instance = manager;
  }

  static unregisterMeshManager(): void {
    BackgroundMeshService.instance = null;
  }

  static async start(): Promise<void> {
    if (BackgroundMeshService.isRunning || !BackgroundActions) return;
    if (Platform.OS !== 'android') return;

    try {
      await BackgroundActions.start(backgroundTask, BACKGROUND_OPTIONS);
      BackgroundMeshService.isRunning = true;
    } catch (error) {
      console.warn('[Mesh-Background] Failed to start background service:', error);
    }
  }

  static async updateInterval(intervalMs: number): Promise<void> {
    if (!BackgroundMeshService.isRunning || !BackgroundActions) return;

    try {
      await BackgroundActions.updateNotification({
        ...BACKGROUND_OPTIONS,
        parameters: { delay: intervalMs },
      });
    } catch (error) {
      console.warn('[Mesh-Background] Failed to update interval:', error);
    }
  }

  static async stop(): Promise<void> {
    if (!BackgroundMeshService.isRunning || !BackgroundActions) return;

    try {
      await BackgroundActions.stop();
      BackgroundMeshService.isRunning = false;
    } catch (error) {
      console.warn('[Mesh-Background] Failed to stop background service:', error);
    }
  }

  static getIsRunning(): boolean {
    return BackgroundMeshService.isRunning;
  }

  static setupAppStateListener(manager: MeshManager): () => void {
    const handleAppState = (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        manager.setForeground(true);
      } else if (nextState === 'background') {
        manager.setForeground(false);
      }
    };

    const subscription = AppState.addEventListener('change', handleAppState);
    return () => subscription.remove();
  }
}

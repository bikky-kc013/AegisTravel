export type InternetCallback = (isConnected: boolean) => void;

export class NetworkMonitor {
  private static listeners: Set<InternetCallback> = new Set();
  private static currentStatus = true;
  private static checkTimer: ReturnType<typeof setInterval> | null = null;

  static start(): void {
    if (NetworkMonitor.checkTimer) return;

    NetworkMonitor.checkConnectivity();

    NetworkMonitor.checkTimer = setInterval(() => {
      NetworkMonitor.checkConnectivity();
    }, 30000);
  }

  static stop(): void {
    if (NetworkMonitor.checkTimer) {
      clearInterval(NetworkMonitor.checkTimer);
      NetworkMonitor.checkTimer = null;
    }
  }

  static isConnected(): boolean {
    return NetworkMonitor.currentStatus;
  }

  static onStatusChange(callback: InternetCallback): () => void {
    NetworkMonitor.listeners.add(callback);
    return () => NetworkMonitor.listeners.delete(callback);
  }

  private static async checkConnectivity(): Promise<void> {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);

      const response = await fetch('https://clients3.google.com/generate_204', {
        method: 'HEAD',
        signal: controller.signal,
      });

      clearTimeout(timeout);
      const connected = response.ok;
      if (connected !== NetworkMonitor.currentStatus) {
        NetworkMonitor.currentStatus = connected;
        NetworkMonitor.listeners.forEach((cb) => cb(connected));
      }
    } catch {
      if (NetworkMonitor.currentStatus) {
        NetworkMonitor.currentStatus = false;
        NetworkMonitor.listeners.forEach((cb) => cb(false));
      }
    }
  }
}

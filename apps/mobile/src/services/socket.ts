import { io, Socket } from 'socket.io-client';
import { SOCKET_URL } from '../config/api';
import { tokenManager } from './api';

class SocketService {
  private socket: Socket | null = null;
  private isConnected = false;
  private pendingLocation: { latitude: number; longitude: number; accuracy?: number } | null = null;

  async connect() {
    if (this.socket?.connected) return;

    const token = await tokenManager.getToken();
    if (!token) return;

    this.socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      auth: { token },
      reconnection: true,
      reconnectionDelay: 2000,
      reconnectionAttempts: 10,
    });

    this.socket.on('connect', () => {
      this.isConnected = true;
      console.log('Socket connected:', this.socket?.id);

      this.socket?.emit('authenticate', {
        token,
        userType: 'tourist',
      });
    });

    this.socket.on('disconnect', (reason) => {
      this.isConnected = false;
      console.log('Socket disconnected:', reason);
    });

    this.socket.on('authenticated', (data) => {
      console.log('Socket authenticated:', data);
      if (this.pendingLocation) {
        this.sendLocation(
          this.pendingLocation.latitude,
          this.pendingLocation.longitude,
          this.pendingLocation.accuracy,
        );
      }
    });

    this.socket.on('auth_error', (error) => {
      console.error('Socket auth error:', error);
    });
  }

  disconnect() {
    this.socket?.disconnect();
    this.isConnected = false;
  }

  async reconnect() {
    this.disconnect();
    await this.connect();
  }

  sendLocation(latitude: number, longitude: number, accuracy?: number) {
    this.pendingLocation = { latitude, longitude, accuracy };
    if (!this.socket?.connected) return;
    this.socket.emit('location_update', { latitude, longitude, accuracy });
  }

  sendEmergencyAlert(latitude: number, longitude: number, message?: string, type?: string) {
    if (!this.socket?.connected) return false;
    this.socket.emit('emergency_alert', {
      location: { latitude, longitude },
      message,
      type,
    });
    return true;
  }

  onEvent(event: string, callback: (data: unknown) => void) {
    this.socket?.on(event, callback);
  }

  offEvent(event: string, callback?: (data: unknown) => void) {
    this.socket?.off(event, callback);
  }

  get connected() {
    return this.isConnected;
  }
}

export const socketService = new SocketService();
export default socketService;

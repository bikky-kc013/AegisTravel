import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { LocationService } from '../../location/services/location.service';
import { AlertService } from '../../alerts/services/alert.service';
import { AuditService } from '../../../security/services/audit.service';

@WebSocketGateway({
  cors: {
    origin: (process.env.CORS_ORIGIN || 'http://localhost:3000').split(','),
    credentials: true,
  },
  transports: ['polling', 'websocket'],
  pingTimeout: 60000,
  pingInterval: 25000,
  maxHttpBufferSize: 1e6,
})
export class SocketGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(SocketGateway.name);
  private connectedUsers = new Map<string, { socketId: string; userType: string; digitalId: string; connectedAt: Date }>();

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly locationService: LocationService,
    private readonly alertService: AlertService,
    private readonly auditService: AuditService,
  ) {}

  handleConnection(client: Socket) {
    const token = client.handshake?.auth?.token || client.handshake?.query?.token as string;

    if (token) {
      try {
        const secret = this.configService.get<string>('jwt.secret');
        const decoded = this.jwtService.verify(token, { secret });
        this.authenticateClient(client, decoded);
      } catch {
        client.emit('auth_error', { message: 'Invalid token' });
      }
    }

    this.logger.log(`Socket connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    const userId = (client as any).userId;
    if (userId) {
      this.connectedUsers.delete(userId);
      this.locationService.removeUserLocation(userId);
      this.broadcastUserStats();

      this.auditService.log({
        action: 'SOCKET_DISCONNECT',
        userId,
        resource: 'socket',
        success: true,
      });
    }
    this.logger.log(`Socket disconnected: ${client.id}`);
  }

  @SubscribeMessage('authenticate')
  async handleAuthenticate(client: Socket, payload: { token: string; userType: string }) {
    try {
      const secret = this.configService.get<string>('jwt.secret');
      const decoded = this.jwtService.verify(payload.token, { secret });

      this.authenticateClient(client, { ...decoded, userType: payload.userType });

      client.emit('authenticated', {
        success: true,
        userId: decoded.sub,
        userType: payload.userType,
      });

      this.auditService.log({
        action: 'SOCKET_AUTH',
        userId: decoded.sub,
        role: decoded.role,
        resource: 'socket/authenticate',
        success: true,
      });
    } catch (error) {
      this.logger.error(`Socket auth failed: ${(error as Error).message}`);
      client.emit('auth_error', { message: 'Invalid token' });
    }
  }

  @SubscribeMessage('location_update')
  async handleLocationUpdate(
    client: Socket,
    locationData: { latitude: number; longitude: number; accuracy?: number },
  ) {
    const userId = (client as any).userId;
    if (!userId) {
      client.emit('error', { message: 'Not authenticated' });
      return;
    }

    const lat = parseFloat(locationData.latitude as any);
    const lng = parseFloat(locationData.longitude as any);

    if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      client.emit('error', { message: 'Invalid coordinates' });
      return;
    }

    try {
      await this.locationService.updateLocation(
        userId,
        lat,
        lng,
        {
          digitalId: (client as any).digitalId,
          accuracy: locationData.accuracy ? parseFloat(locationData.accuracy as any) : undefined,
        },
      );
    } catch (err) {
      this.logger.error(`Location update failed: ${(err as Error).message}`);
      client.emit('error', { message: 'Failed to update location' });
    }
  }

  @SubscribeMessage('emergency_alert')
  async handleEmergencyAlert(client: Socket, data: { location: { latitude: number; longitude: number }; message?: string; type?: string }) {
    const userId = (client as any).userId;
    if (!userId) {
      client.emit('error', { message: 'Not authenticated' });
      return;
    }

    if (!data?.location?.latitude || !data?.location?.longitude) {
      client.emit('error', { message: 'Location is required' });
      return;
    }

    try {
      const alert = await this.alertService.create(userId, {
        type: data.type || 'panic',
        latitude: data.location.latitude,
        longitude: data.location.longitude,
        message: data.message ? data.message.substring(0, 500) : 'Emergency alert triggered',
      });

      this.auditService.log({
        action: 'SOS_ALERT',
        userId,
        resource: 'socket/emergency',
        success: true,
        details: `Alert ${alert.id}`,
      });

      client.emit('emergency_sent', {
        success: true,
        alertId: alert.id,
        message: 'Emergency alert sent to authorities',
      });
    } catch (err) {
      this.logger.error(`Emergency alert failed: ${(err as Error).message}`);
      client.emit('error', { message: 'Failed to send emergency alert' });
    }
  }

  @SubscribeMessage('get_user_locations')
  handleGetLocations(client: Socket) {
    if ((client as any).userType !== 'admin') {
      client.emit('error', { message: 'Unauthorized' });
      return;
    }
    client.emit('user_locations', this.locationService.getAllLocations());
  }

  @SubscribeMessage('get_online_users')
  handleGetOnlineUsers(client: Socket) {
    if ((client as any).userType !== 'admin') {
      client.emit('error', { message: 'Unauthorized' });
      return;
    }

    const onlineUsers = Array.from(this.connectedUsers.entries()).map(([userId, data]) => ({
      userId,
      socketId: data.socketId,
      userType: data.userType,
      lastLocation: this.locationService.getUserLocation(userId),
    }));

    client.emit('online_users', onlineUsers);
  }

  @SubscribeMessage('ping')
  handlePing(client: Socket) {
    client.emit('pong', { timestamp: new Date() });
  }

  broadcastToAdmins(event: string, data: unknown) {
    this.server.to('admins').emit(event, data);
  }

  sendToUser(userId: string, event: string, data: unknown) {
    const user = this.connectedUsers.get(userId);
    if (user) {
      this.server.to(user.socketId).emit(event, data);
    }
  }

  getStats() {
    return {
      totalConnected: this.connectedUsers.size,
      onlineTourists: Array.from(this.connectedUsers.values()).filter((u) => u.userType === 'tourist').length,
      onlineAdmins: Array.from(this.connectedUsers.values()).filter((u) => u.userType === 'admin').length,
      totalLocationsTracked: this.locationService.getAllLocations().length,
    };
  }

  private authenticateClient(client: Socket, decoded: any): void {
    (client as any).userId = decoded.sub;
    (client as any).userType = decoded.userType || decoded.role || 'tourist';
    (client as any).digitalId = decoded.digitalId;

    this.connectedUsers.set(decoded.sub, {
      socketId: client.id,
      userType: (client as any).userType,
      digitalId: decoded.digitalId,
      connectedAt: new Date(),
    });

    if ((client as any).userType === 'admin') {
      client.join('admins');
    }

    this.broadcastUserStats();
  }

  private broadcastUserStats() {
    const stats = {
      totalConnected: this.connectedUsers.size,
      onlineTourists: Array.from(this.connectedUsers.values()).filter((u) => u.userType === 'tourist').length,
      onlineAdmins: Array.from(this.connectedUsers.values()).filter((u) => u.userType === 'admin').length,
    };
    this.server.to('admins').emit('user_stats', stats);
  }
}

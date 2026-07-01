import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { Alert } from '../entities/alert.entity';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

@WebSocketGateway({
  cors: { origin: '*', credentials: true },
  namespace: '/alerts',
})
export class AlertGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(AlertGateway.name);
  private connectedAdmins = new Map<string, string>();

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  handleConnection(client: Socket) {
    const token = client.handshake.auth?.token || client.handshake.query?.token;
    if (token) {
      try {
        const payload = this.jwtService.verify(token as string, {
          secret: this.configService.get<string>('jwt.secret'),
        });
        if (payload.role === 'admin' || payload.role === 'authority') {
          this.connectedAdmins.set(client.id, payload.sub);
          client.join('admins');
          this.logger.log(`Admin connected: ${payload.sub}`);
        }
      } catch {
        this.logger.warn(`Invalid token for socket ${client.id}`);
      }
    }
  }

  handleDisconnect(client: Socket) {
    this.connectedAdmins.delete(client.id);
    this.logger.log(`Socket disconnected: ${client.id}`);
  }

  @OnEvent('alert.created')
  handleAlertCreated(alert: Alert) {
    this.server.to('admins').emit('alert:created', alert);
    this.logger.warn(`Alert broadcast to admins: ${alert.id}`);
  }

  @OnEvent('alert.resolved')
  handleAlertResolved(alert: Alert) {
    this.server.to('admins').emit('alert:resolved', alert);
    this.logger.log(`Alert resolution broadcast: ${alert.id}`);
  }
}

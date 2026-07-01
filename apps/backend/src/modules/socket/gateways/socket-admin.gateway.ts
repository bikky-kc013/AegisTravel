import { OnEvent } from '@nestjs/event-emitter';
import { Injectable, Logger } from '@nestjs/common';
import { SocketGateway } from './socket.gateway';
import { Alert } from '../../alerts/entities/alert.entity';

@Injectable()
export class SocketAdminGateway {
  private readonly logger = new Logger(SocketAdminGateway.name);

  constructor(private readonly socketGateway: SocketGateway) {}

  @OnEvent('alert.created')
  handleAlertCreated(payload: Alert) {
    const broadcast = {
      alertId: payload.id,
      id: payload.id,
      userId: payload.user?.id,
      digitalId: payload.user?.digitalId,
      userName: payload.user?.name,
      type: payload.type,
      emergencyType: payload.type,
      priority: payload.priority,
      status: payload.status,
      message: payload.message,
      latitude: payload.latitude,
      longitude: payload.longitude,
      location: {
        latitude: payload.latitude,
        longitude: payload.longitude,
      },
      timestamp: payload.createdAt,
      createdAt: payload.createdAt,
      user: payload.user,
    };

    this.socketGateway.broadcastToAdmins('emergency_alert', broadcast);
    this.logger.warn(`Alert broadcast to admins: ${payload.id}`);
  }

  @OnEvent('alert.resolved')
  handleAlertResolved(payload: Alert) {
    this.socketGateway.broadcastToAdmins('alert_resolved', {
      alertId: payload.id,
      resolvedAt: new Date(),
    });

    const userId = payload.user?.id;
    if (userId) {
      this.socketGateway.sendToUser(userId, 'alert_resolved', {
        alertId: payload.id,
        message: 'Your alert has been resolved by authorities',
      });
    }
  }

  @OnEvent('location.updated')
  handleLocationUpdated(payload: {
    userId: string;
    latitude: number;
    longitude: number;
    timestamp: Date;
    digitalId?: string;
    accuracy?: number;
  }) {
    this.socketGateway.broadcastToAdmins('location_update', {
      ...payload,
      timestamp: payload.timestamp?.toISOString?.() ?? payload.timestamp,
    });
  }
}

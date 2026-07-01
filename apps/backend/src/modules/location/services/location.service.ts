import { Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { UserService } from '../../users/services/user.service';

@Injectable()
export class LocationService {
  private readonly logger = new Logger(LocationService.name);
  private userLocations = new Map<
    string,
    { latitude: number; longitude: number; timestamp: Date }
  >();

  constructor(
    private readonly userService: UserService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async updateLocation(
    userId: string,
    latitude: number,
    longitude: number,
    meta?: { digitalId?: string; accuracy?: number },
  ) {
    await this.userService.updateLocation(userId, latitude, longitude);

    const locationData = { latitude, longitude, timestamp: new Date() };
    this.userLocations.set(userId, locationData);

    this.eventEmitter.emit('location.updated', {
      userId,
      digitalId: meta?.digitalId,
      accuracy: meta?.accuracy,
      ...locationData,
    });

    this.logger.debug(`Location updated for user ${userId}: ${latitude}, ${longitude}`);
    return locationData;
  }

  getAllLocations() {
    return Array.from(this.userLocations.entries()).map(([userId, data]) => ({
      userId,
      latitude: data.latitude,
      longitude: data.longitude,
      timestamp: data.timestamp.toISOString(),
    }));
  }

  getUserLocation(userId: string) {
    return this.userLocations.get(userId) || null;
  }

  removeUserLocation(userId: string) {
    this.userLocations.delete(userId);
  }
}

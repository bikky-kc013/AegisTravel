import {
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { AlertRepository } from '../repositories/alert.repository';
import { CreateAlertDto } from '../dto/create-alert.dto';
import { Alert, AlertStatus, AlertPriority, AlertType } from '../entities/alert.entity';

@Injectable()
export class AlertService {
  private readonly logger = new Logger(AlertService.name);

  constructor(
    private readonly alertRepo: AlertRepository,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async create(userId: string, dto: CreateAlertDto): Promise<Alert> {
    const priority = this.determinePriority(dto.type || 'panic', dto.message);

    const alert = await this.alertRepo.create({
      user: { id: userId } as any,
      type: (dto.type as AlertType) || AlertType.PANIC,
      priority,
      latitude: dto.latitude,
      longitude: dto.longitude,
      message: dto.message,
      status: AlertStatus.ACTIVE,
    });

    const saved = (await this.alertRepo.findById(alert.id)) ?? alert;

    this.eventEmitter.emit('alert.created', saved);
    this.logger.warn(`Alert created: ${saved.id} (${saved.type}) by user ${userId}`);
    return saved;
  }

  async resolve(id: string): Promise<Alert> {
    const alert = await this.alertRepo.findById(id);
    if (!alert) throw new NotFoundException('Alert not found');

    await this.alertRepo.updateStatus(id, AlertStatus.RESOLVED);
    alert.status = AlertStatus.RESOLVED;
    alert.resolvedAt = new Date();

    this.eventEmitter.emit('alert.resolved', alert);
    this.logger.log(`Alert resolved: ${id}`);
    return alert;
  }

  async findAll(page = 1, limit = 50) {
    const [alerts, total] = await this.alertRepo.findAll(
      (page - 1) * limit,
      limit,
    );
    return { alerts, total, page, limit };
  }

  async findActive(): Promise<Alert[]> {
    return this.alertRepo.findActive();
  }

  async findById(id: string): Promise<Alert> {
    const alert = await this.alertRepo.findById(id);
    if (!alert) throw new NotFoundException('Alert not found');
    return alert;
  }

  async findByUser(userId: string): Promise<Alert[]> {
    return this.alertRepo.findByUser(userId);
  }

  async getStats() {
    return this.alertRepo.getStats();
  }

  private determinePriority(type: string, message?: string): AlertPriority {
    const criticalTypes = ['medical', 'fire', 'violence', 'natural_disaster'];
    const highTypes = ['panic', 'accident', 'harassment'];
    const mediumTypes = ['theft', 'lost'];

    if (criticalTypes.includes(type)) return AlertPriority.CRITICAL;
    if (highTypes.includes(type)) return AlertPriority.HIGH;
    if (mediumTypes.includes(type)) return AlertPriority.MEDIUM;

    if (message) {
      const msg = message.toLowerCase();
      if (msg.includes('medical') || msg.includes('fire') || msg.includes('violence'))
        return AlertPriority.CRITICAL;
      if (msg.includes('panic') || msg.includes('accident') || msg.includes('harassment'))
        return AlertPriority.HIGH;
      if (msg.includes('theft') || msg.includes('lost'))
        return AlertPriority.MEDIUM;
    }

    return AlertPriority.LOW;
  }
}

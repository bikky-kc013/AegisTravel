import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { Alert, AlertStatus, AlertPriority, AlertType } from '../entities/alert.entity';

@Injectable()
export class AlertRepository {
  constructor(
    @InjectRepository(Alert)
    private readonly repo: Repository<Alert>,
  ) {}

  async findById(id: string): Promise<Alert | null> {
    return this.repo.findOne({ where: { id }, relations: ['user'] });
  }

  async findActive(): Promise<Alert[]> {
    return this.repo.find({
      where: { status: AlertStatus.ACTIVE },
      order: { createdAt: 'DESC' },
      relations: ['user'],
    });
  }

  async findAll(skip = 0, take = 50): Promise<[Alert[], number]> {
    return this.repo.findAndCount({
      skip,
      take,
      order: { createdAt: 'DESC' },
      relations: ['user'],
    });
  }

  async findByUser(userId: string): Promise<Alert[]> {
    return this.repo.find({
      where: { user: { id: userId } },
      order: { createdAt: 'DESC' },
    });
  }

  async create(data: Partial<Alert>): Promise<Alert> {
    const alert = this.repo.create(data);
    return this.repo.save(alert);
  }

  async updateStatus(id: string, status: AlertStatus): Promise<void> {
    await this.repo.update(id, {
      status,
      ...(status === AlertStatus.RESOLVED ? { resolvedAt: new Date() } : {}),
    });
  }

  async getStats() {
    const total = await this.repo.count();
    const active = await this.repo.count({
      where: { status: AlertStatus.ACTIVE },
    });
    const resolved = await this.repo.count({
      where: { status: AlertStatus.RESOLVED },
    });
    const lastAlertArr = await this.repo.find({
      order: { createdAt: 'DESC' },
      take: 1,
      relations: ['user'],
    });
    const lastAlert = lastAlertArr[0] ?? null;

    return { total, active, resolved, lastAlert };
  }

  async countActiveSince(date: Date): Promise<number> {
    return this.repo.count({
      where: {
        status: AlertStatus.ACTIVE,
        createdAt: LessThan(date),
      },
    });
  }
}

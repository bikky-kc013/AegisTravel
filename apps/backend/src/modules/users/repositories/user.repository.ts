import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';

@Injectable()
export class UserRepository {
  private readonly logger = new Logger(UserRepository.name);

  constructor(
    @InjectRepository(User)
    private readonly repo: Repository<User>,
  ) {}

  async findById(id: string): Promise<User | null> {
    return this.repo.findOne({ where: { id } });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.repo.findOne({ where: { email } });
  }

  async findByDigitalId(digitalId: string): Promise<User | null> {
    return this.repo.findOne({ where: { digitalId } });
  }

  async findByEmailWithPassword(email: string): Promise<User | null> {
    return this.repo
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.email = :email', { email })
      .getOne();
  }

  async findAll(skip = 0, take = 100): Promise<[User[], number]> {
    return this.repo.findAndCount({
      skip,
      take,
      order: { createdAt: 'DESC' },
    });
  }

  async findAllByRole(role: string): Promise<User[]> {
    return this.repo.find({ where: { role, isActive: true } });
  }

  async create(userData: Partial<User>): Promise<User> {
    const user = this.repo.create(userData);
    return this.repo.save(user);
  }

  async update(id: string, userData: Partial<User>): Promise<User | null> {
    await this.repo.update(id, userData);
    return this.findById(id);
  }

  async updateLocation(
    id: string,
    latitude: number,
    longitude: number,
  ): Promise<void> {
    await this.repo.update(id, {
      lastLatitude: latitude,
      lastLongitude: longitude,
      lastLocationAt: new Date(),
    });
  }

  async countActive(): Promise<number> {
    return this.repo.count({ where: { isActive: true } });
  }

  async countByRole(role: string): Promise<number> {
    return this.repo.count({ where: { role, isActive: true } });
  }
}

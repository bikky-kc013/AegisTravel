import {
  Injectable,
  Logger,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { UserRepository } from '../repositories/user.repository';
import { CreateUserDto } from '../dto/create-user.dto';
import { UpdateUserDto } from '../dto/update-user.dto';
import { User } from '../entities/user.entity';

@Injectable()
export class UserService {
  private readonly logger = new Logger(UserService.name);

  constructor(
    private readonly userRepo: UserRepository,
    private readonly configService: ConfigService,
  ) {}

  async create(dto: CreateUserDto): Promise<User> {
    const existing = await this.userRepo.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException('User already exists with this email');
    }

    const rounds = this.configService.get<number>('security.bcryptRounds', 12);
    const hashedPassword = await bcrypt.hash(dto.password, rounds);
    const digitalId = this.generateDigitalId(dto.role || 'tourist');

    const user = await this.userRepo.create({
      name: dto.name,
      email: dto.email,
      password: hashedPassword,
      phone: dto.phone,
      emergencyContact: dto.emergencyContact,
      role: dto.role || 'tourist',
      digitalId,
      isActive: true,
      passwordChangedAt: new Date(),
    });

    this.logger.log(`User created: ${user.email} (${digitalId})`);
    return user;
  }

  async findById(id: string): Promise<User> {
    const user = await this.userRepo.findById(id);
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepo.findByEmail(email);
  }

  async findByEmailWithPassword(email: string): Promise<User | null> {
    return this.userRepo.findByEmailWithPassword(email);
  }

  async findByDigitalId(digitalId: string): Promise<User> {
    const user = await this.userRepo.findByDigitalId(digitalId);
    if (!user) throw new NotFoundException('Digital ID not found');
    return user;
  }

  async findAll(page = 1, limit = 100) {
    const [users, total] = await this.userRepo.findAll(
      (page - 1) * limit,
      limit,
    );
    return { users, total, page, limit };
  }

  async update(id: string, dto: UpdateUserDto): Promise<User> {
    await this.findById(id);
    const updated = await this.userRepo.update(id, dto);
    if (!updated) throw new NotFoundException('User not found');
    return updated;
  }

  async updateLoginMetadata(id: string, ip?: string, userAgent?: string): Promise<void> {
    await this.userRepo.update(id, {
      lastLoginAt: new Date(),
      lastLoginIp: ip || null,
      lastLoginUa: userAgent ? userAgent.substring(0, 500) : null,
    });
  }

  async updateLocation(
    id: string,
    latitude: number,
    longitude: number,
  ): Promise<void> {
    await this.findById(id);
    await this.userRepo.updateLocation(id, latitude, longitude);
  }

  async getStats() {
    const total = await this.userRepo.countActive();
    const tourists = await this.userRepo.countByRole('tourist');
    const admins = await this.userRepo.countByRole('admin');

    return { total, tourists, admins };
  }

  private generateDigitalId(role: string): string {
    const prefix = role.charAt(0).toUpperCase();
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 10000);
    return `${prefix}ID${timestamp}${random}`;
  }
}

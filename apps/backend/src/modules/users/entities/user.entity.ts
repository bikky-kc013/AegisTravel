import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  OneToMany,
} from 'typeorm';
import { Exclude } from 'class-transformer';
import { Alert } from '../../alerts/entities/alert.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 100 })
  name: string;

  @Index({ unique: true })
  @Column({ length: 255 })
  email: string;

  @Exclude()
  @Column({ length: 255, select: false })
  password: string;

  @Column({ length: 20 })
  phone: string;

  @Column({ name: 'emergency_contact', length: 20, nullable: true })
  emergencyContact: string;

  @Column({
    type: 'varchar',
    length: 20,
    default: 'tourist',
  })
  role: string;

  @Index({ unique: true })
  @Column({ name: 'digital_id', length: 50, nullable: true })
  digitalId: string;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @Column({ name: 'last_latitude', type: 'double', nullable: true })
  lastLatitude: number;

  @Column({ name: 'last_longitude', type: 'double', nullable: true })
  lastLongitude: number;

  @Column({ name: 'last_location_at', type: 'timestamp', nullable: true })
  lastLocationAt: Date;

  @Column({ name: 'last_login_at', type: 'timestamp', nullable: true })
  lastLoginAt: Date;

  @Column({ name: 'last_login_ip', length: 45, nullable: true })
  lastLoginIp: string;

  @Column({ name: 'last_login_ua', length: 500, nullable: true })
  lastLoginUa: string;

  @Column({ name: 'password_changed_at', type: 'timestamp', nullable: true })
  passwordChangedAt: Date;

  @OneToMany(() => Alert, (alert) => alert.user)
  alerts: Alert[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

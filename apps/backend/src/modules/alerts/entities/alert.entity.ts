import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

export enum AlertType {
  PANIC = 'panic',
  MEDICAL = 'medical',
  ACCIDENT = 'accident',
  THEFT = 'theft',
  HARASSMENT = 'harassment',
  LOST = 'lost',
  NATURAL_DISASTER = 'natural_disaster',
  FIRE = 'fire',
  VIOLENCE = 'violence',
  SUSPICIOUS_ACTIVITY = 'suspicious_activity',
  TRANSPORT = 'transport',
  OTHER = 'other',
}

export enum AlertStatus {
  ACTIVE = 'active',
  ACKNOWLEDGED = 'acknowledged',
  DISPATCHED = 'dispatched',
  RESOLVED = 'resolved',
}

export enum AlertPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

@Entity('alerts')
export class Alert {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, (user) => user.alerts, { eager: true })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'varchar', length: 30, default: AlertType.PANIC })
  type: AlertType;

  @Column({
    type: 'varchar',
    length: 20,
    default: AlertStatus.ACTIVE,
  })
  status: AlertStatus;

  @Column({
    type: 'varchar',
    length: 10,
    default: AlertPriority.HIGH,
  })
  priority: AlertPriority;

  @Column('double precision')
  latitude: number;

  @Column('double precision')
  longitude: number;

  @Column({ type: 'text', nullable: true })
  message: string;

  @Column({ name: 'resolved_at', type: 'timestamp', nullable: true })
  resolvedAt: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

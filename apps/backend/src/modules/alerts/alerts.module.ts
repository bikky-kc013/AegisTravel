import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Alert } from './entities/alert.entity';
import { AlertRepository } from './repositories/alert.repository';
import { AlertService } from './services/alert.service';
import { AlertsController } from './controllers/alerts.controller';
import { AlertGateway } from './gateways/alert.gateway';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Alert]),
    AuthModule,
  ],
  controllers: [AlertsController],
  providers: [AlertService, AlertRepository, AlertGateway],
  exports: [AlertService, AlertRepository],
})
export class AlertsModule {}

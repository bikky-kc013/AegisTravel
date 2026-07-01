import { Module } from '@nestjs/common';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { SocketGateway } from './gateways/socket.gateway';
import { SocketAdminGateway } from './gateways/socket-admin.gateway';
import { SocketController } from './controllers/socket.controller';
import { LocationModule } from '../location/location.module';
import { AuthModule } from '../auth/auth.module';
import { AlertsModule } from '../alerts/alerts.module';

@Module({
  imports: [LocationModule, AuthModule, AlertsModule],
  controllers: [SocketController],
  providers: [SocketGateway, SocketAdminGateway],
  exports: [SocketGateway],
})
export class SocketModule {}

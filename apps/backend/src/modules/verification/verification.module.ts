import { Module } from '@nestjs/common';
import { VerificationService } from './services/verification.service';
import { VerificationController } from './controllers/verification.controller';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [UsersModule],
  controllers: [VerificationController],
  providers: [VerificationService],
  exports: [VerificationService],
})
export class VerificationModule {}

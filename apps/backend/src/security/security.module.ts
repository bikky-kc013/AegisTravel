import { Module, Global } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { AuditService } from './services/audit.service';
import { AccountLockoutService } from './services/account-lockout.service';
import { TokenBlacklistService } from './services/token-blacklist.service';

@Global()
@Module({
  imports: [
    ThrottlerModule.forRoot([
      {
        name: 'short',
        ttl: 1000,
        limit: 10,
      },
      {
        name: 'medium',
        ttl: 10000,
        limit: 50,
      },
      {
        name: 'long',
        ttl: 60000,
        limit: 200,
      },
    ]),
  ],
  providers: [
    AuditService,
    AccountLockoutService,
    TokenBlacklistService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
  exports: [AuditService, AccountLockoutService, TokenBlacklistService],
})
export class SecurityModule {}

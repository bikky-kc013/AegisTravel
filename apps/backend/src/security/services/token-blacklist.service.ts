import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface BlacklistEntry {
  jti: string;
  expiresAt: number;
}

@Injectable()
export class TokenBlacklistService {
  private readonly logger = new Logger(TokenBlacklistService.name);
  private store = new Map<string, BlacklistEntry>();

  private readonly cleanupIntervalMs: number;

  constructor(private readonly configService: ConfigService) {
    this.cleanupIntervalMs = 60_000;
    setInterval(() => this.cleanup(), this.cleanupIntervalMs);
  }

  add(jti: string, expiresAt: number): void {
    this.store.set(jti, { jti, expiresAt });
  }

  isBlacklisted(jti: string): boolean {
    return this.store.has(jti);
  }

  private cleanup(): void {
    const now = Date.now();
    let count = 0;
    for (const [jti, entry] of this.store.entries()) {
      if (entry.expiresAt <= now) {
        this.store.delete(jti);
        count++;
      }
    }
    if (count > 0) {
      this.logger.debug(`Cleaned up ${count} expired blacklisted tokens`);
    }
  }
}

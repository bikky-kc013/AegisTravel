import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

interface LockoutEntry {
  attempts: number;
  firstFailed: number;
  lockedUntil: number | null;
}

@Injectable()
export class AccountLockoutService {
  private readonly logger = new Logger(AccountLockoutService.name);
  private store = new Map<string, LockoutEntry>();

  private readonly maxAttempts: number;
  private readonly lockoutDurationMs: number;

  constructor(private readonly configService: ConfigService) {
    this.maxAttempts = this.configService.get<number>('security.maxLoginAttempts', 5);
    this.lockoutDurationMs =
      this.configService.get<number>('security.lockoutDurationMs', 15 * 60 * 1000);
  }

  private getKey(identifier: string): string {
    return identifier.toLowerCase();
  }

  recordFailedAttempt(identifier: string): void {
    const key = this.getKey(identifier);
    const now = Date.now();
    const entry = this.store.get(key);

    if (entry) {
      entry.attempts += 1;

      if (entry.attempts >= this.maxAttempts) {
        entry.lockedUntil = now + this.lockoutDurationMs;
        this.logger.warn(`Account locked: ${key} until ${new Date(entry.lockedUntil).toISOString()}`);
      }
    } else {
      this.store.set(key, { attempts: 1, firstFailed: now, lockedUntil: null });
    }
  }

  isLocked(identifier: string): boolean {
    const key = this.getKey(identifier);
    const entry = this.store.get(key);

    if (!entry || !entry.lockedUntil) return false;
    if (Date.now() >= entry.lockedUntil) {
      this.store.delete(key);
      return false;
    }
    return true;
  }

  resetAttempts(identifier: string): void {
    this.store.delete(this.getKey(identifier));
  }

  getRemainingAttempts(identifier: string): number {
    const key = this.getKey(identifier);
    const entry = this.store.get(key);
    if (!entry) return this.maxAttempts;
    if (this.isLocked(key)) return 0;
    return Math.max(0, this.maxAttempts - entry.attempts);
  }

  getLockoutTimeRemaining(identifier: string): number | null {
    const key = this.getKey(identifier);
    const entry = this.store.get(key);
    if (!entry?.lockedUntil) return null;
    const remaining = entry.lockedUntil - Date.now();
    return remaining > 0 ? remaining : null;
  }
}

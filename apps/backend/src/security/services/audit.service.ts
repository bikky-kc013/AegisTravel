import { Injectable, Logger } from '@nestjs/common';

export interface AuditEntry {
  action: string;
  userId?: string;
  email?: string;
  role?: string;
  ip?: string;
  userAgent?: string;
  resource?: string;
  details?: string;
  success: boolean;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger('Audit');

  log(entry: AuditEntry) {
    const message = `[${entry.action}] user=${entry.email || entry.userId || 'anonymous'} ip=${entry.ip || 'unknown'} resource=${entry.resource || '-'} success=${entry.success}${entry.details ? ` details=${entry.details}` : ''}`;

    if (entry.success) {
      this.logger.log(message);
    } else {
      this.logger.warn(message);
    }
  }
}

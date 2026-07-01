import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { ConfigService } from '@nestjs/config';
import { UserService } from '../../users/services/user.service';
import { User } from '../../users/entities/user.entity';

@Injectable()
export class VerificationService {
  private readonly logger = new Logger(VerificationService.name);

  constructor(
    private readonly userService: UserService,
    private readonly configService: ConfigService,
  ) {}

  async quickVerify(digitalId: string) {
    try {
      const user = await this.userService.findByDigitalId(digitalId);
      return {
        isValid: true,
        userData: this.safeUserData(user),
        verificationMethod: 'QUICK_LOOKUP',
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        return { isValid: false, error: 'Digital ID not found', errorCode: 'NOT_FOUND' };
      }
      return { isValid: false, error: 'Verification failed', errorCode: 'SYSTEM_ERROR' };
    }
  }

  async verifyQRCode(qrDataString: string) {
    try {
      const qrData = JSON.parse(qrDataString);

      if (Date.now() > qrData.expiresAt) {
        return { isValid: false, error: 'QR Code has expired', errorCode: 'EXPIRED' };
      }

      const secret = this.configService.get<string>('jwt.secret', 'default-secret');
      const expectedSignature = this.generateSignature(
        qrData.digitalId,
        qrData.issuedAt,
        secret,
      );

      if (qrData.signature !== expectedSignature) {
        return {
          isValid: false,
          error: 'Invalid digital signature',
          errorCode: 'INVALID_SIGNATURE',
        };
      }

      try {
        const user = await this.userService.findByDigitalId(qrData.digitalId);
        return {
          isValid: true,
          userData: this.safeUserData(user),
          qrCodeData: qrData,
          verificationMethod: 'QR_CODE',
        };
      } catch {
        return { isValid: false, error: 'Digital ID not found or inactive', errorCode: 'NOT_FOUND' };
      }
    } catch {
      return { isValid: false, error: 'Invalid QR Code format', errorCode: 'INVALID_FORMAT' };
    }
  }

  generateQRCodeData(user: User) {
    const timestamp = Date.now();
    const secret = this.configService.get<string>('jwt.secret', 'default-secret');
    const signature = this.generateSignature(user.digitalId, timestamp, secret);

    return JSON.stringify({
      digitalId: user.digitalId,
      name: user.name,
      email: user.email,
      phone: user.phone,
      issuedAt: timestamp,
      expiresAt: timestamp + 24 * 60 * 60 * 1000,
      signature,
    });
  }

  async bulkVerify(digitalIds: string[]) {
    const results = [];
    for (const digitalId of digitalIds) {
      const result = await this.quickVerify(digitalId);
      results.push({ digitalId, ...result });
    }

    const validCount = results.filter((r) => r.isValid).length;
    return {
      summary: { total: results.length, valid: validCount, invalid: results.length - validCount },
      results,
    };
  }

  private generateSignature(digitalId: string, timestamp: number, secret: string): string {
    const data = `${digitalId}-${timestamp}`;
    return crypto.createHmac('sha256', secret).update(data).digest('hex');
  }

  async getStats() {
    try {
      const totalUsers = await this.userService['userRepo'].countActive();
      const activeUsers = await this.userService['userRepo'].countByRole('tourist');
      return {
        totalUsers,
        activeUsers,
        inactiveUsers: Math.max(0, totalUsers - activeUsers),
        verificationsToday: 0,
        verificationsThisWeek: 0,
        topVerificationMethods: [],
      };
    } catch {
      return {
        totalUsers: 0, activeUsers: 0, inactiveUsers: 0,
        verificationsToday: 0, verificationsThisWeek: 0,
        topVerificationMethods: [],
      };
    }
  }

  private safeUserData(user: User) {
    return {
      digitalId: user.digitalId,
      name: user.name,
      email: user.email,
      phone: user.phone,
      emergencyContacts: user.emergencyContact,
    };
  }
}

import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { VerificationService } from '../services/verification.service';
import { BulkVerifyDto } from '../dto/bulk-verify.dto';
import { VerifyQrDto } from '../dto/verify-qr.dto';
import { Public } from '../../../common/decorators/public.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';

@Controller({ path: 'verify', version: '1' })
export class VerificationController {
  constructor(private readonly verificationService: VerificationService) {}

  @Public()
  @Get('stats')
  async getStats() {
    const stats = await this.verificationService.getStats();
    return { success: true, data: stats };
  }

  @Public()
  @Get(':digitalId')
  async quickVerify(@Param('digitalId') digitalId: string) {
    const result = await this.verificationService.quickVerify(digitalId);
    if (result.isValid) {
      return { message: 'Digital ID verified successfully', data: result.userData };
    }
    return { message: result.error, errorCode: result.errorCode };
  }

  @Public()
  @Post('qr')
  async verifyQR(@Body() dto: VerifyQrDto) {
    const result = await this.verificationService.verifyQRCode(dto.qrData);
    if (result.isValid) {
      return {
        message: 'QR Code verified successfully',
        data: result.userData,
        qrInfo: {
          issuedAt: result.qrCodeData?.issuedAt,
          expiresAt: result.qrCodeData?.expiresAt,
        },
      };
    }
    return { message: result.error, errorCode: result.errorCode };
  }

  @Public()
  @Post('bulk')
  async bulkVerify(@Body() dto: BulkVerifyDto) {
    const result = await this.verificationService.bulkVerify(dto.digitalIds);
    return { message: 'Bulk verification completed', ...result };
  }

  @Public()
  @Get('qr-public/:digitalId')
  async generateQRPublic(@Param('digitalId') digitalId: string) {
    const user = await this.verificationService['userService'].findByDigitalId(digitalId);
    const qrData = this.verificationService.generateQRCodeData(user);
    return { message: 'QR code data generated', qrData };
  }

  @UseGuards(JwtAuthGuard)
  @Get('generate-qr/:digitalId')
  async generateQR(@Param('digitalId') digitalId: string) {
    const user = await this.verificationService['userService'].findByDigitalId(digitalId);
    const qrData = this.verificationService.generateQRCodeData(user);
    return { message: 'QR code data generated', qrData, instructions: 'Share this QR data with authorities for verification' };
  }

}

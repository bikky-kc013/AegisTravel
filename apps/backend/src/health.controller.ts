import { Controller, Get } from '@nestjs/common';
import { Public } from './common/decorators/public.decorator';
import { SkipLogger } from './common/decorators/skip-logger.decorator';

@Controller()
export class HealthController {
  @Get('health')
  @Public()
  @SkipLogger()
  check() {
    return {
      status: 'OK',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    };
  }
}

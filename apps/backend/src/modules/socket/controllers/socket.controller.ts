import { Controller, Get } from '@nestjs/common';
import { SocketGateway } from '../gateways/socket.gateway';
import { Public } from '../../../common/decorators/public.decorator';

@Controller({ path: 'socket', version: '1' })
export class SocketController {
  constructor(private readonly socketGateway: SocketGateway) {}

  @Public()
  @Get('stats')
  getStats() {
    return {
      success: true,
      data: this.socketGateway.getStats(),
    };
  }
}

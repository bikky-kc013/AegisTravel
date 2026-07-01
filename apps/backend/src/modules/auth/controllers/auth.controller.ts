import {
  Controller,
  Post,
  Get,
  Body,
  UseGuards,
  Req,
  Headers,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Request } from 'express';
import { AuthService } from '../services/auth.service';
import { CreateUserDto } from '../../users/dto/create-user.dto';
import { LoginDto } from '../dto/login.dto';
import { RefreshTokenDto } from '../dto/refresh-token.dto';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { Public } from '../../../common/decorators/public.decorator';
import { User } from '../../users/entities/user.entity';

@Controller({ path: 'auth', version: '1' })
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Throttle({ default: { limit: 3, ttl: 60000 } })
  @Post('register')
  async register(
    @Body() dto: CreateUserDto,
    @Req() req: Request,
    @Headers('user-agent') ua?: string,
  ) {
    const ip = req.ip || req.socket.remoteAddress;
    const result = await this.authService.register(dto, ip, ua);
    return { message: 'User registered successfully', ...result };
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('login')
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Headers('user-agent') ua?: string,
  ) {
    const ip = req.ip || req.socket.remoteAddress;
    const result = await this.authService.login(dto, ip, ua);
    return { message: 'Login successful', ...result };
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('refresh')
  async refresh(
    @Body() dto: RefreshTokenDto,
    @Req() req: Request,
    @Headers('user-agent') ua?: string,
  ) {
    const ip = req.ip || req.socket.remoteAddress;
    const result = await this.authService.refresh(dto, ip, ua);
    return { message: 'Token refreshed successfully', ...result };
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout')
  async logout(@CurrentUser() user: User) {
    await this.authService.logout(user.id, '', 0);
    return { message: 'Logged out successfully' };
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async getProfile(@CurrentUser() user: User) {
    return { message: 'Profile fetched successfully', user };
  }
}

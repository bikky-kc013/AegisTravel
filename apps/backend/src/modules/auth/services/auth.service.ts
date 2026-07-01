import {
  Injectable,
  Logger,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { UserService } from '../../users/services/user.service';
import { CreateUserDto } from '../../users/dto/create-user.dto';
import { LoginDto } from '../dto/login.dto';
import { RefreshTokenDto } from '../dto/refresh-token.dto';
import { AuthResponseDto } from '../dto/auth-response.dto';
import { User } from '../../users/entities/user.entity';
import { AuditService } from '../../../security/services/audit.service';
import { AccountLockoutService } from '../../../security/services/account-lockout.service';
import { TokenBlacklistService } from '../../../security/services/token-blacklist.service';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly refreshTokenStore = new Map<string, { jti: string; userId: string; expiresAt: number }>();

  constructor(
    private readonly userService: UserService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly auditService: AuditService,
    private readonly lockoutService: AccountLockoutService,
    private readonly blacklistService: TokenBlacklistService,
  ) {}

  async register(dto: CreateUserDto, ip?: string, userAgent?: string): Promise<AuthResponseDto> {
    const user = await this.userService.create(dto);
    const tokens = await this.generateTokens(user);

    this.auditService.log({
      action: 'REGISTER',
      userId: user.id,
      email: user.email,
      role: user.role,
      ip,
      userAgent,
      resource: 'auth/register',
      success: true,
    });

    return { token: tokens.accessToken, refreshToken: tokens.refreshToken, expiresIn: tokens.expiresIn, user: this.toUserResponse(user) };
  }

  async login(dto: LoginDto, ip?: string, userAgent?: string): Promise<AuthResponseDto> {
    const lockoutKey = `login:${dto.email.toLowerCase()}`;

    if (this.lockoutService.isLocked(lockoutKey)) {
      const remaining = this.lockoutService.getLockoutTimeRemaining(lockoutKey);
      this.auditService.log({
        action: 'LOGIN_LOCKED',
        email: dto.email,
        ip,
        userAgent,
        resource: 'auth/login',
        success: false,
        details: `Account locked, retry in ${Math.ceil((remaining || 0) / 1000)}s`,
      });
      throw new UnauthorizedException(
        `Account temporarily locked. Try again in ${Math.ceil((remaining || 0) / 1000)} seconds.`,
      );
    }

    const user = await this.userService.findByEmailWithPassword(dto.email);
    if (!user) {
      this.lockoutService.recordFailedAttempt(lockoutKey);
      this.auditService.log({
        action: 'LOGIN_FAILED',
        email: dto.email,
        ip,
        userAgent,
        resource: 'auth/login',
        success: false,
        details: 'User not found',
      });
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!user.isActive) {
      this.auditService.log({
        action: 'LOGIN_FAILED',
        userId: user.id,
        email: user.email,
        ip,
        userAgent,
        resource: 'auth/login',
        success: false,
        details: 'Account deactivated',
      });
      throw new UnauthorizedException('Account has been deactivated');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.password);
    if (!isPasswordValid) {
      this.lockoutService.recordFailedAttempt(lockoutKey);
      const remaining = this.lockoutService.getRemainingAttempts(lockoutKey);
      this.auditService.log({
        action: 'LOGIN_FAILED',
        userId: user.id,
        email: user.email,
        ip,
        userAgent,
        resource: 'auth/login',
        success: false,
        details: `Invalid password, ${remaining} attempts remaining`,
      });
      throw new UnauthorizedException(`Invalid email or password. ${remaining} attempts remaining.`);
    }

    this.lockoutService.resetAttempts(lockoutKey);
    const tokens = await this.generateTokens(user);

    await this.userService.updateLoginMetadata(user.id, ip, userAgent);

    this.auditService.log({
      action: 'LOGIN',
      userId: user.id,
      email: user.email,
      role: user.role,
      ip,
      userAgent,
      resource: 'auth/login',
      success: true,
    });

    return { token: tokens.accessToken, refreshToken: tokens.refreshToken, expiresIn: tokens.expiresIn, user: this.toUserResponse(user) };
  }

  async refresh(dto: RefreshTokenDto, ip?: string, userAgent?: string): Promise<AuthResponseDto> {
    let payload: { jti: string; sub: string; type: string };
    try {
      const refreshSecret = this.configService.get<string>('jwt.refreshSecret');
      if (!refreshSecret) {
        throw new UnauthorizedException('Refresh tokens not configured');
      }
      payload = this.jwtService.verify(dto.refreshToken, { secret: refreshSecret });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    if (payload.type !== 'refresh') {
      throw new UnauthorizedException('Invalid token type');
    }

    if (this.blacklistService.isBlacklisted(payload.jti)) {
      throw new UnauthorizedException('Token has been revoked');
    }

    this.blacklistService.add(payload.jti, Date.now() + 60000);

    const user = await this.userService.findById(payload.sub);
    if (!user.isActive) {
      throw new UnauthorizedException('Account has been deactivated');
    }

    const tokens = await this.generateTokens(user);

    this.auditService.log({
      action: 'TOKEN_REFRESH',
      userId: user.id,
      email: user.email,
      role: user.role,
      ip,
      userAgent,
      resource: 'auth/refresh',
      success: true,
    });

    return { token: tokens.accessToken, refreshToken: tokens.refreshToken, expiresIn: tokens.expiresIn, user: this.toUserResponse(user) };
  }

  async logout(userId: string, jti: string, expiresAt: number): Promise<void> {
    this.blacklistService.add(jti, expiresAt);

    this.auditService.log({
      action: 'LOGOUT',
      userId,
      resource: 'auth/logout',
      success: true,
    });
  }

  async getProfile(userId: string): Promise<User> {
    return this.userService.findById(userId);
  }

  private async generateTokens(user: User): Promise<{ accessToken: string; refreshToken: string; expiresIn: number }> {
    const jti = uuidv4();
    const expiresIn = 900;

    const accessToken = this.jwtService.sign(
      {
        sub: user.id,
        email: user.email,
        role: user.role,
        digitalId: user.digitalId,
        jti,
      },
      {
        expiresIn,
      },
    );

    const refreshJti = uuidv4();
    const refreshSecret = this.configService.get<string>('jwt.refreshSecret');
    const refreshExpiresIn = this.configService.get<string>('jwt.refreshExpiresIn', '7d');

    const refreshToken = refreshSecret
      ? this.jwtService.sign(
          {
            sub: user.id,
            jti: refreshJti,
            type: 'refresh',
          },
          {
            secret: refreshSecret,
            expiresIn: refreshExpiresIn,
          },
        )
      : accessToken;

    return { accessToken, refreshToken, expiresIn };
  }

  private toUserResponse(user: User) {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      emergencyContact: user.emergencyContact,
      role: user.role,
      digitalId: user.digitalId,
      isActive: user.isActive,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}

import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '../users/users.service.js';
import { JwtService } from '@nestjs/jwt';
import { LoginDto } from './dto/login.dto.js';
import * as bcrypt from 'bcrypt';
import type { JwtPayload } from '../../common/types/jwt-payload.type.js';
import { Role } from '../../common/types/roles.enum.js';
import { ConfigService } from '@nestjs/config';
import { RedisService } from '../../common/services/redis.service.js';
import type { StringValue } from 'ms';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly redisService: RedisService,
  ) {}

  async login(loginDto: LoginDto) {
    const user = await this.usersService.findByEmail(loginDto.email);

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(loginDto.password, user.passwordHash);

    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload: Omit<JwtPayload, 'iat' | 'exp'> = {
      sub: user.id.toString(),
      email: user.email,
      role: user.role.name as Role,
      locationId: user.locationId?.toString() || null,
    };

    const accessToken = this.jwtService.sign(payload);
    const refreshToken = this.jwtService.sign(payload, {
      secret: this.configService.get<string>('jwt.refreshSecret'),
      expiresIn: this.configService.get<string>('jwt.refreshExpiry', '7d') as StringValue,
    });

    // Update last login via UsersService (not repository directly)
    await this.usersService.updateLastLogin(user.id);

    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      user: {
        id: user.id.toString(),
        name: user.name,
        email: user.email,
        role: user.role.name,
        locationId: user.locationId?.toString(),
      },
    };
  }

  async refresh(refreshTokenValue: string) {
    // Check if the refresh token has been blacklisted (e.g. after logout)
    const isBlacklisted = await this.redisService.isTokenBlacklisted(refreshTokenValue);
    if (isBlacklisted) {
      throw new UnauthorizedException('Token has been revoked');
    }

    try {
      const payload = this.jwtService.verify<JwtPayload>(refreshTokenValue, {
        secret: this.configService.get<string>('jwt.refreshSecret'),
      });

      // Verify user still exists and is active
      const user = await this.usersService.findByEmail(payload.email);
      if (!user) {
        throw new UnauthorizedException('User no longer exists');
      }

      // Blacklist the old refresh token (rotate tokens)
      const remainingTtl = payload.exp - Math.floor(Date.now() / 1000);
      if (remainingTtl > 0) {
        await this.redisService.blacklistToken(refreshTokenValue, remainingTtl);
      }

      const newPayload: Omit<JwtPayload, 'iat' | 'exp'> = {
        sub: payload.sub,
        email: payload.email,
        role: payload.role,
        locationId: payload.locationId,
      };

      const accessToken = this.jwtService.sign(newPayload);
      const newRefreshToken = this.jwtService.sign(newPayload, {
        secret: this.configService.get<string>('jwt.refreshSecret'),
        expiresIn: this.configService.get<string>('jwt.refreshExpiry', '7d') as StringValue,
      });

      return {
        access_token: accessToken,
        refresh_token: newRefreshToken,
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  async logout(refreshTokenValue: string) {
    try {
      const payload = this.jwtService.verify<JwtPayload>(refreshTokenValue, {
        secret: this.configService.get<string>('jwt.refreshSecret'),
      });

      // Blacklist the refresh token for its remaining TTL
      const remainingTtl = payload.exp - Math.floor(Date.now() / 1000);
      if (remainingTtl > 0) {
        await this.redisService.blacklistToken(refreshTokenValue, remainingTtl);
      }
    } catch {
      // Token is already expired or invalid — no-op, logout is still successful
    }

    return { message: 'Logged out successfully' };
  }
}

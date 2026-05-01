import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { createHash } from 'crypto';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly client: Redis;

  constructor(private readonly configService: ConfigService) {
    this.client = new Redis({
      host: this.configService.get<string>('redis.host', 'localhost'),
      port: this.configService.get<number>('redis.port', 6379),
      password: this.configService.get<string>('redis.password') || undefined,
    });
  }

  /** Hash a token for safe storage as a Redis key */
  hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  /** Add a refresh token to the blacklist with a TTL (seconds) */
  async blacklistToken(token: string, ttlSeconds: number): Promise<void> {
    const key = `blacklist:refresh:${this.hashToken(token)}`;
    await this.client.set(key, '1', 'EX', ttlSeconds);
  }

  /** Check if a refresh token has been blacklisted */
  async isTokenBlacklisted(token: string): Promise<boolean> {
    const key = `blacklist:refresh:${this.hashToken(token)}`;
    const result = await this.client.get(key);
    return result !== null;
  }

  onModuleDestroy() {
    this.client.disconnect();
  }
}

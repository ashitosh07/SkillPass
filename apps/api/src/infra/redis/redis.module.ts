import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { AttemptLimitedCodeService } from './attempt-limited-code.service';
import { REDIS } from './redis.token';

export { REDIS };

@Global()
@Module({
  providers: [
    {
      provide: REDIS,
      inject: [ConfigService],
      useFactory: (config: ConfigService): Redis => {
        const url = config.get<string>('redis.url') ?? 'redis://localhost:6379';
        // maxRetriesPerRequest null so the client keeps retrying rather than throwing
        // on transient blips; connection is established lazily in the background.
        return new Redis(url, { maxRetriesPerRequest: null });
      },
    },
    AttemptLimitedCodeService,
  ],
  exports: [REDIS, AttemptLimitedCodeService],
})
export class RedisModule {}

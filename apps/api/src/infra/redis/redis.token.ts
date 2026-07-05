/**
 * DI token for the shared ioredis client, in its own file so it can be imported
 * by both redis.module.ts and anything the module itself provides (e.g.
 * AttemptLimitedCodeService) without a circular import between the two.
 */
export const REDIS = Symbol('REDIS');

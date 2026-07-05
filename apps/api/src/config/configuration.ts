export default () => ({
  port: parseInt(process.env.PORT ?? '3001', 10),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  // Comma-separated allow-list, e.g. "https://skillpass.in,https://admin.skillpass.in".
  // Defaults to the local web app's dev origin so `pnpm dev` keeps working out of the box.
  corsOrigins: (process.env.CORS_ORIGIN ?? 'http://localhost:3005')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET ?? 'dev-access-secret-change-me',
    accessTtl: parseInt(process.env.JWT_ACCESS_TTL ?? '900', 10),
    refreshTtlDays: parseInt(process.env.JWT_REFRESH_TTL_DAYS ?? '30', 10),
  },
  redis: {
    url: process.env.REDIS_URL ?? 'redis://localhost:6379',
  },
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID ?? '',
  },
  otp: {
    ttlSeconds: parseInt(process.env.OTP_TTL_SECONDS ?? '300', 10),
    length: parseInt(process.env.OTP_LENGTH ?? '6', 10),
    maxAttempts: parseInt(process.env.OTP_MAX_ATTEMPTS ?? '5', 10),
    resendSeconds: parseInt(process.env.OTP_RESEND_SECONDS ?? '30', 10),
    requestsPerWindow: parseInt(process.env.OTP_REQUESTS_PER_WINDOW ?? '3', 10),
    windowSeconds: parseInt(process.env.OTP_WINDOW_SECONDS ?? '600', 10),
  },
});

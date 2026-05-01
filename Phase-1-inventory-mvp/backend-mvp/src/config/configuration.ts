export default () => ({
  nodeEnv: process.env.NODE_ENV,
  port: parseInt(process.env.PORT ?? '3000', 10),
  database: {
    authUrl: process.env.AUTH_DB_URL,
    inventoryUrl: process.env.INVENTORY_DB_URL,
    inventoryReplicaUrl: process.env.INVENTORY_DB_REPLICA_URL,
  },
  redis: {
    host: process.env.REDIS_HOST,
    port: parseInt(process.env.REDIS_PORT ?? '6379', 10),
    password: process.env.REDIS_PASSWORD,
  },
  jwt: {
    secret: process.env.JWT_SECRET,
    expiry: process.env.JWT_EXPIRY ?? '15m',
    refreshSecret: process.env.JWT_REFRESH_SECRET,
    refreshExpiry: process.env.JWT_REFRESH_EXPIRY ?? '7d',
  },
  pinelabs: {
    merchantId: process.env.PINELABS_MERCHANT_ID,
    securityToken: process.env.PINELABS_SECURITY_TOKEN,
    allowedTerminalIps: (process.env.PINELABS_ALLOWED_TERMINAL_IPS ?? '').split(','),
    mockMode: process.env.PINELABS_MOCK_MODE === 'true',
  },
  reports: {
    storagePath: process.env.REPORT_STORAGE_PATH ?? './storage/reports',
    dailyCron: process.env.DAILY_REPORT_CRON ?? '59 23 * * *',
    lowStockCron: process.env.LOW_STOCK_CHECK_CRON ?? '0 * * * *',
  },
  app: {
    adjustmentApprovalThreshold: parseInt(
      process.env.STOCK_ADJUSTMENT_APPROVAL_THRESHOLD ?? '10', 10
    ),
  },
});

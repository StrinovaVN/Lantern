import { databaseDriver } from '@/src/lib/database/driver';

const envVars = {
  DISCORD_BOT_TOKEN: /[\w-]{24}\.[\w-]{6}\.[\w-]{38}/,
  ...(databaseDriver === 'mongodb' && {
    MONGODB_URI: /^mongodb(?:\+srv)?:\/\/.+/,
    MONGODB_NAME: /^[\w-]+$/
  }),
  ACCESS_KEY: /\S/,
  RATE_LIMIT_KEY: /\S/,
  KV_TOKEN_ENCRYPTION_SECRET: /^[\w]{64}$/,
  NODE_ENV: /^(development|production)$/
};

const optionalEnvVars = ['ACCESS_KEY', 'RATE_LIMIT_KEY'];

if (process.env.ACCESS_KEY && process.env.ACCESS_KEY === process.env.RATE_LIMIT_KEY) {
  throw new Error('ACCESS_KEY and RATE_LIMIT_KEY must be different.');
}

for (const [key, regex] of Object.entries(envVars)) {
  const value = process.env[key];
  if (regex && !regex.test(value || '')) {
    if (optionalEnvVars.includes(key) && !value) continue;

    logger.warn(`Environment variable ${key} has an invalid value.`);
  };
}

import * as Joi from 'joi';

export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'staging', 'production')
    .required(),
  PORT: Joi.number().default(3000),
  AUTH_DB_URL: Joi.string().required(),
  INVENTORY_DB_URL: Joi.string().required(),
  INVENTORY_DB_REPLICA_URL: Joi.string().required(),
  REDIS_HOST: Joi.string().required(),
  REDIS_PORT: Joi.number().default(6379),
  JWT_SECRET: Joi.string().min(32).required(),
  JWT_REFRESH_SECRET: Joi.string().min(32).required(),
  PINELABS_MERCHANT_ID: Joi.string().when('PINELABS_MOCK_MODE', {
    is: 'true',
    otherwise: Joi.required(),
  }),
});

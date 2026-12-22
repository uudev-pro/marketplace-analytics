export interface AppConfig {
  DATABASE_URL: string;
  PORT: number;
  WRITE_LIMIT_PER_MINUTE: number;
}

function positiveInteger(name: string, value: unknown, fallback: number): number {
  if (value === undefined || value === '') return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`${name} must be a positive integer`);
  }
  return parsed;
}

export function validateConfig(env: Record<string, unknown>): AppConfig {
  if (typeof env.DATABASE_URL !== 'string' || env.DATABASE_URL === '') {
    throw new Error('DATABASE_URL is required');
  }
  return {
    DATABASE_URL: env.DATABASE_URL,
    PORT: positiveInteger('PORT', env.PORT, 3001),
    WRITE_LIMIT_PER_MINUTE: positiveInteger(
      'WRITE_LIMIT_PER_MINUTE',
      env.WRITE_LIMIT_PER_MINUTE,
      30,
    ),
  };
}

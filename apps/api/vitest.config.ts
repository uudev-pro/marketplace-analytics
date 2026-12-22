import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    globalSetup: ['test/global-setup.ts'],
    // All files share one PostgreSQL database.
    fileParallelism: false,
    env: {
      DATABASE_URL:
        process.env.TEST_DATABASE_URL ??
        'postgresql://analytics:analytics@localhost:5433/analytics_test',
      WRITE_LIMIT_PER_MINUTE: '1000',
    },
  },
});

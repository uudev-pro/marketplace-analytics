import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    // `prisma generate` runs without a database, for example during the image build.
    url: process.env.DATABASE_URL ?? '',
  },
});

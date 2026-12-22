import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import type { AppConfig } from './common/config.js';
import { configureApp, setupSwagger } from './configure-app.js';

const app = await NestFactory.create<NestExpressApplication>(AppModule);
configureApp(app);
setupSwagger(app);

const config = app.get<ConfigService<AppConfig, true>>(ConfigService);
await app.listen(config.get('PORT', { infer: true }));

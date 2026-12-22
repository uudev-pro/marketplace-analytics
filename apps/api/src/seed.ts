import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { DemoService } from './demo/demo.service.js';

const app = await NestFactory.createApplicationContext(AppModule);
try {
  await app.get(DemoService).seedIfEmpty();
} finally {
  await app.close();
}

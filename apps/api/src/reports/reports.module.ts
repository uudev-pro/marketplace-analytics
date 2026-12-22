import { Module } from '@nestjs/common';
import { ReportsController } from './reports.controller.js';
import { ReportsService } from './reports.service.js';
import { SqlRunner } from './sql-runner.service.js';

@Module({
  controllers: [ReportsController],
  providers: [ReportsService, SqlRunner],
  exports: [ReportsService],
})
export class ReportsModule {}

import { Module } from '@nestjs/common';
import { SalesLedgerService } from './sales-ledger.service.js';

@Module({
  providers: [SalesLedgerService],
  exports: [SalesLedgerService],
})
export class SalesLedgerModule {}

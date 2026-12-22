import { Injectable } from '@nestjs/common';
import type { SyncScenario } from '../marketplace-adapter.js';
import { readFixture } from '../read-fixture.js';
import type { WbAdStatsResponse, WbReportRow } from './wildberries.types.js';

/** Stands in for the Wildberries API with prepared answers. */
@Injectable()
export class WildberriesClient {
  salesReport(scenario: SyncScenario): Promise<WbReportRow[]> {
    return readFixture(new URL(`./fixtures/sales-report.${scenario}.json`, import.meta.url));
  }

  adStats(): Promise<WbAdStatsResponse> {
    return readFixture(new URL('./fixtures/ad-stats.json', import.meta.url));
  }
}

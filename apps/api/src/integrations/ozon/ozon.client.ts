import { Injectable } from '@nestjs/common';
import { readFixture } from '../read-fixture.js';
import type { OzonAccrualsResponse, OzonAdStatsResponse } from './ozon.types.js';

/**
 * Stands in for the Ozon API with prepared answers. Ozon has nothing to correct in the demo, so
 * every scenario gets the same data.
 */
@Injectable()
export class OzonClient {
  accruals(): Promise<OzonAccrualsResponse> {
    return readFixture(new URL('./fixtures/accruals.json', import.meta.url));
  }

  adStats(): Promise<OzonAdStatsResponse> {
    return readFixture(new URL('./fixtures/ad-stats.json', import.meta.url));
  }
}

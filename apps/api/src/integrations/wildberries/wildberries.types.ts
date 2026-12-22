/**
 * The part of Wildberries answers the prototype reads. Field names follow the official
 * documentation: `POST /api/finance/v1/sales-reports/detailed` and
 * `GET /api/advert/v4/fullstats`.
 */
export interface WbReportRow {
  reportId: number;
  rrdId: number;
  currency: string;
  nmId: number;
  docTypeName: string;
  /** Reason for the row: the sale itself, its delivery and so on. */
  sellerOperName: string;
  quantity: number;
  /** Decimal rubles, as every amount in the report. */
  retailPriceWithDisc: string;
  /** What the seller receives for the row after the commission. */
  forPay: string;
  deliveryAmount: number;
  deliveryService: string;
  orderDt: string;
  saleDt: string;
  /** Order id, the same in all rows of one order. */
  srid: string;
}

export interface WbAdStatsRow {
  advertId: number;
  nmId: number;
  date: string;
  placement: string;
  conversionType: string;
  currency: string;
  views: number;
  clicks: number;
  orders: number;
  sum: number;
}

export interface WbAdStatsResponse {
  rows: WbAdStatsRow[];
}

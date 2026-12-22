/**
 * The part of Ozon answers the prototype reads. Field names follow the official documentation:
 * Seller API `POST /v1/finance/accrual/by-day` and Performance API
 * `POST /api/client/statistics/products/sku`.
 */
export type OzonMoney = {
  /** Decimal rubles. Withheld amounts are negative. */
  amount: string;
  currency: string;
};

export interface OzonPostingProduct {
  sku: number;
  quantity: number;
  commission: {
    seller_price: OzonMoney;
    sale_amount: OzonMoney;
    sale_commission: OzonMoney;
  };
  delivery: { total_accrued: OzonMoney };
}

export interface OzonAccrual {
  accrual_id: number;
  accrued_category: string;
  date: string;
  /** Posting number for accruals of the POSTING category. */
  unit_number: string;
  posting?: { delivery_schema: string; products: OzonPostingProduct[] };
  total_amount: OzonMoney;
}

export interface OzonAccrualsResponse {
  accruals: OzonAccrual[];
  last_id: string;
}

export interface OzonAdStatsRow {
  campaignId: string;
  date: string;
  sku: string;
  views: string;
  clicks: string;
  orders: string;
  expense: string;
}

export interface OzonAdStatsResponse {
  rows: OzonAdStatsRow[];
}

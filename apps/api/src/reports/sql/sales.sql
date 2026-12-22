-- $1 from, $2 to (both inclusive), $3 product id or null, $4 marketplace code or null, $5 limit, $6 offset
WITH page AS (
  SELECT s.*, m.code AS marketplace_code, m.name AS marketplace_name
  FROM sales s
  JOIN marketplaces m ON m.id = s.marketplace_id
  WHERE s.sold_on BETWEEN $1::date AND $2::date
    AND ($3::int IS NULL OR s.product_id = $3::int)
    AND ($4::text IS NULL OR m.code = $4::text)
  ORDER BY s.sold_on DESC, s.created_at DESC, s.id DESC
  LIMIT $5::int OFFSET $6::int
),
cogs AS (
  SELECT sale_id, SUM(qty * unit_cost) AS amount
  FROM sale_allocations
  WHERE sale_id IN (SELECT id FROM page)
  GROUP BY sale_id
),
expenses AS (
  SELECT sale_id,
         SUM(amount)                                         AS amount,
         SUM(amount) FILTER (WHERE type = 'commission')      AS commission,
         SUM(amount) FILTER (WHERE type = 'logistics')       AS logistics,
         SUM(amount) FILTER (WHERE type = 'ads')             AS ads
  FROM sale_expenses
  WHERE sale_id IN (SELECT id FROM page)
  GROUP BY sale_id
)
SELECT s.id                                   AS "id",
       s.sold_on::text                        AS "soldOn",
       s.marketplace_code                     AS "marketplaceCode",
       s.marketplace_name                     AS "marketplaceName",
       p.id                                   AS "productId",
       p.sku                                  AS "sku",
       p.name                                 AS "productName",
       s.source::text                         AS "source",
       s.external_id                          AS "externalId",
       s.qty                                  AS "qty",
       s.unit_price                           AS "unitPrice",
       s.uncovered_qty                        AS "uncoveredQty",
       (s.qty * s.unit_price)::bigint         AS "revenue",
       COALESCE(c.amount, 0)::bigint          AS "cogs",
       COALESCE(e.amount, 0)::bigint          AS "expenses",
       COALESCE(e.commission, 0)::bigint      AS "commission",
       COALESCE(e.logistics, 0)::bigint       AS "logistics",
       COALESCE(e.ads, 0)::bigint             AS "ads"
FROM page s
JOIN products p ON p.id = s.product_id
LEFT JOIN cogs c ON c.sale_id = s.id
LEFT JOIN expenses e ON e.sale_id = s.id
ORDER BY s.sold_on DESC, s.created_at DESC, s.id DESC;

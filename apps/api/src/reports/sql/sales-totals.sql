-- $1 from, $2 to (both inclusive), $3 product id or null, $4 marketplace code or null
WITH cogs AS (
  SELECT sale_id, SUM(qty * unit_cost) AS amount
  FROM sale_allocations
  GROUP BY sale_id
),
expenses AS (
  SELECT sale_id,
         SUM(amount)                                         AS amount,
         SUM(amount) FILTER (WHERE type = 'commission')      AS commission,
         SUM(amount) FILTER (WHERE type = 'logistics')       AS logistics,
         SUM(amount) FILTER (WHERE type = 'ads')             AS ads
  FROM sale_expenses
  GROUP BY sale_id
)
SELECT COUNT(*)::bigint                                        AS "count",
       COALESCE(SUM(s.qty), 0)::bigint                         AS "qty",
       COALESCE(SUM(s.qty * s.unit_price), 0)::bigint          AS "revenue",
       COALESCE(SUM(c.amount), 0)::bigint                      AS "cogs",
       COALESCE(SUM(e.amount), 0)::bigint                      AS "expenses",
       COALESCE(SUM(e.commission), 0)::bigint                  AS "commission",
       COALESCE(SUM(e.logistics), 0)::bigint                   AS "logistics",
       COALESCE(SUM(e.ads), 0)::bigint                         AS "ads"
FROM sales s
JOIN marketplaces m ON m.id = s.marketplace_id
LEFT JOIN cogs c ON c.sale_id = s.id
LEFT JOIN expenses e ON e.sale_id = s.id
WHERE s.sold_on BETWEEN $1::date AND $2::date
  AND ($3::int IS NULL OR s.product_id = $3::int)
  AND ($4::text IS NULL OR m.code = $4::text);

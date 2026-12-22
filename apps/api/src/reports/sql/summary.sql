-- $1 from, $2 to (both inclusive)
WITH cogs AS (
  SELECT sale_id, SUM(qty * unit_cost) AS amount
  FROM sale_allocations
  GROUP BY sale_id
),
expenses AS (
  SELECT sale_id, SUM(amount) AS amount
  FROM sale_expenses
  GROUP BY sale_id
)
SELECT COUNT(*)::bigint                                        AS "salesCount",
       COALESCE(SUM(s.qty), 0)::bigint                         AS "qty",
       COALESCE(SUM(s.qty * s.unit_price), 0)::bigint          AS "revenue",
       COALESCE(SUM(c.amount), 0)::bigint                      AS "cogs",
       COALESCE(SUM(e.amount), 0)::bigint                      AS "expenses",
       COUNT(*) FILTER (WHERE s.uncovered_qty > 0)::bigint     AS "uncoveredSales",
       COALESCE(SUM(s.uncovered_qty), 0)::bigint               AS "uncoveredQty"
FROM sales s
LEFT JOIN cogs c ON c.sale_id = s.id
LEFT JOIN expenses e ON e.sale_id = s.id
WHERE s.sold_on BETWEEN $1::date AND $2::date;

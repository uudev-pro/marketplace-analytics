-- $1 from, $2 to (both inclusive)
-- Lots and expenses are summed per sale before the join, otherwise rows multiply and totals inflate.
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
SELECT p.id                                                    AS "id",
       p.sku                                                   AS "sku",
       p.name                                                  AS "name",
       SUM(s.qty)::bigint                                      AS "qty",
       SUM(s.qty * s.unit_price)::bigint                       AS "revenue",
       SUM(COALESCE(c.amount, 0))::bigint                      AS "cogs",
       SUM(COALESCE(e.amount, 0))::bigint                      AS "expenses",
       SUM(s.uncovered_qty)::bigint                            AS "uncoveredQty"
FROM sales s
JOIN products p ON p.id = s.product_id
LEFT JOIN cogs c ON c.sale_id = s.id
LEFT JOIN expenses e ON e.sale_id = s.id
WHERE s.sold_on BETWEEN $1::date AND $2::date
GROUP BY p.id, p.sku, p.name
ORDER BY SUM(s.qty * s.unit_price - COALESCE(c.amount, 0) - COALESCE(e.amount, 0)) DESC, p.name;

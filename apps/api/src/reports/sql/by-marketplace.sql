-- $1 from, $2 to (both inclusive)
-- Starts from marketplaces: a marketplace without sales in the period is still compared.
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
SELECT m.code                                                  AS "code",
       m.name                                                  AS "name",
       COALESCE(SUM(s.qty), 0)::bigint                         AS "qty",
       COALESCE(SUM(s.qty * s.unit_price), 0)::bigint          AS "revenue",
       COALESCE(SUM(c.amount), 0)::bigint                      AS "cogs",
       COALESCE(SUM(e.amount), 0)::bigint                      AS "expenses",
       COALESCE(SUM(s.uncovered_qty), 0)::bigint               AS "uncoveredQty"
FROM marketplaces m
LEFT JOIN sales s ON s.marketplace_id = m.id AND s.sold_on BETWEEN $1::date AND $2::date
LEFT JOIN cogs c ON c.sale_id = s.id
LEFT JOIN expenses e ON e.sale_id = s.id
GROUP BY m.id, m.code, m.name
ORDER BY COALESCE(SUM(s.qty * s.unit_price - COALESCE(c.amount, 0) - COALESCE(e.amount, 0)), 0) DESC, m.id;

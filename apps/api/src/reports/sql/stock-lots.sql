-- $1 date; stock at the end of that day
-- A sale never takes goods from a later receipt, so allocations of sales up to the date are exact.
WITH sold AS (
  SELECT a.receipt_id, SUM(a.qty) AS qty
  FROM sale_allocations a
  JOIN sales s ON s.id = a.sale_id
  WHERE s.sold_on <= $1::date
  GROUP BY a.receipt_id
)
SELECT p.id                                                          AS "productId",
       p.sku                                                         AS "sku",
       p.name                                                        AS "name",
       r.id                                                          AS "receiptId",
       r.received_on::text                                           AS "receivedOn",
       (r.qty - COALESCE(sold.qty, 0))::bigint                       AS "qty",
       r.unit_cost                                                   AS "unitCost",
       ((r.qty - COALESCE(sold.qty, 0)) * r.unit_cost)::bigint       AS "amount"
FROM receipts r
JOIN products p ON p.id = r.product_id
LEFT JOIN sold ON sold.receipt_id = r.id
WHERE r.received_on <= $1::date
  AND r.qty > COALESCE(sold.qty, 0)
ORDER BY p.name, p.id, r.received_on, r.created_at, r.id;

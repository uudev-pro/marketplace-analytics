-- $1 from, $2 to (both inclusive)
SELECT e.type::text            AS "type",
       SUM(e.amount)::bigint   AS "amount"
FROM sale_expenses e
JOIN sales s ON s.id = e.sale_id
WHERE s.sold_on BETWEEN $1::date AND $2::date
GROUP BY e.type
ORDER BY SUM(e.amount) DESC, e.type;

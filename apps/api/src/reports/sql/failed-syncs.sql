-- Marketplaces whose latest finished run failed
SELECT latest.*
FROM (
  SELECT DISTINCT ON (r.marketplace_id)
         r.id              AS "runId",
         m.code            AS "marketplace",
         m.name            AS "name",
         r.finished_at     AS "finishedAt",
         r.status::text    AS "status"
  FROM sync_runs r
  JOIN marketplaces m ON m.id = r.marketplace_id
  WHERE r.status <> 'running'
  ORDER BY r.marketplace_id, r.started_at DESC, r.id DESC
) latest
WHERE latest.status = 'failed';

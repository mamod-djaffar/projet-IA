BEGIN;

CREATE INDEX confirmation_alerts_by_terminal_date
  ON nova.confirmation_alerts (created_at DESC)
  WHERE reason IN ('failed', 'expired');

CREATE OR REPLACE FUNCTION nova.operational_queue_status()
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
  SELECT CASE
    WHEN EXISTS (
      SELECT 1 FROM nova.confirmation_queue q
      WHERE q.state = 'uncertain' OR (q.state = 'sending' AND EXISTS (
        SELECT 1 FROM nova.confirmation_attempts a WHERE a.request_reference = q.request_reference
          AND a.state = 'sending' AND a.started_at <= now() - interval '5 minutes'
      )) OR (q.state = 'accepted' AND q.created_at <= now() - interval '24 hours' AND EXISTS (
        SELECT 1 FROM nova.confirmation_attempts a WHERE a.request_reference = q.request_reference
          AND a.state = 'accepted' AND (a.delivery_state IS NULL OR a.delivery_state = 'deferred')
      ))
    ) THEN 'incertain'
    -- Trois passages possibles de la sonde à cinq minutes. L’alerte interne
    -- reste consultable après la fin de cette fenêtre de notification.
    WHEN EXISTS (
      SELECT 1 FROM nova.confirmation_alerts a
      WHERE a.reason IN ('failed', 'expired')
        AND a.created_at > now() - interval '15 minutes'
    ) THEN 'echec'
    WHEN EXISTS (
      SELECT 1 FROM nova.confirmation_queue q WHERE q.state = 'pending'
        AND coalesce(q.next_attempt_at, q.created_at) <= now() - interval '5 minutes'
    ) THEN 'retard'
    ELSE 'ok'
  END;
$$;

COMMIT;

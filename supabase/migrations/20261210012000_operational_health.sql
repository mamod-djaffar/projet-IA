BEGIN;

CREATE ROLE nova_operational_reader NOLOGIN NOBYPASSRLS;
GRANT USAGE ON SCHEMA nova TO nova_operational_reader;

CREATE FUNCTION nova.operational_queue_status()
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
    WHEN EXISTS (
      SELECT 1 FROM nova.confirmation_queue q WHERE q.state = 'pending'
        AND coalesce(q.next_attempt_at, q.created_at) <= now() - interval '5 minutes'
    ) THEN 'retard'
    ELSE 'ok'
  END;
$$;

REVOKE ALL ON FUNCTION nova.operational_queue_status() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION nova.operational_queue_status() TO nova_operational_reader;

COMMIT;

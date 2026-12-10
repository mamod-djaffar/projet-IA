BEGIN;

CREATE ROLE nova_confirmation_worker NOLOGIN NOBYPASSRLS;
GRANT USAGE ON SCHEMA nova TO nova_confirmation_worker;

ALTER TABLE nova.confirmation_queue ADD COLUMN next_attempt_at timestamptz;
ALTER TABLE nova.confirmation_attempts
  DROP CONSTRAINT confirmation_attempts_state_check,
  ADD CHECK (state IN ('queued', 'sending', 'accepted', 'failed', 'uncertain')),
  ADD COLUMN automatic_number smallint CHECK (automatic_number BETWEEN 1 AND 3),
  ADD COLUMN provider_id text UNIQUE CHECK (char_length(provider_id) BETWEEN 1 AND 200),
  ADD COLUMN check_after timestamptz,
  ADD COLUMN manual_actor text,
  ADD COLUMN manual_actor_id uuid,
  ADD COLUMN requested_at timestamptz,
  ADD CHECK ((manual_actor IS NULL) = (requested_at IS NULL)),
  ADD CHECK ((manual_actor IS NULL) = (manual_actor_id IS NULL)),
  ADD CHECK (manual_actor IS NULL OR automatic_number IS NULL),
  ADD CHECK (state <> 'queued' OR manual_actor IS NOT NULL);
GRANT SELECT (manual_actor, requested_at) ON nova.confirmation_attempts TO nova_internal;
CREATE UNIQUE INDEX confirmation_automatic_number
  ON nova.confirmation_attempts (request_reference, automatic_number) WHERE automatic_number IS NOT NULL;
CREATE UNIQUE INDEX confirmation_one_active_attempt
  ON nova.confirmation_attempts (request_reference) WHERE state IN ('queued', 'sending', 'uncertain');
CREATE INDEX confirmation_pending_by_due
  ON nova.confirmation_queue (coalesce(next_attempt_at, created_at), request_reference) WHERE state = 'pending';

CREATE TABLE nova.confirmation_alerts (
  request_reference text NOT NULL REFERENCES nova.confirmation_queue(request_reference),
  reason text NOT NULL CHECK (reason IN ('uncertain', 'failed', 'expired')),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  PRIMARY KEY (request_reference, reason)
);
ALTER TABLE nova.confirmation_alerts ENABLE ROW LEVEL SECURITY;
GRANT SELECT (request_reference, reason, created_at) ON nova.confirmation_alerts TO nova_internal;
CREATE POLICY admin_reads_confirmation_alerts ON nova.confirmation_alerts FOR SELECT TO nova_internal
  USING (nova.is_active_admin());

CREATE FUNCTION nova.conclude_confirmation_failure(p_reference text, p_number integer, p_retry boolean)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  next_at timestamptz;
  limit_at timestamptz;
BEGIN
  SELECT q.created_at + interval '24 hours' INTO limit_at
  FROM nova.confirmation_queue q WHERE q.request_reference = p_reference;
  IF p_retry AND p_number < 3 THEN
    next_at := clock_timestamp() + CASE WHEN p_number = 1 THEN interval '5 minutes' ELSE interval '1 hour' END;
    IF next_at < limit_at THEN
      UPDATE nova.confirmation_queue q SET state = 'pending', next_attempt_at = next_at
      WHERE q.request_reference = p_reference;
      RETURN;
    END IF;
  END IF;
  UPDATE nova.confirmation_queue q SET state = 'failed', next_attempt_at = NULL
  WHERE q.request_reference = p_reference;
  INSERT INTO nova.confirmation_alerts (request_reference, reason) VALUES (p_reference, 'failed')
  ON CONFLICT DO NOTHING;
END;
$$;
REVOKE ALL ON FUNCTION nova.conclude_confirmation_failure(text, integer, boolean) FROM PUBLIC;

CREATE FUNCTION nova.request_manual_confirmation(p_id uuid, p_reference text, p_previous uuid)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  actor_id uuid := nullif(current_setting('nova.user_id', true), '')::uuid;
  actor text;
  job_state text;
  previous_id uuid;
  existing nova.confirmation_attempts%ROWTYPE;
BEGIN
  SELECT u.email INTO actor FROM nova.profiles p JOIN auth.users u ON u.id = p.auth_user_id
  WHERE p.auth_user_id = actor_id
    AND p.state = 'active' AND p.role = 'admin' FOR SHARE OF p;
  IF actor IS NULL THEN RETURN 'forbidden'; END IF;
  IF p_id IS NULL THEN RETURN 'invalid'; END IF;
  SELECT q.state INTO job_state FROM nova.confirmation_queue q
  WHERE q.request_reference = p_reference FOR UPDATE;
  IF NOT FOUND THEN RETURN 'missing'; END IF;

  SELECT * INTO existing FROM nova.confirmation_attempts WHERE id = p_id;
  IF FOUND THEN
    IF existing.request_reference = p_reference AND existing.manual_actor_id = actor_id THEN RETURN 'saved'; END IF;
    RETURN 'conflict';
  END IF;
  SELECT a.id INTO previous_id FROM nova.confirmation_attempts a WHERE a.request_reference = p_reference
  ORDER BY coalesce(a.requested_at, a.started_at) DESC, a.id DESC LIMIT 1;
  IF job_state <> 'failed' OR previous_id IS DISTINCT FROM p_previous THEN RETURN 'conflict'; END IF;

  INSERT INTO nova.confirmation_attempts (id, request_reference, state, manual_actor, manual_actor_id, requested_at)
  VALUES (p_id, p_reference, 'queued', actor, actor_id, clock_timestamp())
  ON CONFLICT (id) DO NOTHING;
  IF NOT FOUND THEN RETURN 'conflict'; END IF;
  UPDATE nova.confirmation_queue SET state = 'pending', next_attempt_at = NULL WHERE request_reference = p_reference;
  RETURN 'saved';
END;
$$;
REVOKE ALL ON FUNCTION nova.request_manual_confirmation(uuid, text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION nova.request_manual_confirmation(uuid, text, uuid) TO nova_internal;

CREATE FUNCTION nova.reserve_confirmation(p_recipient text DEFAULT NULL, p_reference text DEFAULT NULL)
RETURNS TABLE (attempt_id uuid, reference text, recipient text, support_email text, deadline timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  job nova.confirmation_queue%ROWTYPE;
  tries integer;
  contact text;
  send_by timestamptz;
BEGIN
  SELECT s.email INTO contact FROM nova.support_settings AS s;
  IF contact IS NULL THEN RETURN; END IF;

  SELECT q.* INTO job FROM nova.confirmation_queue AS q
  WHERE q.state = 'pending' AND (q.created_at + interval '24 hours' > clock_timestamp() OR EXISTS (
    SELECT 1 FROM nova.confirmation_attempts a WHERE a.request_reference = q.request_reference AND a.state = 'queued'
  ))
    AND coalesce(q.next_attempt_at, q.created_at) <= clock_timestamp()
    AND (p_reference IS NULL OR q.request_reference = p_reference)
    AND (p_recipient IS NULL OR EXISTS (SELECT 1 FROM nova.requests r WHERE r.reference = q.request_reference AND r.email = p_recipient))
  ORDER BY coalesce(q.next_attempt_at, q.created_at), q.request_reference
  LIMIT 1 FOR UPDATE SKIP LOCKED;
  IF NOT FOUND THEN RETURN; END IF;

  UPDATE nova.confirmation_attempts a SET state = 'sending', started_at = clock_timestamp()
  WHERE a.request_reference = job.request_reference AND a.state = 'queued'
  RETURNING a.id, a.started_at + interval '5 minutes' INTO attempt_id, send_by;
  IF NOT FOUND THEN
    SELECT count(*)::integer INTO tries FROM nova.confirmation_attempts AS a
    WHERE a.request_reference = job.request_reference AND a.automatic_number IS NOT NULL;
    IF tries >= 3 THEN RETURN; END IF;
    INSERT INTO nova.confirmation_attempts AS a (request_reference, state, automatic_number)
    VALUES (job.request_reference, 'sending', tries + 1) RETURNING a.id INTO attempt_id;
    send_by := job.created_at + interval '24 hours';
  END IF;

  UPDATE nova.confirmation_queue AS q SET state = 'sending', next_attempt_at = NULL
  WHERE q.request_reference = job.request_reference;
  RETURN QUERY SELECT attempt_id, r.reference, r.email, contact, send_by
  FROM nova.requests AS r WHERE r.reference = job.request_reference;
END;
$$;

CREATE FUNCTION nova.finish_confirmation(p_id uuid, p_result text, p_provider_id text)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  job nova.confirmation_queue%ROWTYPE;
  attempt nova.confirmation_attempts%ROWTYPE;
  seen_at timestamptz;
BEGIN
  IF p_result IS NULL OR p_result NOT IN ('accepted', 'retryable', 'failed', 'uncertain')
    OR (p_result = 'accepted' AND coalesce(btrim(p_provider_id), '') = '') THEN
    RAISE EXCEPTION 'Résultat d’envoi invalide';
  END IF;

  -- Toutes les opérations concurrentes verrouillent la file avant la tentative.
  SELECT q.* INTO job FROM nova.confirmation_queue AS q
  JOIN nova.confirmation_attempts AS a USING (request_reference)
  WHERE a.id = p_id FOR UPDATE OF q;
  IF NOT FOUND THEN RETURN false; END IF;
  SELECT a.* INTO attempt FROM nova.confirmation_attempts AS a WHERE a.id = p_id;
  IF (attempt.automatic_number IS NULL AND attempt.manual_actor IS NULL) OR attempt.state NOT IN ('sending', 'uncertain')
    OR job.state NOT IN ('sending', 'uncertain')
    OR (attempt.state = 'uncertain' AND p_result = 'uncertain') THEN RETURN false; END IF;
  seen_at := clock_timestamp();

  UPDATE nova.confirmation_attempts AS a SET
    state = CASE WHEN p_result = 'retryable' THEN 'failed' ELSE p_result END,
    provider_id = coalesce(p_provider_id, a.provider_id),
    accepted_at = CASE WHEN p_result = 'accepted' THEN seen_at END
  WHERE a.id = p_id;

  IF p_result IN ('retryable', 'failed') THEN
    PERFORM nova.conclude_confirmation_failure(job.request_reference, attempt.automatic_number, p_result = 'retryable');
    RETURN true;
  END IF;

  UPDATE nova.confirmation_queue AS q SET
    state = p_result, next_attempt_at = NULL
  WHERE q.request_reference = job.request_reference;
  IF p_result = 'uncertain' THEN
    INSERT INTO nova.confirmation_alerts (request_reference, reason)
    VALUES (job.request_reference, 'uncertain')
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN true;
END;
$$;

CREATE FUNCTION nova.claim_confirmation_checks(p_recipient text DEFAULT NULL, p_reference text DEFAULT NULL)
RETURNS TABLE (attempt_id uuid, reference text, recipient text, started_at timestamptz, provider_id text, linked_ids text[])
LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
  WITH candidates AS (
    SELECT a.id FROM nova.confirmation_attempts a
    WHERE (a.state = 'uncertain' OR (a.state = 'accepted' AND (a.delivery_state IS NULL OR a.delivery_state = 'deferred')))
      AND (a.automatic_number IS NOT NULL OR a.manual_actor IS NOT NULL)
      AND coalesce(a.check_after, a.started_at) <= clock_timestamp()
      AND (p_reference IS NULL OR a.request_reference = p_reference)
      AND (p_recipient IS NULL OR EXISTS (SELECT 1 FROM nova.requests r WHERE r.reference = a.request_reference AND r.email = p_recipient))
    ORDER BY coalesce(a.check_after, a.started_at), a.id
    LIMIT 10 FOR UPDATE SKIP LOCKED
  ), claimed AS (
    UPDATE nova.confirmation_attempts a SET check_after = clock_timestamp() + interval '1 minute'
    FROM candidates WHERE a.id = candidates.id
    RETURNING a.id, a.request_reference, a.started_at, a.provider_id
  )
  SELECT c.id, r.reference, r.email, c.started_at, c.provider_id,
         ARRAY(SELECT a.provider_id FROM nova.confirmation_attempts a
               WHERE a.request_reference = r.reference AND a.id <> c.id AND a.provider_id IS NOT NULL)
  FROM claimed c JOIN nova.requests r ON r.reference = c.request_reference;
$$;

CREATE FUNCTION nova.observe_confirmation(p_id uuid, p_provider_id text, p_result text, p_count integer, p_reported_at timestamptz)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  job nova.confirmation_queue%ROWTYPE;
  attempt nova.confirmation_attempts%ROWTYPE;
BEGIN
  IF p_result IS NULL OR p_result NOT IN ('deferred','delivered','failed','retryable')
    OR p_count IS NULL OR p_count < 0 OR p_reported_at IS NULL THEN RETURN false; END IF;
  SELECT q.* INTO job FROM nova.confirmation_queue q
  JOIN nova.confirmation_attempts a USING (request_reference) WHERE a.id = p_id FOR UPDATE OF q;
  IF NOT FOUND OR job.state <> 'accepted' THEN RETURN false; END IF;
  SELECT * INTO attempt FROM nova.confirmation_attempts WHERE id = p_id;
  IF attempt.provider_id IS NULL OR attempt.provider_id IS DISTINCT FROM p_provider_id OR attempt.state <> 'accepted'
    OR attempt.delivery_state IN ('delivered', 'failed') OR attempt.observed_at > p_reported_at
    OR attempt.provider_attempt_count > p_count THEN RETURN false; END IF;
  UPDATE nova.confirmation_attempts a SET
    delivery_state = CASE WHEN p_result = 'retryable' THEN 'failed' ELSE p_result END,
    provider_attempt_count = p_count, observed_at = p_reported_at
  WHERE a.id = p_id;
  IF p_result IN ('retryable', 'failed') THEN
    PERFORM nova.conclude_confirmation_failure(job.request_reference, attempt.automatic_number, p_result = 'retryable');
  END IF;
  RETURN true;
END;
$$;

CREATE FUNCTION nova.sweep_confirmation_queue(p_recipient text DEFAULT NULL, p_reference text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  job record;
BEGIN
  FOR job IN
    SELECT q.request_reference, q.state
    FROM nova.confirmation_queue AS q
    WHERE ((q.state = 'pending' AND q.created_at + interval '24 hours' <= clock_timestamp()
      AND NOT EXISTS (SELECT 1 FROM nova.confirmation_attempts a
                      WHERE a.request_reference = q.request_reference AND a.state = 'queued'))
       OR (q.state = 'sending' AND EXISTS (
         SELECT 1 FROM nova.confirmation_attempts AS a WHERE a.request_reference = q.request_reference
           AND a.state = 'sending' AND a.started_at + interval '5 minutes' <= clock_timestamp()
       )))
    AND (p_reference IS NULL OR q.request_reference = p_reference)
    AND (p_recipient IS NULL OR EXISTS (SELECT 1 FROM nova.requests r WHERE r.reference = q.request_reference AND r.email = p_recipient))
    ORDER BY q.created_at, q.request_reference
    LIMIT 100 FOR UPDATE SKIP LOCKED
  LOOP
    UPDATE nova.confirmation_queue AS q SET
      state = CASE WHEN job.state = 'pending' THEN 'failed' ELSE 'uncertain' END, next_attempt_at = NULL
    WHERE q.request_reference = job.request_reference;
    IF job.state = 'sending' THEN
      UPDATE nova.confirmation_attempts AS a SET state = 'uncertain'
      WHERE a.request_reference = job.request_reference AND a.state = 'sending';
    END IF;
    INSERT INTO nova.confirmation_alerts (request_reference, reason)
    VALUES (job.request_reference, CASE WHEN job.state = 'pending' THEN 'expired' ELSE 'uncertain' END)
    ON CONFLICT DO NOTHING;
  END LOOP;
  INSERT INTO nova.confirmation_alerts (request_reference, reason)
  SELECT q.request_reference, 'expired' FROM nova.confirmation_queue q
  WHERE q.state = 'accepted' AND q.created_at + interval '24 hours' <= clock_timestamp()
    AND (p_reference IS NULL OR q.request_reference = p_reference)
    AND (p_recipient IS NULL OR EXISTS (SELECT 1 FROM nova.requests r WHERE r.reference = q.request_reference AND r.email = p_recipient))
    AND EXISTS (
      SELECT 1 FROM nova.confirmation_attempts a WHERE a.request_reference = q.request_reference
        AND a.manual_actor IS NULL AND a.state = 'accepted'
        AND (a.delivery_state IS NULL OR a.delivery_state = 'deferred')
    )
    AND NOT EXISTS (
      SELECT 1 FROM nova.confirmation_alerts alert WHERE alert.request_reference = q.request_reference AND alert.reason = 'expired'
    )
  LIMIT 100 ON CONFLICT DO NOTHING;
END;
$$;

REVOKE ALL ON FUNCTION nova.reserve_confirmation(text, text), nova.finish_confirmation(uuid, text, text),
  nova.sweep_confirmation_queue(text, text), nova.claim_confirmation_checks(text, text),
  nova.observe_confirmation(uuid, text, text, integer, timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION nova.reserve_confirmation(text, text), nova.finish_confirmation(uuid, text, text),
  nova.sweep_confirmation_queue(text, text), nova.claim_confirmation_checks(text, text),
  nova.observe_confirmation(uuid, text, text, integer, timestamptz) TO nova_confirmation_worker;

COMMIT;

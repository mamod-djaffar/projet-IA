BEGIN;

CREATE TABLE nova.confirmation_attempts (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  request_reference text NOT NULL REFERENCES nova.confirmation_queue(request_reference),
  started_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  state text NOT NULL CHECK (state IN ('sending', 'accepted', 'failed', 'uncertain')),
  accepted_at timestamptz,
  provider_attempt_count integer CHECK (provider_attempt_count >= 0),
  delivery_state text CHECK (delivery_state IN ('deferred', 'delivered', 'failed')),
  observed_at timestamptz,
  CHECK ((delivery_state IS NULL AND observed_at IS NULL) OR (delivery_state IS NOT NULL AND observed_at IS NOT NULL))
);
CREATE INDEX confirmation_attempts_by_request ON nova.confirmation_attempts (request_reference, started_at, id);
ALTER TABLE nova.confirmation_attempts ENABLE ROW LEVEL SECURITY;

CREATE POLICY admin_reads_confirmation_queue ON nova.confirmation_queue FOR SELECT TO nova_internal
  USING (EXISTS (SELECT 1 FROM nova.profiles WHERE role = 'admin' AND state = 'active'));
CREATE POLICY admin_reads_confirmation_attempts ON nova.confirmation_attempts FOR SELECT TO nova_internal
  USING (EXISTS (SELECT 1 FROM nova.profiles WHERE role = 'admin' AND state = 'active'));

GRANT SELECT (request_reference, state) ON nova.confirmation_queue TO nova_internal;
GRANT SELECT (id, request_reference, started_at, state, accepted_at, provider_attempt_count, delivery_state, observed_at)
  ON nova.confirmation_attempts TO nova_internal;

COMMIT;

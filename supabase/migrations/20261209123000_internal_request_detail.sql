-- Lecture du dépôt original et des événements de la demande (story 1.6).
BEGIN;

GRANT SELECT (email, phone, description) ON nova.requests TO nova_internal;

CREATE POLICY active_team_reads_request_events ON nova.request_events FOR SELECT TO nova_internal
  USING (EXISTS (SELECT 1 FROM nova.profiles WHERE state = 'active' AND role IN ('collaborator', 'admin')));
GRANT SELECT (id, request_reference, kind, new_status, actor_source, created_at)
  ON nova.request_events TO nova_internal;
CREATE INDEX request_events_by_request ON nova.request_events (request_reference, created_at, id);

COMMIT;

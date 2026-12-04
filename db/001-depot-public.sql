BEGIN;

CREATE SCHEMA nova;
REVOKE ALL ON SCHEMA nova FROM PUBLIC;

-- Accorder ce rôle au compte de connexion du serveur, jamais au navigateur.
CREATE ROLE nova_deposit NOLOGIN;
GRANT USAGE ON SCHEMA nova TO nova_deposit;

CREATE TABLE nova.categories (
  id text PRIMARY KEY,
  name text NOT NULL,
  active boolean NOT NULL DEFAULT true
);

INSERT INTO nova.categories (id, name) VALUES
  ('informations', 'Informations'),
  ('technique', 'Problème technique'),
  ('rendez-vous', 'Rendez-vous'),
  ('administratif', 'Administratif'),
  ('autre', 'Autre');

CREATE TABLE nova.support_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  email text NOT NULL
);

CREATE TABLE nova.requests (
  reference text PRIMARY KEY DEFAULT ('NS-' || upper(replace(gen_random_uuid()::text, '-', ''))),
  submission_key uuid NOT NULL UNIQUE,
  category_id text NOT NULL REFERENCES nova.categories (id),
  name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  subject text NOT NULL,
  description text NOT NULL,
  status text NOT NULL DEFAULT 'Nouvelle',
  version integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE nova.request_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  request_reference text NOT NULL REFERENCES nova.requests (reference),
  kind text NOT NULL,
  new_status text NOT NULL,
  actor_source text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE nova.confirmation_queue (
  request_reference text PRIMARY KEY REFERENCES nova.requests (reference),
  state text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Identifiants réseau hachés. Les entrées expirées sont purgées au dépôt suivant.
CREATE TABLE nova.deposit_counts (
  network_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX ON nova.deposit_counts (network_key, created_at);
CREATE INDEX ON nova.deposit_counts (created_at);

CREATE VIEW nova.active_categories AS
  SELECT id, name FROM nova.categories WHERE active;

GRANT SELECT ON nova.active_categories, nova.support_settings TO nova_deposit;
ALTER TABLE nova.requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE nova.request_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE nova.confirmation_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE nova.deposit_counts ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION nova.submit_request(
  p_key uuid, p_network_key text, p_category text,
  p_name text, p_email text, p_phone text, p_subject text, p_description text
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp
AS $$
DECLARE
  previous nova.requests%ROWTYPE;
  created_reference text;
  window_start timestamptz;
  recent_count integer;
  retry_at timestamptz;
BEGIN
  -- Une deuxième opération pour le même dépôt doit attendre la première.
  PERFORM pg_advisory_xact_lock(1, hashtext(p_key::text));
  SELECT * INTO previous FROM nova.requests WHERE submission_key = p_key;
  IF FOUND THEN
    IF (previous.category_id, previous.name, previous.email, previous.phone,
        previous.subject, previous.description)
        IS DISTINCT FROM (p_category, p_name, p_email, p_phone, p_subject, p_description) THEN
      RETURN jsonb_build_object('status', 'conflict');
    END IF;
    RETURN jsonb_build_object('status', 'ok', 'reference', previous.reference);
  END IF;

  -- Le verrou empêche une désactivation de catégorie pendant la création.
  PERFORM 1 FROM nova.categories WHERE id = p_category AND active FOR SHARE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('status', 'category');
  END IF;

  PERFORM pg_advisory_xact_lock(2, hashtext(p_network_key));
  window_start := clock_timestamp() - interval '10 minutes';
  DELETE FROM nova.deposit_counts WHERE created_at <= window_start;
  SELECT count(*), min(created_at) + interval '10 minutes'
    INTO recent_count, retry_at FROM nova.deposit_counts
    WHERE network_key = p_network_key AND created_at > window_start;
  IF recent_count >= 5 THEN
    RETURN jsonb_build_object('status', 'limited',
      'retryAfter', greatest(1, ceil(extract(epoch FROM retry_at - clock_timestamp()))::integer));
  END IF;

  INSERT INTO nova.requests (submission_key, category_id, name, email, phone, subject, description)
    VALUES (p_key, p_category, p_name, p_email, p_phone, p_subject, p_description)
    RETURNING reference INTO created_reference;
  INSERT INTO nova.request_events (request_reference, kind, new_status, actor_source)
    VALUES (created_reference, 'creation', 'Nouvelle', 'public');
  INSERT INTO nova.confirmation_queue (request_reference) VALUES (created_reference);
  INSERT INTO nova.deposit_counts (network_key) VALUES (p_network_key);

  RETURN jsonb_build_object('status', 'ok', 'reference', created_reference);
END;
$$;

REVOKE ALL ON FUNCTION nova.submit_request(uuid, text, text, text, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION nova.submit_request(uuid, text, text, text, text, text, text, text) TO nova_deposit;

COMMIT;

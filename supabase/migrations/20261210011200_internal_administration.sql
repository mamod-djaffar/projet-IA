BEGIN;

ALTER TABLE nova.profiles ADD COLUMN reconnect_after timestamptz;
GRANT SELECT (reconnect_after) ON nova.profiles TO nova_internal;

CREATE TABLE nova.admin_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id uuid NOT NULL,
  operation text NOT NULL,
  target_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE nova.admin_events ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION nova.is_active_admin() RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
  SELECT EXISTS (
    SELECT 1 FROM nova.profiles
    WHERE auth_user_id = nullif(current_setting('nova.user_id', true), '')::uuid
      AND role = 'admin' AND state = 'active'
  );
$$;
REVOKE ALL ON FUNCTION nova.is_active_admin() FROM PUBLIC;

CREATE FUNCTION nova.check_reconnected_session(p_session uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
  SELECT EXISTS (
    SELECT 1 FROM nova.profiles AS p
    JOIN auth.sessions AS s ON s.user_id = p.auth_user_id AND s.id = p_session
    WHERE p.auth_user_id = nullif(current_setting('nova.user_id', true), '')::uuid
      AND s.created_at > p.reconnect_after
  );
$$;
REVOKE ALL ON FUNCTION nova.check_reconnected_session(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION nova.check_reconnected_session(uuid) TO nova_internal;

CREATE FUNCTION nova.list_team()
RETURNS TABLE (id uuid, email text, role text, state text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
  SELECT p.auth_user_id, u.email::text, p.role, p.state
  FROM nova.profiles AS p JOIN auth.users AS u ON u.id = p.auth_user_id
  WHERE nova.is_active_admin()
  ORDER BY lower(u.email), p.auth_user_id;
$$;

CREATE FUNCTION nova.change_team_access(p_target uuid, p_role text, p_state text, p_operation text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  previous nova.profiles%ROWTYPE;
  next_role text;
  next_state text;
BEGIN
  PERFORM pg_advisory_xact_lock(5, 1);
  IF NOT nova.is_active_admin() THEN RETURN 'forbidden'; END IF;
  SELECT * INTO previous FROM nova.profiles WHERE auth_user_id = p_target;
  IF NOT FOUND THEN RETURN 'missing'; END IF;
  IF (previous.role, previous.state) IS DISTINCT FROM (p_role, p_state) THEN RETURN 'conflict'; END IF;
  IF previous.state = 'pending' THEN RETURN 'invalid'; END IF;

  next_role := CASE p_operation WHEN 'admin' THEN 'admin' WHEN 'collaborator' THEN 'collaborator' ELSE previous.role END;
  next_state := CASE p_operation WHEN 'disable' THEN 'disabled' WHEN 'enable' THEN 'active' ELSE previous.state END;
  IF p_operation IS NULL OR p_operation NOT IN ('admin', 'collaborator', 'disable', 'enable')
    OR (next_role, next_state) = (previous.role, previous.state) THEN RETURN 'invalid'; END IF;
  IF previous.role = 'admin' AND previous.state = 'active' AND (next_role <> 'admin' OR next_state <> 'active')
    AND NOT EXISTS (SELECT 1 FROM nova.profiles WHERE role = 'admin' AND state = 'active' AND auth_user_id <> p_target) THEN
    RETURN 'last-admin';
  END IF;

  UPDATE nova.profiles SET role = next_role, state = next_state,
    reconnect_after = CASE WHEN previous.state <> next_state THEN clock_timestamp() ELSE previous.reconnect_after END
  WHERE auth_user_id = p_target;
  INSERT INTO nova.admin_events(actor_id, operation, target_id)
  VALUES (current_setting('nova.user_id')::uuid, 'team.' || p_operation, p_target::text);
  RETURN 'saved';
END;
$$;

CREATE FUNCTION nova.category_label(p_name text) RETURNS text
LANGUAGE sql IMMUTABLE STRICT SET search_path = pg_catalog, pg_temp AS $$
  SELECT btrim(regexp_replace(translate(p_name, U&'\00A0\202F', '  '), '[[:space:]]+', ' ', 'g'));
$$;
REVOKE ALL ON FUNCTION nova.category_label(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION nova.category_label(text) TO nova_internal, nova_deposit;
CREATE UNIQUE INDEX categories_active_label_unique ON nova.categories (lower(nova.category_label(name))) WHERE active;
GRANT SELECT (active) ON nova.categories TO nova_internal;
GRANT SELECT (email) ON nova.support_settings TO nova_internal;
ALTER TABLE nova.support_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_reads_support ON nova.support_settings FOR SELECT TO nova_deposit USING (true);
CREATE POLICY admin_reads_support ON nova.support_settings FOR SELECT TO nova_internal USING (nova.is_active_admin());
GRANT EXECUTE ON FUNCTION nova.is_active_admin() TO nova_internal;

CREATE FUNCTION nova.change_category(p_id text, p_operation text, p_name text, p_old_name text, p_old_active boolean)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  previous nova.categories%ROWTYPE;
  label text;
  active_next boolean;
  target text;
BEGIN
  PERFORM pg_advisory_xact_lock(5, 1);
  IF NOT nova.is_active_admin() THEN RETURN 'forbidden'; END IF;
  IF p_operation IS NULL OR p_operation NOT IN ('add', 'rename', 'disable', 'enable') THEN RETURN 'invalid'; END IF;
  target := p_id;
  IF p_operation <> 'add' THEN
    SELECT * INTO previous FROM nova.categories WHERE id = p_id;
    IF NOT FOUND THEN RETURN 'missing'; END IF;
    IF (previous.name, previous.active) IS DISTINCT FROM (p_old_name, p_old_active) THEN RETURN 'conflict'; END IF;
    IF (p_operation = 'disable' AND NOT previous.active) OR (p_operation = 'enable' AND previous.active) THEN RETURN 'invalid'; END IF;
  END IF;
  label := CASE WHEN p_operation = 'disable' THEN previous.name ELSE nova.category_label(p_name) END;
  IF label IS NULL OR char_length(label) NOT BETWEEN 1 AND 120 THEN RETURN 'invalid'; END IF;
  active_next := p_operation IN ('add', 'enable') OR (p_operation = 'rename' AND previous.active);
  IF p_operation = 'disable' AND NOT EXISTS (SELECT 1 FROM nova.categories WHERE active AND id <> p_id) THEN RETURN 'last-active'; END IF;
  IF active_next AND EXISTS (SELECT 1 FROM nova.categories WHERE active AND id IS DISTINCT FROM p_id
                         AND lower(nova.category_label(name)) = lower(label)) THEN RETURN 'duplicate'; END IF;
  IF p_operation = 'add' THEN
    target := 'categorie-' || gen_random_uuid()::text;
    INSERT INTO nova.categories (id, name) VALUES (target, label);
  ELSE
    UPDATE nova.categories SET name = label, active = active_next WHERE id = p_id;
  END IF;
  INSERT INTO nova.admin_events(actor_id, operation, target_id)
  VALUES (current_setting('nova.user_id')::uuid, 'category.' || p_operation, target);
  RETURN 'saved';
END;
$$;

CREATE FUNCTION nova.change_support(p_email text, p_old_email text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  previous text;
BEGIN
  PERFORM pg_advisory_xact_lock(5, 1);
  IF NOT nova.is_active_admin() THEN RETURN 'forbidden'; END IF;
  IF p_email IS NULL OR char_length(p_email) > 254 OR p_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' THEN
    RETURN 'invalid';
  END IF;
  SELECT email INTO previous FROM nova.support_settings;
  IF previous IS DISTINCT FROM p_old_email THEN RETURN 'conflict'; END IF;
  IF previous = p_email THEN RETURN 'saved'; END IF;
  INSERT INTO nova.support_settings (email) VALUES (p_email) ON CONFLICT (id) DO UPDATE SET email = excluded.email;
  INSERT INTO nova.admin_events(actor_id, operation, target_id)
  VALUES (current_setting('nova.user_id')::uuid, 'support.change', 'public');
  RETURN 'saved';
END;
$$;

REVOKE ALL ON FUNCTION nova.list_team(), nova.change_team_access(uuid, text, text, text),
  nova.change_category(text, text, text, text, boolean), nova.change_support(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION nova.list_team(), nova.change_team_access(uuid, text, text, text),
  nova.change_category(text, text, text, text, boolean), nova.change_support(text, text) TO nova_internal;

COMMIT;

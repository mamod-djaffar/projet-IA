-- Prérequis : le schéma nova de db/001-depot-public.sql est déjà installé.
BEGIN;

CREATE ROLE nova_internal NOLOGIN NOBYPASSRLS;
GRANT USAGE ON SCHEMA nova TO nova_internal;

CREATE TABLE nova.profiles (
  auth_user_id uuid PRIMARY KEY REFERENCES auth.users(id),
  role text NOT NULL CHECK (role IN ('collaborator', 'admin')),
  state text NOT NULL CHECK (state IN ('pending', 'active', 'disabled'))
);
ALTER TABLE nova.profiles ENABLE ROW LEVEL SECURITY;
GRANT SELECT (auth_user_id, role, state) ON nova.profiles TO nova_internal;

-- Cette valeur transactionnelle est fournie exclusivement par le serveur,
-- après vérification de la session auprès de Supabase Auth.
CREATE POLICY own_profile ON nova.profiles FOR SELECT TO nova_internal
  USING (auth_user_id = NULLIF(current_setting('nova.user_id', true), '')::uuid);

CREATE POLICY active_team_reads_requests ON nova.requests FOR SELECT TO nova_internal
  USING (EXISTS (SELECT 1 FROM nova.profiles WHERE state = 'active' AND role IN ('collaborator', 'admin')));
GRANT SELECT (reference, subject, name, category_id, status, created_at)
  ON nova.requests TO nova_internal;
GRANT SELECT (id, name) ON nova.categories TO nova_internal;
CREATE INDEX requests_recent_first ON nova.requests (created_at DESC, reference DESC);

CREATE TABLE nova.login_attempts (
  id uuid PRIMARY KEY,
  address_key text NOT NULL,
  account_key text NOT NULL,
  expires_at timestamptz NOT NULL,
  failed boolean NOT NULL DEFAULT false
);
ALTER TABLE nova.login_attempts ENABLE ROW LEVEL SECURITY;
CREATE INDEX login_attempts_address ON nova.login_attempts (address_key, expires_at);
CREATE INDEX login_attempts_account ON nova.login_attempts (account_key, expires_at);
CREATE INDEX login_attempts_expiry ON nova.login_attempts (expires_at);

CREATE FUNCTION nova.reserve_login(p_id uuid, p_address text, p_account text)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  checked_at timestamptz;
  address_limit timestamptz;
  account_limit timestamptz;
BEGIN
  -- Toutes les tentatives prennent les verrous dans le même ordre, y compris
  -- lorsque des adresses réseau différentes essaient le même compte.
  PERFORM pg_advisory_xact_lock(3, hashtext(p_address));
  PERFORM pg_advisory_xact_lock(4, hashtext(p_account));
  checked_at := clock_timestamp();
  DELETE FROM nova.login_attempts WHERE expires_at <= checked_at;

  SELECT expires_at INTO address_limit FROM nova.login_attempts
    WHERE address_key = p_address AND expires_at > checked_at
    ORDER BY expires_at DESC OFFSET 9 LIMIT 1;
  SELECT expires_at INTO account_limit FROM nova.login_attempts
    WHERE account_key = p_account AND expires_at > checked_at
    ORDER BY expires_at DESC OFFSET 9 LIMIT 1;
  IF address_limit IS NOT NULL OR account_limit IS NOT NULL THEN
    RETURN greatest(1, ceil(extract(epoch FROM (greatest(address_limit, account_limit) - checked_at)))::integer);
  END IF;

  INSERT INTO nova.login_attempts(id, address_key, account_key, expires_at)
    VALUES (p_id, p_address, p_account, checked_at + interval '45 seconds');
  RETURN 0;
END;
$$;

CREATE FUNCTION nova.finish_login(p_id uuid, p_failed boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
BEGIN
  IF p_failed THEN
    UPDATE nova.login_attempts SET failed = true, expires_at = clock_timestamp() + interval '15 minutes'
      WHERE id = p_id AND NOT failed;
  ELSE
    DELETE FROM nova.login_attempts WHERE id = p_id AND NOT failed;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION nova.reserve_login(uuid, text, text), nova.finish_login(uuid, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION nova.reserve_login(uuid, text, text), nova.finish_login(uuid, boolean) TO nova_internal;

CREATE FUNCTION nova.bootstrap_first_admin(p_user uuid)
RETURNS void LANGUAGE plpgsql SET search_path = pg_catalog, pg_temp AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(5, 1);
  IF EXISTS (SELECT 1 FROM nova.profiles WHERE role = 'admin') THEN
    RAISE EXCEPTION 'Un profil administrateur existe déjà';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_user AND email_confirmed_at IS NOT NULL
                 AND COALESCE(encrypted_password, '') <> '') THEN
    RAISE EXCEPTION 'Un compte Auth confirmé avec un mot de passe est requis';
  END IF;
  INSERT INTO nova.profiles(auth_user_id, role, state) VALUES (p_user, 'admin', 'active');
END;
$$;
REVOKE ALL ON FUNCTION nova.bootstrap_first_admin(uuid) FROM PUBLIC;

COMMIT;

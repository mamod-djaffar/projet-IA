BEGIN;

CREATE TABLE nova.team_invitations (
  email text PRIMARY KEY,
  role text NOT NULL CHECK (role IN ('admin', 'collaborator')),
  marker uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  command uuid NOT NULL,
  retry_after timestamptz NOT NULL,
  actor_id uuid NOT NULL
);
ALTER TABLE nova.team_invitations ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION nova.reserve_team_invite(p_email text, p_role text, p_retry boolean)
RETURNS TABLE (result text, marker uuid, command uuid, confirmed boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  invitation nova.team_invitations%ROWTYPE;
  actor uuid := nullif(current_setting('nova.user_id', true), '')::uuid;
  account record;
BEGIN
  IF NOT nova.is_active_admin() THEN RETURN QUERY SELECT 'forbidden', NULL::uuid, NULL::uuid, false; RETURN; END IF;
  IF p_email IS NULL OR char_length(p_email) > 254 OR p_email <> lower(p_email)
    OR p_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'
    OR p_role IS NULL OR p_role NOT IN ('admin', 'collaborator') THEN
    RETURN QUERY SELECT 'invalid', NULL::uuid, NULL::uuid, false; RETURN;
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('nova/invitation/' || p_email, 0));
  PERFORM 1 FROM nova.profiles p WHERE p.auth_user_id = actor AND p.state = 'active' AND p.role = 'admin' FOR SHARE;
  IF NOT FOUND THEN RETURN QUERY SELECT 'forbidden', NULL::uuid, NULL::uuid, false; RETURN; END IF;

  SELECT * INTO invitation FROM nova.team_invitations i WHERE i.email = p_email;
  SELECT u.id, u.raw_user_meta_data->>'nova_invitation' AS tag, u.email_confirmed_at, p.state INTO account
  FROM auth.users u LEFT JOIN nova.profiles p ON p.auth_user_id = u.id WHERE lower(u.email) = p_email;
  IF (account.id IS NOT NULL AND (
       invitation.marker IS NULL OR account.tag IS DISTINCT FROM invitation.marker::text
       OR (account.state IS NOT NULL AND (account.state <> 'pending' OR NOT p_retry))
     )) OR (invitation.role IS NOT NULL AND invitation.role <> p_role) THEN
    RETURN QUERY SELECT 'duplicate', NULL::uuid, NULL::uuid, false; RETURN;
  END IF;
  IF invitation.retry_after > clock_timestamp() THEN
    RETURN QUERY SELECT 'wait', NULL::uuid, NULL::uuid, false; RETURN;
  END IF;
  INSERT INTO nova.team_invitations AS i (email, role, command, retry_after, actor_id)
  VALUES (p_email, p_role, gen_random_uuid(), clock_timestamp() + interval '1 minute', actor)
  ON CONFLICT (email) DO UPDATE SET command = excluded.command, retry_after = excluded.retry_after, actor_id = excluded.actor_id
  RETURNING i.* INTO invitation;
  RETURN QUERY SELECT 'reserved', invitation.marker, invitation.command, account.email_confirmed_at IS NOT NULL;
END;
$$;

CREATE FUNCTION nova.finish_team_invite(p_email text, p_command uuid)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  invitation nova.team_invitations%ROWTYPE;
  account uuid;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('nova/invitation/' || p_email, 0));
  SELECT * INTO invitation FROM nova.team_invitations i
  WHERE i.email = p_email AND i.command = p_command AND i.actor_id = nullif(current_setting('nova.user_id', true), '')::uuid;
  IF NOT FOUND THEN RETURN false; END IF;

  SELECT u.id INTO account FROM auth.users u
  WHERE lower(u.email) = invitation.email AND u.raw_user_meta_data->>'nova_invitation' = invitation.marker::text;
  IF NOT FOUND THEN RETURN false; END IF;
  INSERT INTO nova.profiles (auth_user_id, role, state) VALUES (account, invitation.role, 'pending')
  ON CONFLICT (auth_user_id) DO NOTHING;
  IF FOUND THEN
    INSERT INTO nova.admin_events(actor_id, operation, target_id)
    VALUES (invitation.actor_id, 'team.invite', account::text);
  END IF;
  RETURN true;
END;
$$;

CREATE FUNCTION nova.password_recovery_address(p_email text, p_target uuid DEFAULT NULL)
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
  SELECT u.email::text FROM auth.users u JOIN nova.profiles p ON p.auth_user_id = u.id
  WHERE p.state = 'active' AND
    ((p_target IS NULL AND lower(u.email) = p_email) OR (p.auth_user_id = p_target AND nova.is_active_admin()));
$$;

CREATE FUNCTION nova.prepare_team_password(p_flow text, p_session uuid)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  account uuid := nullif(current_setting('nova.user_id', true), '')::uuid;
  invitation nova.team_invitations%ROWTYPE;
BEGIN
  IF p_flow IS NULL OR p_flow NOT IN ('invite', 'recovery') OR NOT EXISTS (
    SELECT 1 FROM auth.sessions s WHERE s.user_id = account AND s.id = p_session
  ) THEN RETURN false; END IF;
  SELECT i.* INTO invitation FROM nova.team_invitations i JOIN auth.users u ON i.email = lower(u.email)
  WHERE u.id = account AND u.email_confirmed_at IS NOT NULL AND i.marker::text = u.raw_user_meta_data->>'nova_invitation';
  IF FOUND THEN
    INSERT INTO nova.profiles (auth_user_id, role, state) VALUES (account, invitation.role, 'pending')
    ON CONFLICT (auth_user_id) DO NOTHING;
    IF FOUND THEN
      INSERT INTO nova.admin_events(actor_id, operation, target_id)
      VALUES (invitation.actor_id, 'team.invite', account::text);
    END IF;
  END IF;
  RETURN EXISTS (
    SELECT 1 FROM nova.profiles p JOIN auth.sessions s ON s.user_id = p.auth_user_id AND s.id = p_session
    WHERE p.auth_user_id = account AND s.created_at > coalesce(p.reconnect_after, '-infinity'::timestamptz)
      AND ((p.state = 'pending' AND invitation.marker IS NOT NULL) OR (p.state = 'active' AND p_flow = 'recovery'))
  );
END;
$$;

CREATE FUNCTION nova.complete_team_password(p_flow text, p_session uuid)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  account uuid := nullif(current_setting('nova.user_id', true), '')::uuid;
BEGIN
  UPDATE nova.profiles p SET state = 'active', reconnect_after = clock_timestamp()
  WHERE p.auth_user_id = account AND p_flow IN ('invite', 'recovery') AND EXISTS (
    SELECT 1 FROM auth.sessions s WHERE s.user_id = account AND s.id = p_session
      AND s.created_at > coalesce(p.reconnect_after, '-infinity'::timestamptz)
  ) AND EXISTS (
    SELECT 1 FROM auth.users u WHERE u.id = account AND u.email_confirmed_at IS NOT NULL
      AND coalesce(u.encrypted_password, '') <> ''
      AND ((p.state = 'active' AND p_flow = 'recovery') OR (p.state = 'pending' AND EXISTS (
        SELECT 1 FROM nova.team_invitations i WHERE i.email = lower(u.email)
          AND i.marker::text = u.raw_user_meta_data->>'nova_invitation'
      )))
  );
  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION nova.reserve_team_invite(text, text, boolean), nova.finish_team_invite(text, uuid),
  nova.password_recovery_address(text, uuid), nova.prepare_team_password(text, uuid), nova.complete_team_password(text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION nova.reserve_team_invite(text, text, boolean), nova.finish_team_invite(text, uuid),
  nova.password_recovery_address(text, uuid), nova.prepare_team_password(text, uuid), nova.complete_team_password(text, uuid) TO nova_internal;

COMMIT;

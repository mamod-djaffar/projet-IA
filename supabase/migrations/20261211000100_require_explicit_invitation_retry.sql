BEGIN;

-- Une reservation existante exige un renvoi explicite, meme avant la creation du profil.
CREATE OR REPLACE FUNCTION nova.reserve_team_invite(p_email text, p_role text, p_retry boolean)
RETURNS TABLE (result text, marker uuid, command uuid, confirmed boolean)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  invitation nova.team_invitations%ROWTYPE;
  actor uuid := nullif(current_setting('nova.user_id', true), '')::uuid;
  account record;
BEGIN
  IF NOT nova.is_active_admin() THEN RETURN QUERY SELECT 'forbidden', NULL::uuid, NULL::uuid, false; RETURN; END IF;
  IF p_retry IS NULL OR p_email IS NULL OR char_length(p_email) > 254 OR p_email <> lower(p_email)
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
  IF NOT p_retry AND invitation.marker IS NOT NULL THEN
    RETURN QUERY SELECT 'duplicate', NULL::uuid, NULL::uuid, false; RETURN;
  END IF;
  IF p_retry AND invitation.marker IS NULL THEN
    RETURN QUERY SELECT 'missing', NULL::uuid, NULL::uuid, false; RETURN;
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

COMMIT;

-- Stories 1.7 et 1.8. À appliquer après la migration du détail.
BEGIN;

ALTER TABLE nova.request_events
  ADD COLUMN previous_status text,
  ADD COLUMN actor_user_id uuid REFERENCES nova.profiles(auth_user_id),
  ADD COLUMN actor_label text,
  ADD COLUMN comment text CHECK (char_length(comment) <= 1000);

GRANT SELECT (version) ON nova.requests TO nova_internal;
GRANT SELECT (previous_status, actor_label, comment) ON nova.request_events TO nova_internal;

CREATE FUNCTION nova.record_treatment(p_reference text, p_version integer, p_target text, p_comment text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
DECLARE
  actor_id uuid := NULLIF(current_setting('nova.user_id', true), '')::uuid;
  actor_email text;
  old_status text;
  old_version integer;
  -- Les mêmes espaces que trim() dans le formulaire, sans altérer un texte saisi.
  blank_chars constant text := U&'\0009\000A\000B\000C\000D\0020\00A0\1680\2000\2001\2002\2003\2004\2005\2006\2007\2008\2009\200A\2028\2029\202F\205F\3000\FEFF';
  is_blank boolean := coalesce(btrim(p_comment, blank_chars), '') = '';
BEGIN
  -- Aucun accès en écriture directe au rôle web. La procédure recontrôle et
  -- verrouille le profil, de sorte qu'un retrait d'accès concurrent soit ordonné.
  SELECT utilisateur.email INTO actor_email
  FROM nova.profiles AS profil JOIN auth.users AS utilisateur ON utilisateur.id = profil.auth_user_id
  WHERE profil.auth_user_id = actor_id AND profil.state = 'active'
    AND profil.role IN ('collaborator', 'admin')
  FOR SHARE OF profil;
  IF NOT FOUND OR actor_email IS NULL THEN RETURN 'forbidden'; END IF;

  SELECT statut.status, statut.version INTO old_status, old_version FROM nova.requests AS statut
  WHERE statut.reference = p_reference FOR UPDATE;
  IF NOT FOUND THEN RETURN 'missing'; END IF;
  IF old_version IS DISTINCT FROM p_version THEN RETURN 'conflict'; END IF;
  IF p_target IS NULL OR NOT (
    (old_status = 'Nouvelle' AND p_target IN ('En cours', 'Traitée')) OR
    (old_status = 'En cours' AND p_target = 'Traitée') OR
    (old_status = 'Traitée' AND p_target = 'En cours')
  ) THEN RETURN 'invalid-transition'; END IF;
  IF char_length(p_comment) > 1000 THEN RETURN 'too-long'; END IF;
  IF p_target = 'Traitée' AND is_blank THEN RETURN 'required'; END IF;

  UPDATE nova.requests SET status = p_target, version = old_version + 1 WHERE reference = p_reference;
  INSERT INTO nova.request_events (request_reference, kind, new_status, actor_source, previous_status, actor_user_id, actor_label, comment)
  VALUES (p_reference, 'status_change', p_target, 'internal', old_status, actor_id, actor_email,
          CASE WHEN is_blank THEN NULL ELSE p_comment END);
  RETURN 'saved';
END;
$$;

REVOKE ALL ON FUNCTION nova.record_treatment(text, integer, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION nova.record_treatment(text, integer, text, text) TO nova_internal;

COMMIT;

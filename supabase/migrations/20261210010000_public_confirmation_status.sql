BEGIN;

-- La référence seule ne permet jamais de consulter l’état d’un dépôt.
CREATE FUNCTION nova.read_confirmation_state(p_reference text, p_submission_key uuid)
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, pg_temp
AS $$
  SELECT CASE q.state
           WHEN 'accepted' THEN 'accepted'
           WHEN 'failed' THEN 'failed'
           ELSE 'pending'
         END
  FROM nova.requests AS r
  JOIN nova.confirmation_queue AS q ON q.request_reference = r.reference
  WHERE r.reference = p_reference AND r.submission_key = p_submission_key;
$$;

REVOKE ALL ON FUNCTION nova.read_confirmation_state(text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION nova.read_confirmation_state(text, uuid) TO nova_deposit;

COMMIT;

BEGIN;

ALTER TABLE nova.confirmation_alerts
  DROP CONSTRAINT confirmation_alerts_reason_check,
  ADD CONSTRAINT confirmation_alerts_reason_check
    CHECK (reason IN ('uncertain', 'failed', 'expired', 'cancelled'));

-- Cette opération d’exploitation reste réservée au propriétaire de la migration.
-- Elle ne passe ni par la réservation d’un envoi ni par le prestataire email.
CREATE FUNCTION nova.cancel_fictitious_confirmations(p_actor uuid, p_references text[])
RETURNS integer
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, pg_temp AS $$
BEGIN
  IF coalesce(cardinality(p_references), 0) NOT BETWEEN 1 AND 8 OR EXISTS (
    SELECT 1 FROM unnest(p_references) AS item(reference)
    GROUP BY reference
    HAVING reference IS NULL OR reference !~ '^NS-[A-F0-9]{32}$' OR count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Lot de références fictives invalide' USING ERRCODE = '22023';
  END IF;

  PERFORM 1 FROM nova.profiles
  WHERE auth_user_id = p_actor AND role = 'admin' AND state = 'active'
  FOR SHARE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Administrateur actif requis' USING ERRCODE = '42501';
  END IF;

  -- Le travailleur d’envoi verrouille lui aussi les entrées de file avant réservation.
  PERFORM q.request_reference FROM nova.confirmation_queue q
  WHERE q.request_reference = ANY(p_references)
  ORDER BY q.request_reference FOR UPDATE;

  IF EXISTS (
    SELECT 1 FROM unnest(p_references) AS item(reference)
    LEFT JOIN nova.confirmation_queue q ON q.request_reference = item.reference
    LEFT JOIN nova.requests r ON r.reference = item.reference
    WHERE q.state IS DISTINCT FROM 'pending'
       OR NOT coalesce(lower(r.email) ~ '@(example[.](test|com|net|org)|[^@]+[.](test|invalid|example))$', false)
       OR EXISTS (SELECT 1 FROM nova.confirmation_attempts a WHERE a.request_reference = item.reference)
  ) THEN
    RAISE EXCEPTION 'Le lot contient une confirmation qui ne peut pas être annulée' USING ERRCODE = '22023';
  END IF;

  UPDATE nova.confirmation_queue
    SET state = 'cancelled', next_attempt_at = NULL
    WHERE request_reference = ANY(p_references);
  INSERT INTO nova.confirmation_alerts(request_reference, reason)
    SELECT reference, 'cancelled' FROM unnest(p_references) AS item(reference);
  INSERT INTO nova.admin_events(actor_id, operation, target_id)
    SELECT p_actor, 'cancel_fictitious_confirmation', reference FROM unnest(p_references) AS item(reference);
  RETURN cardinality(p_references);
END;
$$;

REVOKE ALL ON FUNCTION nova.cancel_fictitious_confirmations(uuid, text[]) FROM PUBLIC,
  nova_deposit, nova_internal, nova_confirmation_worker, nova_operational_reader;

DO $$
DECLARE api_role text;
BEGIN
  FOR api_role IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated', 'service_role')
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION nova.cancel_fictitious_confirmations(uuid, text[]) FROM %I', api_role);
  END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION nova.read_confirmation_state(p_reference text, p_submission_key uuid)
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, pg_temp AS $$
  SELECT CASE q.state
           WHEN 'accepted' THEN 'accepted'
           WHEN 'failed' THEN 'failed'
           WHEN 'cancelled' THEN 'cancelled'
           ELSE 'pending'
         END
  FROM nova.requests AS r
  JOIN nova.confirmation_queue AS q ON q.request_reference = r.reference
  WHERE r.reference = p_reference AND r.submission_key = p_submission_key;
$$;

COMMIT;

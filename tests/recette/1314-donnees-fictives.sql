-- Recette 1.3 et 1.4. Exécuter uniquement après accord, sur la base de recette.
-- Les trois comptes fictifs doivent déjà être créés et confirmés dans Supabase Auth.
BEGIN;

CREATE TEMP TABLE recette_1314_profils ON COMMIT DROP AS
SELECT cible.email, cible.role, cible.state, utilisateur.id AS auth_user_id
FROM (VALUES
  ('nova-recette-1314-admin@example.com', 'admin', 'active'),
  ('nova-recette-1314-collaborateur@example.com', 'collaborator', 'active'),
  ('nova-recette-1314-desactive@example.com', 'collaborator', 'disabled')
) AS cible(email, role, state)
LEFT JOIN auth.users AS utilisateur
  ON lower(utilisateur.email) = cible.email
 AND utilisateur.email_confirmed_at IS NOT NULL
 AND coalesce(utilisateur.encrypted_password, '') <> '';

CREATE TEMP TABLE recette_1314_demandes ON COMMIT DROP AS
SELECT 'NS-1314' || lpad(n::text, 28, '0') AS reference,
       ('71314000-0000-4000-8000-0000000000' || lpad(n::text, 2, '0'))::uuid AS submission_key,
       'informations'::text AS category_id,
       'Visiteur fictif ' || lpad(n::text, 2, '0') AS name,
       'nova-recette-1314-demande-' || lpad(n::text, 2, '0') || '@example.com' AS email,
       '0000000000'::text AS phone,
       'Recette 1.3–1.4 · Demande ' || lpad(n::text, 2, '0') AS subject,
       'Donnée fictive de recette Nova Services.'::text AS description,
       CASE n % 3 WHEN 1 THEN 'Nouvelle' WHEN 2 THEN 'En cours' ELSE 'Traitée' END AS status,
       TIMESTAMPTZ '2026-12-09 08:00:00+01' + n * INTERVAL '1 minute' AS created_at
FROM generate_series(1, 26) AS lot(n);

DO $$
BEGIN
  IF (SELECT count(*) FROM recette_1314_profils) <> 3 OR
     (SELECT count(DISTINCT auth_user_id) FROM recette_1314_profils) <> 3 THEN
    RAISE EXCEPTION 'Les trois comptes fictifs confirmés avec mot de passe sont requis';
  END IF;

  IF EXISTS (SELECT 1 FROM recette_1314_profils AS attendu
    JOIN nova.profiles AS existant USING (auth_user_id)
    WHERE (existant.role, existant.state) IS DISTINCT FROM (attendu.role, attendu.state)) THEN
    RAISE EXCEPTION 'Un profil de recette existe avec des droits différents';
  END IF;

  IF EXISTS (SELECT 1 FROM recette_1314_demandes AS attendu
    JOIN nova.requests AS existant
      ON existant.reference = attendu.reference OR existant.submission_key = attendu.submission_key
    WHERE (existant.reference, existant.submission_key, existant.category_id, existant.name,
           existant.email, existant.phone, existant.subject, existant.description, existant.status, existant.created_at)
          IS DISTINCT FROM
          (attendu.reference, attendu.submission_key, attendu.category_id, attendu.name,
           attendu.email, attendu.phone, attendu.subject, attendu.description, attendu.status, attendu.created_at)) THEN
    RAISE EXCEPTION 'Une référence de recette existe avec des données différentes';
  END IF;
END;
$$;

INSERT INTO nova.profiles (auth_user_id, role, state)
SELECT auth_user_id, role, state FROM recette_1314_profils
ON CONFLICT (auth_user_id) DO NOTHING;

-- Les états sont préparés pour la liste. Aucun email à envoyer n'est créé.
WITH ajoutees AS (
  INSERT INTO nova.requests (reference, submission_key, category_id, name, email, phone, subject, description, status, created_at)
  SELECT reference, submission_key, category_id, name, email, phone, subject, description, status, created_at
  FROM recette_1314_demandes
  ON CONFLICT (submission_key) DO NOTHING
  RETURNING reference, created_at
)
INSERT INTO nova.request_events (request_reference, kind, new_status, actor_source, created_at)
SELECT reference, 'creation', 'Nouvelle', 'public', created_at FROM ajoutees;

-- Vérifier les lignes finales, y compris si un autre lancement vient de finir.
DO $$
BEGIN
  IF (SELECT count(*) FROM recette_1314_profils AS attendu
      JOIN nova.profiles AS profil USING (auth_user_id)
      WHERE profil.role = attendu.role AND profil.state = attendu.state) <> 3 OR
     (SELECT count(*) FROM recette_1314_demandes AS attendu
      JOIN nova.requests AS demande USING (reference, submission_key)
      WHERE demande.status = attendu.status AND demande.created_at = attendu.created_at
        AND demande.email = attendu.email AND demande.subject = attendu.subject) <> 26 THEN
    RAISE EXCEPTION 'Le lot de recette ne correspond pas aux données attendues';
  END IF;
END;
$$;

SELECT demande.status, count(*) AS demandes_fictives
FROM nova.requests AS demande JOIN recette_1314_demandes AS attendu USING (reference, submission_key)
GROUP BY demande.status ORDER BY demande.status;

COMMIT;

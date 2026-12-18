#!/usr/bin/env bash
set -euo pipefail

racine="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd -P)"
banc="$(mktemp -d)"
trap 'rm -rf -- "$banc"' EXIT

export BANQUE="$banc" NOVA_DEPLOIEMENT_ENV="$banc/publication.env"
export NOEUD="$(command -v node)"
export ANCIENNE=aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
export NOUVELLE="$(git -C "$racine" rev-parse HEAD)"
export DOCKER_HOST='tcp://sans-contact.example.test:2375' DOCKER_CONTEXT='distant'
export NEXT_PUBLIC_SUPABASE_URL='valeur-ambiante-non-autorisée'
mkdir "$banc/outils"
export PATH="$banc/outils:$PATH"

cat > "$banc/outils/docker" <<'DOCKER'
#!/usr/bin/env bash
set -eu
[[ -z "${DOCKER_CONTEXT:-}${DOCKER_HOST:-}" && "$1" == --host && "$2" == unix:///var/run/docker.sock ]]
shift 2
case "$1" in
  image)
    [[ "$2" == inspect && "$3" =~ ^nova-services:([a-f0-9]{40})$ ]]
    [[ "${BASH_REMATCH[1]}" == "$ANCIENNE" || -f "$BANQUE/image" ]]
    ;;
  inspect) printf 'nova-services:%s\n' "$(cat "$BANQUE/active")" ;;
  compose)
    [[ "$2" == --project-name && "$3" == nova-challenge && "$4" == --env-file && "$6" == -f ]]
    [[ "$5" == "$NOVA_DEPLOIEMENT_ENV" && -z "${NEXT_PUBLIC_SUPABASE_URL:-}" ]]
    compose="$7"
    shift 7
    case "$1" in
      config) [[ "$2" == --quiet && -f "$compose" ]] ;;
      build)
        [[ "$*" == 'build next' && "$compose" != */projet-IA/scripts/exploitation/compose.nova.yaml ]]
        contexte="${compose%/scripts/exploitation/compose.nova.yaml}"
        [[ -f "$contexte/package-lock.json" ]]
        mode_verificateur="$(stat -c '%a' "$contexte/scripts/exploitation/verifier-connexions.mjs")"
        (( (8#$mode_verificateur & 0004) != 0 ))
        [[ "$(stat -c '%a' "$contexte")" == 700 ]]
        touch "$BANQUE/image"
        printf '%s\n' build >> "$BANQUE/actions"
        ;;
      ps) if [[ -s "$BANQUE/active" ]]; then printf '%s\n' 'conteneur-fictif'; fi ;;
      exec) cat "$BANQUE/active" ;;
      up)
        [[ "$*" == 'up -d --no-build --pull never --wait --wait-timeout 30 next' ]]
        printf '%s\n' "$NOVA_RELEASE_VERSION" > "$BANQUE/active"
        printf 'activation %s\n' "$NOVA_RELEASE_VERSION" >> "$BANQUE/actions"
        ;;
      stop) [[ "$*" == 'stop next' ]]; : > "$BANQUE/active" ;;
      *) exit 88 ;;
    esac
    ;;
  *) exit 89 ;;
esac
DOCKER
cat > "$banc/outils/node" <<'NODE'
#!/usr/bin/env bash
set -eu
[[ "$1" == --input-type=module && "$2" == -e ]]
printf '%s\n' "$3" | "$NOEUD" --input-type=module --check -
[[ "$(cat "$BANQUE/active")" != "${VERSION_INSTABLE:-}" ]]
NODE
chmod 700 "$banc/outils/"*

printf 'NOVA_RELEASE_VERSION=%s\nNOVA_EXEMPLE_PRESERVE=fictif\n' "$ANCIENNE" > "$NOVA_DEPLOIEMENT_ENV"
chmod 600 "$NOVA_DEPLOIEMENT_ENV"
printf '%s\n' "$ANCIENNE" > "$banc/active"

versionner() { bash "$racine/scripts/exploitation/version-nova.bash" "$@"; }
confirmer() {
  grep -qx "NOVA_RELEASE_VERSION=$1" "$NOVA_DEPLOIEMENT_ENV"
  grep -qx 'NOVA_EXEMPLE_PRESERVE=fictif' "$NOVA_DEPLOIEMENT_ENV"
  [[ "$(cat "$banc/active")" == "$1" && "$(stat -c '%a' "$NOVA_DEPLOIEMENT_ENV")" == 600 ]]
}

if versionner preparer main; then exit 1; fi
if versionner activer "$NOUVELLE"; then exit 1; fi
confirmer "$ANCIENNE"
printf '%s\n' 'OK 1 · Refus des références ambiguës et des images absentes.'

versionner preparer "$NOUVELLE"
versionner preparer "$NOUVELLE"
[[ "$(grep -c '^build$' "$banc/actions")" == 1 ]]
confirmer "$ANCIENNE"
printf '%s\n' 'OK 2 · Construction depuis le commit une seule fois, sans activation.'

versionner activer "$NOUVELLE"
confirmer "$NOUVELLE"
versionner activer "$ANCIENNE"
confirmer "$ANCIENNE"
printf '%s\n' 'OK 3 · Activation et retour explicite, en préservant la configuration.'

if VERSION_INSTABLE="$NOUVELLE" versionner activer "$NOUVELLE"; then exit 1; fi
confirmer "$ANCIENNE"
printf '%s\n' 'OK 4 · Retour à la version précédente après une validation échouée.'

printf '%s\n' "$NOUVELLE" > "$banc/active"
if versionner activer "$NOUVELLE"; then exit 1; fi
[[ "$(cat "$banc/active")" == "$NOUVELLE" ]]
grep -qx "NOVA_RELEASE_VERSION=$ANCIENNE" "$NOVA_DEPLOIEMENT_ENV"
: > "$banc/active"
if VERSION_INSTABLE="$NOUVELLE" versionner activer "$NOUVELLE"; then exit 1; fi
[[ ! -s "$banc/active" ]]
grep -qx "NOVA_RELEASE_VERSION=$ANCIENNE" "$NOVA_DEPLOIEMENT_ENV"
printf '%s\n' 'OK 5 · Dérive refusée et premier démarrage défaillant arrêté.'

chmod 644 "$NOVA_DEPLOIEMENT_ENV"
if versionner activer "$NOUVELLE"; then exit 1; fi
chmod 600 "$NOVA_DEPLOIEMENT_ENV"
chmod 770 "$banc"
if versionner activer "$NOUVELLE"; then exit 1; fi
chmod 700 "$banc"
(
  flock -n 8
  if versionner activer "$NOUVELLE"; then exit 1; fi
) 8>"$banc/.version-nova.lock"
printf '%s\n' 'OK 6 · Fichier insuffisamment protégé et opérations concurrentes refusés.'

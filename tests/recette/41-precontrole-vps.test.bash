#!/usr/bin/env bash
set -euo pipefail

racine="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd -P)"
banc="$(mktemp -d)"
trap 'rm -rf -- "$banc"' EXIT

# Le système et les outils sont simulés. Le script ne consulte ni moteur Docker ni ports réels.
sed -e 's|^\. /etc/os-release$|. "$NOVA_OS_TEST"|' -e 's|/usr/bin/node --version|node --version|' "$racine/scripts/exploitation/precontrole-vps.bash" > "$banc/controle"
printf 'ID=ubuntu\nVERSION_ID=24.04\n' > "$banc/os-release"
export NOVA_OS_TEST="$banc/os-release" DOCKER_HOST='tcp://sans-contact.example.test:2375' DOCKER_CONTEXT='distant'
cat > "$banc/outil" <<'OUTIL'
#!/usr/bin/env bash
set -eu
case "${0##*/}" in
  uname) printf '%s\n' "${ARCHITECTURE_TEST:-x86_64}" ;;
  nproc) printf '%s\n' "${CPU_TEST:-2}" ;;
  systemd-detect-virt) printf '%s\n' kvm ;;
  lsblk) printf '%s\n' 'vda disk 45000000000' ;;
  df) printf '%s\n' 'vda1 42G' ;;
  docker)
    if [[ "$*" == "compose version --short" ]]; then
      printf '%s\n' '2.30.0'
    else
      [[ "$1 $2" == '--host unix:///var/run/docker.sock' && -z "${DOCKER_CONTEXT:-}${DOCKER_HOST:-}" ]]
      printf '%s\n' '28.0.0'
    fi
    ;;
  nginx) printf '%s\n' 'nginx version: nginx/1.24.0' ;;
  node) printf '%s\n' 'v24.0.0' ;;
  ss) printf '%s' "${ECOUTE_TEST:-}" ;;
esac
OUTIL
chmod 700 "$banc/outil"
for outil in uname nproc systemd-detect-virt lsblk df docker nginx node ss; do ln -s outil "$banc/$outil"; done
export PATH="$banc:$PATH"

bash "$banc/controle" --initial > "$banc/releve"
grep -q '45000000000' "$banc/releve"
if grep -q 'Docker Engine' "$banc/releve"; then exit 1; fi
printf '%s\n' 'OK 1 · Inventaire initial sans contrôle Docker.'

if CPU_TEST=1 bash "$banc/controle" --initial >/dev/null; then exit 1; fi
if ARCHITECTURE_TEST=aarch64 bash "$banc/controle" --initial >/dev/null; then exit 1; fi
printf '%s\n' 'OK 2 · Écarts CPU et architecture détectés.'

bash "$banc/controle" > "$banc/releve"
grep -q 'aucune écoute' "$banc/releve"
ecoutes_locales=$'LISTEN 0 128 127.0.0.1:3000 0.0.0.0:*\nLISTEN 0 128 [::1]:3000 [::]:*'
ECOUTE_TEST="$ecoutes_locales" bash "$banc/controle" > "$banc/releve"
grep -q 'boucle locale uniquement' "$banc/releve"
printf '%s\n' 'OK 3 · Docker local, port libre et port sur boucle locale acceptés.'

for adresse in '0.0.0.0:3000' '[::]:3000' '192.0.2.1:3000'; do
  if ECOUTE_TEST="LISTEN 0 128 $adresse 0.0.0.0:*" bash "$banc/controle" > "$banc/releve"; then exit 1; fi
  grep -q 'écoute hors boucle locale détectée' "$banc/releve"
done
printf '%s\n' 'OK 4 · Écoutes IPv4, IPv6 et interface détectées.'

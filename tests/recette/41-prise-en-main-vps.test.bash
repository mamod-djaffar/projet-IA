#!/usr/bin/env bash
set -euo pipefail

racine="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd -P)"
banc="$(mktemp -d)"
trap 'rm -rf -- "$banc"' EXIT
export NOVA_BANC="$banc"
mkdir "$banc/outils"
ssh-keygen -q -t ed25519 -N '' -f "$banc/cle-fictive"
empreinte="$(ssh-keygen -E sha256 -lf "$banc/cle-fictive.pub" | awk '{print $2}')"
printf 'ID=ubuntu\nVERSION_ID=24.04\n' > "$banc/os-release"
sed 's|"\$HOME/.ssh|"$NOVA_BANC/session|g' "$racine/scripts/exploitation/ouvrir-ssh-ouiheberg.bash" > "$banc/ouvrir"
sed -e 's|^\. /etc/os-release$|. "$NOVA_BANC/os-release"|' -e 's|/etc/default/ufw|"$NOVA_BANC/ufw"|' "$racine/scripts/exploitation/installer-dependances-vps.bash" > "$banc/installer"

cat > "$banc/outils/outil" <<'OUTIL'
#!/usr/bin/env bash
set -eu
case "${0##*/}" in
  ssh)
    if [[ "$*" == *'-O check'* ]]; then
      [[ -f "$NOVA_BANC/authentification" ]] && printf '%s\n' 'Master running'
    else
      [[ "$1 $2" == '-F /dev/null' && "$*" == *StrictHostKeyChecking=yes* && "$*" == *NumberOfPasswordPrompts=1* ]]
      for argument in "$@"; do
        if [[ "$argument" == KnownHostsCommand=* ]]; then
          empreinte="$(ssh-keygen -E sha256 -lf "$NOVA_BANC/cle-fictive.pub" | awk '{print $2}')"
          cle="$(awk '{print $2}' "$NOVA_BANC/cle-fictive.pub")"
          commande="${argument#KnownHostsCommand=}"
          commande="${commande//%I/HOSTNAME}"
          commande="${commande//%H/192.0.2.10}"
          commande="${commande//%t/ssh-ed25519}"
          commande="${commande//%f/$empreinte}"
          commande="${commande//%K/$cle}"
          [[ "$(bash -c "$commande")" == "192.0.2.10 ssh-ed25519 $cle" ]]
        fi
      done
      touch "$NOVA_BANC/authentification"
    fi
    ;;
  dpkg) printf '%s\n' amd64 ;;
  ip) printf '%s' "${IPV6_TEST:-}" ;;
  dpkg-query) if [[ "${CONFLIT_TEST:-}" == "$*" ]]; then printf '%s' installed; fi ;;
  ufw)
    printf 'Status: %s\nDefault: deny (incoming), allow (outgoing), disabled (routed)\n' "${PAREFEU_TEST:-active}"
    printf '%s\n' "${REGLE_TEST:-22/tcp  ALLOW IN  192.0.2.99}"
    ;;
  ss) printf '%s' "${PORT_TEST:-}" ;;
  apt-get) touch "$NOVA_BANC/apt-appelé"; exit 91 ;;
esac
OUTIL
chmod 700 "$banc/outils/outil"
for outil in ssh dpkg dpkg-query ip ufw ss apt-get; do ln -s outil "$banc/outils/$outil"; done
export PATH="$banc/outils:$PATH"

refuser() { if "$@" >/dev/null 2>&1; then exit 1; fi; }

refuser bash "$banc/ouvrir" 192.0.2.10 'SHA256:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'
[[ ! -e "$banc/authentification" ]]
bash "$banc/ouvrir" 192.0.2.10 "$empreinte"
refuser bash "$banc/ouvrir" 192.0.2.10 "$empreinte"
printf '%s\n' 'OK 1 · Discordance refusée, contrôle strict et session existante protégée.'

rm -- "$banc/authentification"
refuser bash "$banc/ouvrir" 192.0.2.10 'SHA256:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA' "$banc/cle-fictive.pub"
bash "$banc/ouvrir" 192.0.2.10 "$empreinte" "$banc/cle-fictive.pub"
printf '%s\n' 'OK 2 · Clé hors bande vérifiée sans relevé réseau.'

if [[ "${1:-}" == --ssh-seul ]]; then exit 0; fi
bash "$banc/installer" --verifier
PAREFEU_TEST=inactive refuser bash "$banc/installer" --verifier
REGLE_TEST='80/tcp  ALLOW IN  Anywhere' refuser bash "$banc/installer" --verifier
REGLE_TEST='22/tcp  ALLOW IN  Anywhere # administration' refuser bash "$banc/installer" --verifier
REGLE_TEST='22/tcp (v6)  ALLOW IN  Anywhere (v6)' refuser bash "$banc/installer" --verifier
PORT_TEST='LISTEN 0 128 0.0.0.0:80 0.0.0.0:*' refuser bash "$banc/installer" --verifier
CONFLIT_TEST='-W -f=${db:Status-Status} docker.io' refuser bash "$banc/installer" --verifier
printf '%s\n' 'IPV6=no' > "$banc/ufw"
IPV6_TEST='2001:db8::1' refuser bash "$banc/installer" --verifier
[[ ! -e "$banc/apt-appelé" ]]
printf '%s\n' 'OK 3 · Prérequis valides en lecture seule, conflits et expositions refusés.'

#!/bin/sh
# Nova : galerie "Avatars de ma classe" de l'eleve (demande de l'utilisateur, maquette validee le 2026-12-08).
# Appele par _widgets/avatars-galerie.phtml (accueil, module de confiance) :
#   avatars-galerie.sh <wims_home> <dossier du theme> <structure> <zone ou classe> <AAAAMMJJ> <session>
# Eleves de la zone courante (sa liste .userlist) qui montrent leur avatar ("partage oui" dans
# <structure>/score/<login>.nova_album) et en ont un (score/<login>.nova_avatar). Seul l'avatar PORTE est montre, avec
# son fond, sous "Prenom N." ; rien d'autre (ni pieces, ni badges, ni album). Elements hors saison retires par
# _procs/avatar.awk (sections #conf et #fichier seulement : rien n'est compte). Ecrit un fragment HTML dans la session
# (sortie de !sh limitee a 45 Ko) : <li> par eleve, tries par prenom ; "$" et "!" en entites (lus par WIMS).
h=$1; t=$2; k=$3; c=$4; auj=$5; s=$6
case "$k" in ''|*[!0-9]*) exit 0;; esac
case "$c" in ''|*[!0-9/]*|*//*) exit 0;; esac
case "$auj" in ????????) ;; *) exit 0;; esac
case "$s" in ''|*[!A-Za-z0-9_]*) exit 0;; esac
case "$t" in ''|*[!A-Za-z0-9]*) exit 0;; esac
cl=$h/log/classes; r=$cl/$k; z=$cl/$c
test -d "$h/sessions/$s" || exit 0
out=$h/sessions/$s/nova-galerie.phtml
proc=$h/public_html/themes/$t/_procs
conf=$(cat "$h/log/nova.conf" "$r/css" "$z/css" 2>/dev/null)
test -r "$z/.userlist" || { : > "$out"; exit 0; }
sed -n 's/^://p' "$z/.userlist" | while IFS=, read -r nom prenom login; do
  case "$login" in ''|*[!A-Za-z0-9_.@-]*) continue;; esac
  # Fichiers de la racine, sinon la copie de la zone (zone restauree seule, avatar-zones.sh).
  fa=$r/score/$login.nova_album; [ -f "$fa" ] || fa=$z/score/$login.nova_album
  grep -q '^partage oui' "$fa" 2>/dev/null || continue
  fv=$r/score/$login.nova_avatar; [ -f "$fv" ] || fv=$z/score/$login.nova_avatar
  [ -f "$fv" ] || continue
  { echo '#conf'; printf '%s\n' "$conf"; echo; echo '#fichier'; cat "$fv"; } \
    | awk -v auj="$auj" -v catalogue="$proc/avatar-catalogue.txt" -f "$proc/avatar.awk" \
    | awk -v login="$login" -v nom="$nom" -v prenom="$prenom" '
      function esc(x) { gsub(/&/, "\\&amp;", x); gsub(/</, "\\&lt;", x); gsub(/>/, "\\&gt;", x); gsub(/"/, "\\&quot;", x)
        gsub(/\$/, "\\&#36;", x); gsub(/!/, "\\&#33;", x); return x }
      $1 == "choix" && !vu++ { ch = ($2 == "-" ? "" : $2) }
      END { if (ch == "" || ch !~ /^[A-Za-z0-9.,]+$/) exit
        n = prenom; if (nom != "") n = n (n != "" ? " " : "") substr(nom, 1, 1) "."; if (n == "") n = login
        # Cle de tri (prenom puis nom) en tete de ligne, retiree apres le tri.
        printf "%s\t<li><figure class=\"nova-galerie-eleve\" data-login=\"%s\" data-choix=\"%s\"><span class=\"nova-galerie-portrait\"></span><figcaption>%s</figcaption></figure></li>\n",
          tolower(prenom " " nom), esc(login), ch, esc(n) }'
done | sort | cut -f 2- > "$out.$$"
mv "$out.$$" "$out"

#!/bin/sh
# Nova : forum facon Nova (adm/forum/mboard ; 2026-12-08, utilisateur, maquette avatar-forum-2026-12-08).
# Appele par _widgets/forum.phtml, lecture seule.
#   forum.sh auteurs <dossier du forum>  -> "login|nom" par ligne : auteurs des messages (m_sender_id, m_from de l'en-tete),
#                                           pour reconnaitre l'avatar d'un auteur dans les listes (elles n'ont que le nom).
#   forum.sh fils <dossier du forum>     -> "<mois>_<n>:<reponses>" par ligne : nombre de reponses de chaque fil (.threads).
# Dossier du forum : log/classes/<c>/forum ou log/forums/<f> (chemin complet, filtre ici).
fA=$1; fD=$2
case "$fD" in ''|*[!A-Za-z0-9/_.-]*|*..*) exit 0 ;; esac
[ -d "$fD" ] || exit 0
case "$fA" in
  auteurs)
    for fF in "$fD"/[0-9]*/[0-9]*; do
      [ -f "$fF" ] || continue
      sed -n -e 's/^!set m_from=//p' -e 's/^!set m_sender_id=/@/p' "$fF" | awk '/^@/ { l = substr($0, 2); next } { n = $0 } END { if (l != "" && n != "") print l "|" n }'
    done | tr -d '<>"' | sort -u
    ;;
  fils)
    for fF in "$fD"/.threads/[0-9]*; do
      [ -f "$fF" ] || continue
      echo "${fF##*/}:$(grep -c . "$fF")"
    done
    ;;
esac

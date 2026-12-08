#!/bin/sh
# Nova : forum facon Nova (adm/forum/mboard ; 2026-12-08, utilisateur, maquette avatar-forum-2026-12-08).
# Appele par _widgets/forum.phtml, lecture seule.
#   forum.sh auteurs <dossier du forum>  -> "login|nom" par ligne : auteurs des messages (m_sender_id, m_from de l'en-tete),
#                                           pour reconnaitre l'avatar d'un auteur dans les listes (elles n'ont que le nom).
#   forum.sh fils <dossier du forum> <login> -> par fil : reponses, date du dernier message, non lus (voir plus bas).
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
    # "<mois>_<n> <reponses> <AAAAMMJJ> <hh:mm:ss> <non lus>" par fil (.threads, lignes "message parent", dans l'ordre d'envoi) :
    # date du dernier message existant ; non lus = messages existants du fil (origine comprise), absents de .users/<login>
    # (messages lus, ecrit par WIMS et par _widgets/forum.phtml) et ecrits par un autre ; 0 sans login.
    fU=$3
    case "$fU" in *[!A-Za-z0-9_.@-]*|.*) fU= ;; esac
    for fF in "$fD"/.threads/[0-9]*; do
      [ -f "$fF" ] || continue
      fO=${fF##*/}
      fN=$(grep -c . "$fF")
      fH=; fK=0
      for fI in $(echo "$fO" | tr _ /) $(awk '{ print $1 }' "$fF"); do
        case "$fI" in ''|*[!0-9/]*) continue ;; esac
        grep -q '^!set m_exists=yes' "$fD/$fI" 2>/dev/null || continue
        fH=$(sed -n -e 's/^!set m_date=//p' -e 's/^!set m_time=//p' "$fD/$fI" | tr -cd '0-9:\n' | tr '\n' ' ')
        [ -n "$fU" ] || continue
        grep -qx "$fI" "$fD/.users/$fU" 2>/dev/null && continue
        grep -qx "!set m_sender_id=$fU" "$fD/$fI" && continue
        fK=$((fK + 1))
      done
      [ -n "$fH" ] || fH='- - '
      echo "$fO $fN $fH$fK"
    done
    ;;
esac

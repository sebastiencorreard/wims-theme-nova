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
# Un seul awk lit tous les fichiers (2026-12-23) : plusieurs commandes par message prenaient 4 s par page a 500 messages.
# Octets (LC_ALL=C) : messages en latin-1.
LC_ALL=C; export LC_ALL
case "$fA" in
  auteurs)
    for fF in "$fD"/[0-9]*/[0-9]*; do printf '%s\n' "$fF"; done | awk '
      { f = $0; l = ""; n = ""
        while ((getline x < f) > 0) {
          if (index(x, "!set m_from=") == 1) n = substr(x, 13)
          else if (index(x, "!set m_sender_id=") == 1) l = substr(x, 18)
        }
        close(f)
        if (l != "" && n != "") { x = l "|" n; gsub(/[<>"]/, "", x); if (!(x in vu)) { vu[x] = 1; print x } } }' | sort
    ;;
  fils)
    # "<mois>_<n> <reponses> <AAAAMMJJ> <hh:mm:ss> <non lus>" par fil (.threads, lignes "message parent", dans l'ordre d'envoi) :
    # date du dernier message existant ; non lus = messages existants du fil (origine comprise), absents de .users/<login>
    # (messages lus, ecrit par WIMS et par _widgets/forum.phtml) et ecrits par un autre ; 0 sans login.
    fU=$3
    case "$fU" in *[!A-Za-z0-9_.@-]*|.*) fU= ;; esac
    for fF in "$fD"/.threads/[0-9]*; do printf '%s\n' "${fF##*/}"; done | awk -v d="$fD" -v u="$fU" '
      # Message m : existe (ex), date et heure (da, he), auteur (qui).
      function message(m,   f, x) {
        ex = 0; da = he = qui = ""; f = d "/" m
        while ((getline x < f) > 0) {
          if (index(x, "!set m_exists=yes") == 1) ex = 1
          else if (index(x, "!set m_date=") == 1) da = substr(x, 13)
          else if (index(x, "!set m_time=") == 1) he = substr(x, 13)
          else if (index(x, "!set m_sender_id=") == 1) qui = substr(x, 18)
        }
        close(f); gsub(/[^0-9:]/, "", da); gsub(/[^0-9:]/, "", he)
      }
      BEGIN { if (u != "") { f = d "/.users/" u; while ((getline x < f) > 0) lu[x] = 1; close(f) } }
      { o = $0; if (o ~ /[^0-9_]/) next
        f = d "/.threads/" o; n = 0; nb = 1; ids[1] = o; sub(/_/, "/", ids[1])
        while ((getline x < f) > 0) if (x != "") { n++; split(x, c, " "); ids[++nb] = c[1] }
        close(f); dd = "-"; dh = "-"; k = 0
        for (i = 1; i <= nb; i++) {
          if (ids[i] == "" || ids[i] ~ /[^0-9\/]/) continue
          message(ids[i]); if (!ex) continue
          dd = (da == "") ? "-" : da; dh = (he == "") ? "-" : he
          if (u != "" && !(ids[i] in lu) && qui != u) k++
        }
        print o, n, dd, dh, k }'
    ;;
esac

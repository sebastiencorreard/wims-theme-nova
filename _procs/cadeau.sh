#!/bin/sh
# Nova : pieces offertes par l'enseignant avec le message de la classe (adm/class/motd ; 2026-12-08, utilisateur, maquette A).
# Le message reste celui de WIMS (log/classes/<c>/.motd, ecrit par le module) ; ce script ajoute seulement les pieces :
# une ligne "bonus <n> <AAAAMMJJ> cadeau:<id>" dans score/<login>.nova_pieces de la RACINE (structure ou classe), lue par
# avatar.awk (pieces communes a toute la structure). Eleves = ceux de .userlist de la classe ou zone, au moment du cadeau
# (un eleve inscrit plus tard ne recoit rien : utilisateur). Pas d'annulation (utilisateur).
# Journal de la classe : log/classes/<c>/.nova_cadeaux, lignes "cadeau <id> <AAAAMMJJ> <n> <eleves>" et
# "message <id> <AAAAMMJJ>" (message de la classe enregistre sans cadeau : la mention "+n pieces" disparait).
# Usage : cadeau.sh <wims_home> <classe> <racine> offrir <n> <id> <AAAAMMJJ>   -> nombre d'eleves | deja | vieux | erreur
#         cadeau.sh <wims_home> <classe> <racine> message <id> <AAAAMMJJ>      -> ok | deja | erreur
#         cadeau.sh <wims_home> <classe> <racine> historique                    -> "AAAAMMJJ n eleves", 8 au plus, recent d'abord
#         cadeau.sh <wims_home> <classe> <racine> recu <login>                  -> n (cadeau joint au message actuel) ou rien
# <id> : nombre choisi par nova.js a l'ouverture du formulaire ; un envoi repete (page rechargee) ne donne rien de plus.
# Appele par _widgets/cadeau.phtml (enseignant) et _widgets/cadeau-recu.phtml (eleve), valeurs deja filtrees ; refiltrees ici.
cH=$1; cC=$2; cR=$3; cA=$4
case "$cC" in ''|*[!0-9/]*) echo erreur; exit ;; esac
case "$cR" in ''|*[!0-9]*) echo erreur; exit ;; esac
cB="$cH/log/classes/$cC"
cJ="$cB/.nova_cadeaux"
[ -d "$cB" ] || { echo erreur; exit; }
case "$cA" in
  offrir)
    cN=$5; cI=$6; cD=$7
    case "$cN" in ''|*[!0-9]*) echo erreur; exit ;; esac
    case "$cI" in ''|*[!0-9]*) echo erreur; exit ;; esac
    case "$cD" in ''|*[!0-9]*) echo erreur; exit ;; esac
    [ "$cN" -ge 1 ] && [ "$cN" -le 20 ] || { echo erreur; exit; }
    if grep -q "^[a-z]* $cI " "$cJ" 2>/dev/null; then echo deja; exit; fi
    # Le message vient d'etre enregistre par WIMS (moins de 2 min) : sinon l'adresse est rejouee (historique du navigateur).
    [ -n "$(find "$cB/.motd" -mmin -2 2>/dev/null)" ] || { echo vieux; exit; }
    cS="$cH/log/classes/$cR/score"
    [ -d "$cS" ] || { echo erreur; exit; }
    cK=0
    for cL in $(sed -n 's/^:.*,\([^,]*\)$/\1/p' "$cB/.userlist" 2>/dev/null); do
      case "$cL" in ''|*[!A-Za-z0-9_.@-]*|.*) continue ;; esac
      echo "bonus $cN $cD cadeau:$cI" >> "$cS/$cL.nova_pieces" && cK=$((cK + 1))
    done
    echo "cadeau $cI $cD $cN $cK" >> "$cJ"
    echo "$cK"
    ;;
  message)
    cI=$5; cD=$6
    case "$cI" in ''|*[!0-9]*) echo erreur; exit ;; esac
    case "$cD" in ''|*[!0-9]*) echo erreur; exit ;; esac
    if grep -q "^[a-z]* $cI " "$cJ" 2>/dev/null; then echo deja; exit; fi
    [ -n "$(find "$cB/.motd" -mmin -2 2>/dev/null)" ] || { echo vieux; exit; }
    # Rien a noter si aucun cadeau n'a jamais ete fait (pas de fichier cree pour rien).
    [ -f "$cJ" ] && echo "message $cI $cD" >> "$cJ"
    echo ok
    ;;
  historique)
    grep '^cadeau ' "$cJ" 2>/dev/null | tail -n 8 | awk '{ l[NR] = $3 " " $4 " " $5 } END { for (i = NR; i >= 1; i--) print l[i] }'
    ;;
  recu)
    cL=$5
    case "$cL" in ''|*[!A-Za-z0-9_.@-]*|.*) exit ;; esac
    cT=$(tail -n 1 "$cJ" 2>/dev/null)
    set -- $cT
    [ "$1" = cadeau ] || exit
    grep -q " cadeau:$2\$" "$cH/log/classes/$cR/score/$cL.nova_pieces" 2>/dev/null && echo "$4"
    ;;
  *) echo erreur ;;
esac

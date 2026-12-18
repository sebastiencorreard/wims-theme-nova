#! /bin/sh
# Nova : titre d'une copie d'examen ou de feuille (2026-12-18, utilisateur : « ajouter (dupliqué) à la fin »). Lu par
# _widgets/dupliquer.phtml, juste apres job=duplicate de WIMS (adm/class/exam, adm/class/sheet : la copie est le DERNIER
# enregistrement de exams/.exams ou sheets/.sheets, en preparation).
#   dupliquer.sh <wims_home> <classe> exam|sheet <numero de la copie> "<suffixe>"
#     Ajoute « <espace><suffixe> » au titre (ligne 4 de l'enregistrement d'un examen, ligne 3 d'une feuille, la ligne « :… »
#     comptant pour 1), coupe le titre pour tenir en 80 caracteres (title_limit de WIMS), sans couper une entite HTML.
#     Rien si le titre finit deja par le suffixe, si la copie n'est pas le dernier enregistrement ou n'est pas en preparation.
#     Sortie : le nouveau titre (rien si rien n'est change).
# Pas de mktemp (echec depuis une page, CLAUDE.md) : fichier voisin « .nova<pid> », puis mv apres controle.
h=$1; c=$2; quoi=$3; n=$4; suf=$5
# Octets latin-1 : longueurs comptees en octets, comme WIMS.
LC_ALL=C; export LC_ALL
case "$c" in ''|*[!0-9/]*|*..*) exit 0;; esac
case "$n" in ''|*[!0-9]*) exit 0;; esac
case "$suf" in ''|*[\"\\\`\$\<\>]*) exit 0;; esac
case "$quoi" in
  exam) dup_f="$h/log/classes/$c/exams/.exams"; dup_l=4;;
  sheet) dup_f="$h/log/classes/$c/sheets/.sheets"; dup_l=3;;
  *) exit 0;;
esac
[ -f "$dup_f" ] || exit 0
dup_t="$dup_f.nova$$"
awk -v n="$n" -v l="$dup_l" -v suf="$suf" -v sortie="$dup_t" '
  # Enregistrements : une ligne qui commence par « : » en ouvre un ; les lignes avant le premier sont gardees telles quelles.
  /^:/ { r++; k = 0 }
  { k++; ligne[++nl] = $0; rec[nl] = r; pos[nl] = k }
  END {
    if (r != n) exit 1
    for (i = 1; i <= nl; i++) if (rec[i] == n && pos[i] == 1 && ligne[i] != ":0") exit 1
    nouveau = ""
    for (i = 1; i <= nl; i++) {
      if (rec[i] == n && pos[i] == l) {
        t = ligne[i]
        if (length(t) >= length(suf) && substr(t, length(t) - length(suf) + 1) == suf) exit 1
        max = 80 - length(suf) - 1
        if (length(t) > max) { t = substr(t, 1, max); sub(/&[A-Za-z0-9#]*$/, "", t); sub(/ +$/, "", t) }
        ligne[i] = t " " suf
        nouveau = ligne[i]
      }
    }
    if (nouveau == "") exit 1
    for (i = 1; i <= nl; i++) print ligne[i] > sortie
    close(sortie)
    print nouveau
  }' "$dup_f" > "$dup_t.titre" || { rm -f "$dup_t" "$dup_t.titre"; exit 0; }
# Controle : meme nombre d'enregistrements et de lignes avant de remplacer.
if [ -s "$dup_t" ] && [ "$(grep -c '^:' "$dup_t")" = "$(grep -c '^:' "$dup_f")" ] && [ "$(awk 'END {print NR}' "$dup_t")" = "$(awk 'END {print NR}' "$dup_f")" ]; then
  cat "$dup_t" > "$dup_f" && cat "$dup_t.titre"
fi
rm -f "$dup_t" "$dup_t.titre"
exit 0

#! /bin/sh
# Nova : titre d'une copie d'examen ou de feuille (2026-12-18, utilisateur : « ajouter (dupliqué) à la fin », puis
# « (dupliqué 2), 3, 4… »). Lu par _widgets/dupliquer.phtml, juste apres job=duplicate de WIMS (adm/class/exam,
# adm/class/sheet : la copie est le DERNIER enregistrement de exams/.exams ou sheets/.sheets, en preparation).
#   dupliquer.sh <wims_home> <classe> exam|sheet <numero de la copie> "<mot>"
#     Titre = ligne 4 de l'enregistrement d'un examen, ligne 3 d'une feuille (la ligne « :… » comptant pour 1).
#     Base = titre sans « (mot) » ni « (mot N) » final. Nouveau titre : « base (mot) » si aucun autre titre n'est
#     « base (mot) » ou « base (mot N) », sinon « base (mot K) », K = le plus grand numero trouve + 1 (« (mot) » vaut 1).
#     Base coupee pour tenir en 80 caracteres (title_limit de WIMS), sans couper une entite HTML.
#     Rien si la copie n'est pas le dernier enregistrement ou n'est pas en preparation.
#     Sortie : le nouveau titre (rien si rien n'est change).
# Pas de mktemp (echec depuis une page, CLAUDE.md) : fichier voisin « .nova<pid> », puis mv apres controle.
h=$1; c=$2; quoi=$3; n=$4; mot=$5
# Octets latin-1 : longueurs comptees en octets, comme WIMS.
LC_ALL=C; export LC_ALL
case "$c" in ''|*[!0-9/]*|*..*) exit 0;; esac
case "$n" in ''|*[!0-9]*) exit 0;; esac
case "$mot" in ''|*[\"\\\`\$\<\>\(\)]*) exit 0;; esac
case "$quoi" in
  exam) dup_f="$h/log/classes/$c/exams/.exams"; dup_l=4;;
  sheet) dup_f="$h/log/classes/$c/sheets/.sheets"; dup_l=3;;
  *) exit 0;;
esac
[ -f "$dup_f" ] || exit 0
dup_t="$dup_f.nova$$"
awk -v n="$n" -v l="$dup_l" -v mot="$mot" -v sortie="$dup_t" '
  # Numero d un titre « base (mot) » (1) ou « base (mot N) » (N) ; 0 sinon.
  function numero(t, base,   p, reste) {
    p = base " (" mot
    if (substr(t, 1, length(p)) != p) return 0
    reste = substr(t, length(p) + 1)
    if (reste == ")") return 1
    if (reste ~ /^ [0-9]+\)$/) return substr(reste, 2, length(reste) - 2) + 0
    return 0
  }
  # Enregistrements : une ligne qui commence par « : » en ouvre un ; les lignes avant le premier sont gardees telles quelles.
  /^:/ { r++; k = 0 }
  { k++; ligne[++nl] = $0; rec[nl] = r; pos[nl] = k; if (k == l) titre[r] = $0 }
  END {
    if (r != n) exit 1
    for (i = 1; i <= nl; i++) if (rec[i] == n && pos[i] == 1 && ligne[i] != ":0") exit 1
    t = titre[n]
    # Base : sans le dernier « (mot) » ou « (mot N) ».
    base = t; q = " (" mot
    for (j = length(t) - length(q) + 1; j >= 1; j--) if (substr(t, j, length(q)) == q) break
    if (j >= 1 && numero(t, substr(t, 1, j - 1)) > 0) base = substr(t, 1, j - 1)
    m = 0
    for (x = 1; x <= r; x++) if (x != n) { v = numero(titre[x], base); if (v > m) m = v }
    suf = (m == 0) ? "(" mot ")" : "(" mot " " (m + 1) ")"
    max = 80 - length(suf) - 1
    if (length(base) > max) { base = substr(base, 1, max); sub(/&[A-Za-z0-9#]*$/, "", base); sub(/ +$/, "", base) }
    nouveau = base " " suf
    for (i = 1; i <= nl; i++) if (rec[i] == n && pos[i] == l) ligne[i] = nouveau
    for (i = 1; i <= nl; i++) print ligne[i] > sortie
    close(sortie)
    print nouveau
  }' "$dup_f" > "$dup_t.titre" || { rm -f "$dup_t" "$dup_t.titre"; exit 0; }
# Controle : meme nombre d'enregistrements et de lignes avant de remplacer.
if [ -s "$dup_t" ] && [ "$(grep -c '^:' "$dup_t")" = "$(grep -c '^:' "$dup_f")" ] && [ "$(awk 'END {print NR}' "$dup_t")" = "$(awk 'END {print NR}' "$dup_f")" ]; then
  # Remplacement d'un coup (mv) du vrai fichier (dossier partage = lien suivi), droits gardes (cp -p), comme desactiver.sh :
  # WIMS ne peut pas lire un fichier a moitie ecrit.
  dup_r=$(readlink -f "$dup_f") && cp -p "$dup_r" "$dup_r.nova$$-m" && cat "$dup_t" > "$dup_r.nova$$-m" \
    && mv -f "$dup_r.nova$$-m" "$dup_r" && cat "$dup_t.titre"
  rm -f "$dup_r.nova$$-m"
fi
rm -f "$dup_t" "$dup_t.titre"
exit 0

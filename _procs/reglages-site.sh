#!/bin/sh
# Nova : ce que la page Apparence du site doit garder de log/nova.conf (2026-12-23). La page reecrit le fichier entier : les
# declarations qu'elle ne connait pas (ajoutees a la main, par exemple --nova-avatar) etaient perdues a chaque enregistrement.
# Lu par _widgets/reglages-site.phtml, lecture seule. Sortie : le contenu du fichier sans les declarations gerees par la page.
# Un reglage ajoute a cette page = son nom dans la liste ci-dessous.
# Usage : reglages-site.sh <wims_home>
test -r "$1/log/nova.conf" || exit 0
LC_ALL=C awk '
  BEGIN {
    n = split("animations entree-directe clavier-maths badges masques-eleves communication-eleves fil-fixe decorations notes-moyenne travail-individualise activite activite-seuil activite-objectif activite-heures activite-notes std-menus std-navigation std-reponse std-examens std-textes std-listes std-menu-complet std-dominos std-tableaux std-notes-eleve std-notes-enseignant std-liens", l, " ")
    for (i = 1; i <= n; i++) geres["--nova-" l[i]] = 1
  }
  {
    n = split($0, p, ";"); r = ""
    for (i = 1; i <= n; i++) {
      nom = p[i]; sub(/^[ \t\r]+/, "", nom)
      if (nom ~ /^--nova-[a-z0-9-]+[ \t]*:/) { sub(/[ \t]*:.*/, "", nom); if (nom in geres) continue }
      if (p[i] ~ /^[ \t\r]*$/) continue
      r = r p[i] (i < n ? ";" : "")
    }
    gsub(/[$\\]/, "", r)
    if (r != "") print r
  }' "$1/log/nova.conf"
exit 0

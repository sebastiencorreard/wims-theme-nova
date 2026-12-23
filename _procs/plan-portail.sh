#!/bin/sh
# Nova : donnees du plan d'un portail (Gestion de structure, adm/class/gateway, premiere page ; 2026-11-26, utilisateur,
# maquettes/structure-plan-2026-11-26.html). Lu par _widgets/plan-portail.phtml, pour nova.js planPortail.
# Sortie : une ligne <li> par enseignant puis par zone, dans l'ordre des index de WIMS (levels, programs, classes,
# courses a la racine du portail : « code,responsable,titre,nom du responsable, »).
#   enseignant : <li data-t="teacher" data-l="login">Prenom Nom</li>
#   zone       : <li data-t="level|prog|class|course" data-z="code" data-r="responsable" data-n="effectif"
#                data-s="postes surs" data-p="1 si mot de passe d'inscription" data-g="autres acces de gestion">Titre</li>
#   le portail lui-meme (acces de gestion de la racine) : <li data-t="root" data-z="" data-g="...">
# Effectif = lignes « : » de la .userlist de la zone. Autres acces de gestion = enseignants dont user_supervise
# (.users/<login>) contient la zone, sans son responsable (scripts/adm/gateway/modclass y ajoute aussi le responsable).
# Ecrit dans sessions/<session>/nova-plan.phtml, lu ensuite par le widget (2026-12-23) : la sortie d'un !sh est limitee a
# 45 000 octets, atteints avec moins de 300 zones. Un seul awk lit tous les fichiers (plusieurs commandes par zone : 4 s).
# 300 zones au plus ; au-dela, data-t="trop" : nova.js laisse la page de WIMS.
# Usage : plan-portail.sh <wims_home> <portail, chiffres seulement> <session, lettres chiffres _>
case "$2" in ''|*[!0-9]*) exit 0 ;; esac
case "$3" in ''|*[!A-Za-z0-9_]*) exit 0 ;; esac
pp_d="$1/log/classes/$2"
pp_s="$1/sessions/$3"
test -d "$pp_s" || exit 0
rm -f "$pp_s/nova-plan.phtml"
test -r "$pp_d/levels" || exit 0
LC_ALL=C; export LC_ALL
awk -v d="$pp_d" -v portail="$2" '
  # Texte sans danger dans la page (WIMS relit le fichier : ni $, ni \, ni !).
  function net(t) { gsub(/[<>"\\$!]/, "", t); return t }
  function login(t) { gsub(/[^A-Za-z0-9_.@-]/, "", t); return t }
  # Autres acces de gestion de la zone z, sans son responsable r.
  function gestion(z, r,   i, t, s) {
    s = ""
    for (i = 1; i <= na; i++) if (az[i] == z && al[i] != r) s = s (s == "" ? "" : " ") al[i]
    return s
  }
  BEGIN {
    # Enseignants (.teacherlist : « nom,prenom,login ») et leurs zones (user_supervise, relatives au portail, racine « . »).
    f = d "/.teacherlist"; na = 0
    while ((getline x < f) > 0) {
      if (split(x, c, ",") < 3) continue
      l = login(c[3]); if (l == "") continue
      printf "<li data-t=\"teacher\" data-l=\"%s\">%s</li>\n", l, net(c[2] " " c[1])
      g = d "/.users/" l
      while ((getline x < g) > 0) if (index(x, "!set user_supervise=") == 1) {
        m = split(substr(x, 21), zs, ",")
        for (i = 1; i <= m; i++) {
          z = zs[i]; gsub(/[ \t\r]/, "", z)
          if (z == portail) { na++; az[na] = "."; al[na] = l }
          else if (index(z, portail "/") == 1) { na++; az[na] = substr(z, length(portail) + 2); al[na] = l }
        }
      }
      close(g)
    }
    close(f)
    printf "<li data-t=\"root\" data-z=\"\" data-g=\"%s\"></li>\n", gestion(".", "supervisor")
    split("level prog class course", types, " "); split("levels programs classes courses", index_f, " ")
    nz = 0
    for (k = 1; k <= 4; k++) {
      f = d "/" index_f[k]
      while ((getline x < f) > 0) if (index(x, ",")) { nz++; zt[nz] = types[k]; zl[nz] = x }
      close(f)
    }
    if (nz > 300) { print "<li data-t=\"trop\"></li>"; exit }
    for (k = 1; k <= nz; k++) {
      split(zl[k], c, ","); z = c[1]; gsub(/[^0-9\/]/, "", z); if (z == "") continue
      f = d "/" z "/.def"; lisible = 0; postes = passe = ""; vp = vm = 0
      while ((getline x < f) > 0) {
        lisible = 1
        if (!vp && index(x, "!set class_secure=") == 1) { postes = net(substr(x, 19)); vp = 1 }
        else if (!vm && index(x, "!set class_password=") == 1) { passe = substr(x, 21); vm = 1 }
      }
      close(f); if (!lisible) continue
      f = d "/" z "/.userlist"; n = 0
      while ((getline x < f) > 0) if (substr(x, 1, 1) == ":") n++
      close(f)
      r = login(c[2])
      printf "<li data-t=\"%s\" data-z=\"%s\" data-r=\"%s\" data-n=\"%d\" data-s=\"%s\" data-p=\"%d\" data-g=\"%s\">%s</li>\n", \
        zt[k], z, r, n, postes, (passe != "" && passe != "*"), gestion(z, r), net(c[3])
    }
  }' < /dev/null > "$pp_s/nova-plan.phtml"
exit 0

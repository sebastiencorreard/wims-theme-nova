# Nova : avatar de l'eleve (Avataaars de DiceBear ; demande de l'utilisateur, maquette validee le 2026-11-07).
# Appele par _widgets/avatar.phtml (accueil de l'eleve, module de confiance). Entree decoupee en sections :
#   #conf     feuilles ou sont poses les reglages --nova-... (site, structure, classe : la derniere l'emporte) ;
#   #fichier  log/classes/<structure ou classe>/score/<login>.nova_avatar : « choix cat.val,... » et « ouverts cat.val ... » ;
#             puis score/<login>.nova_pieces (2026-12-07, utilisateur) : pieces offertes, lignes « bonus <n> [date] [note] »,
#             ajoutees aux pieces gagnees (999 au plus) ; ecrit a la main, jamais par le theme.
#   #album    score/<login>.nova_album (2026-12-08, utilisateur) : « partage oui|non », « places <n> » (places achetees en plus
#             des 3 offertes, 0 a 3, a 4, 5 puis 6 pieces), « photo <cat.val,...> <nom|-> » (6 au plus ; nom encode par
#             nova.js, encodeURIComponent, lettres ASCII, chiffres et % seulement).
#   #stock    score/<eleve>.nova_badges de toutes les zones de la structure (niveaux des badges, le plus haut compte) ;
#   #zone <n> puis score/<eleve> et noscore/<eleve> de cette zone (« E... » = examen).
# Variables : auj (AAAAMMJJ) ; catalogue (_procs/avatar-catalogue.txt) ; ouvrir (cat.val a ouvrir avec des jetons) ;
#   choix (cat.val,cat.val,... a enregistrer). Les deux dernieres viennent de l'adresse : verifiees ici, element par element.
#   Album (2026-12-08) : album = photo | suppr | nom | place | partage, albumn = numero de la photo (1 a 6), albumv = valeur
#   (photo : cat.val,... a photographier ; nom : nom encode, vide = nom par defaut ; partage : oui | non). Aussi de l'adresse.
#
# Un exercice REUSSI compte une fois par jour (meme feuille ou examen, meme exercice, meme zone) quand :
#   sa note atteint --nova-avatar-seuil (sur 10, 7 par defaut) ;
#   la reponse arrive au moins --nova-avatar-secondes (15) apres l'ouverture de l'exercice (ligne « new » de la meme
#   session, de la meme feuille et du meme exercice) ;
#   et au plus --nova-avatar-max-jour (10) exercices comptent par jour.
# Jetons : --nova-avatar-depart (1) offerts au depart (2026-11-07, utilisateur : personnaliser tout de suite), puis
#   un par palier de --nova-avatar-paliers (« 3 10 20 30 40 »), puis un tous les --nova-avatar-pas (10) exercices.
# Un element ouvert le reste toujours (meme si son prix change) ; un element de badge s'ouvre au niveau du catalogue,
# badges actifs seulement. Un element absent du catalogue installe (achete sous une version plus recente de Nova) n'est ni
# montre ni compte dans les depenses, mais reste dans le fichier de l'eleve (2026-12-23 : perdu a l'ecriture suivante avant).
#
# Sortie :
#   avatar off | avatar on
#   jetons <gagnes> <depenses> <disponibles> <exercices comptes> <comptes aujourd'hui> <max par jour> <reste> <pourcent>
#   message - | ouvert | choix | refus
#   choix - | cat.val,cat.val,...      (choix enregistre, verifie, sans les elements hors saison)
#   elements cat:val:etat ...  (hors saison : absents)        (etat : libre, achete, <prix>, badge-<cle>-<niveau>-<0 ou 1 = atteint>)
#   ecrire 0|1, puis le nouveau contenu du fichier de l'eleve (2 lignes : choix, ouverts) ;
#   enfin <note de reussite> <secondes> <max par jour> (pour les regles affichees a l'eleve) ;
#   niveaux <cle>:<niveau atteint>:<badge propose 1|0> ... (fidelite, perseverance, echauffement, top) ;
#   avec -v niveaux=1 et l'avatar coupe : « avatar off » puis cette ligne seule (trombinoscope de l'enseignant).
#   album <galerie oui|non> <partage oui|non> <places> <prix de la place suivante | -> <message : - photo plein place suppr nom partage refus>
#   photos <photo> ...   (photo = <cat.val,... sans les elements hors saison | -> ~ <nom | -> ~ <categories rangees | ->)
#   ecrire-album 0|1, puis le nouveau contenu de score/<login>.nova_album (8 lignes au plus).

function jours(s,    y, m, d, era, yoe, doy, doe) {
  y = substr(s, 1, 4) + 0; m = substr(s, 5, 2) + 0; d = substr(s, 7, 2) + 0
  if (m <= 2) y--
  era = int(y / 400); yoe = y - era * 400
  doy = int((153 * (m > 2 ? m - 3 : m + 9) + 2) / 5) + d - 1
  doe = yoe * 365 + int(yoe / 4) - int(yoe / 100) + doy
  return era * 146097 + doe - 719468
}
function nombre(v, mini, maxi, defaut) {
  if (v !~ /^[0-9]+(\.[0-9]+)?$/) return defaut
  v += 0; if (v < mini) return mini; if (v > maxi) return maxi
  return v
}
# Secondes depuis 1970 d'un horodatage AAAAMMJJ.hh:mm:ss (sans le E des examens).
function secondes(t,    h) {
  h = substr(t, 10)
  return jours(substr(t, 1, 8)) * 86400 + substr(h, 1, 2) * 3600 + substr(h, 4, 2) * 60 + substr(h, 7, 2)
}
function actif(nom) {
  if (conf["badges"] != "oui") return 0
  return conf["badges-actifs"] == "" || conf["badges-actifs"] ~ ("(^|[ ,])(" nom "|tous)([ ,]|$)")
}
function ligneNiveaux() {
  return "niveaux fidelite:" (niv["fidelite"] + 0) ":" actif("fidelite") " perseverance:" (niv["perseverance"] + 0) ":" actif("perseverance") \
    " echauffement:" (niv["echauffement"] + 0) ":" actif("echauffement") " top:" (niv["top"] + 0) ":" actif("top")
}
# Etat d'un element pour cet eleve : libre, achete, <n> (a acheter, n pieces), badge-<cle>-<niveau>-<0|1>.
# Prix en pieces : un entier de 1 a 99 (1 et 2 seulement avant le 2026-12-07 ; bulle C.P. Company a 4, utilisateur).
function aPrix(p) { return p ~ /^[1-9][0-9]?$/ }
function etat(e,    p, b) {
  p = prix[e]
  if (p == "libre") return "libre"
  if (e in achete) return "achete"
  if (aPrix(p)) return p
  split(p, b, ":")
  return "badge-" b[1] "-" b[2] "-" ((actif(b[1]) && niv[b[1]] >= b[2] + 0) ? 1 : 0)
}
# Element de saison (4e champ du catalogue, « mois=12 » ou « mois=11,12 ») hors de sa periode, d'apres auj.
# Marques (categorie epingle, 2026-12-07) : traitees comme hors saison tant que --nova-avatar-marques n'est pas oui
# (ni montrees, ni achetables, ni dessinees ; achat et choix gardes).
function horsSaison(e,    m) {
  if (cat[e] == "epingle" && conf["avatar-marques"] != "oui") return 1
  if (!(e in saison)) return 0
  m = substr(auj, 5, 2) + 0
  return saison[e] !~ ("(=|,)" m "(,|$)")
}
# Choix sans les elements hors saison (ce qui est montre et dessine).
function deSaison(liste,    n, b, i, r) {
  n = split(liste, b, ","); r = ""
  for (i = 1; i <= n; i++) if (b[i] != "" && !horsSaison(b[i])) r = r (r == "" ? "" : ",") b[i]
  return r
}
function ouvert(e,    s) { s = etat(e); return s == "libre" || s == "achete" || s ~ /-1$/ }
# Choix verifie : chaque categorie au plus une fois, element du catalogue, de saison et ouvert (« » si rien ne reste).
function valide(liste,    m, b, i, e, r, vus) {
  m = split(liste, b, ","); r = ""
  for (i = 1; i <= m; i++) {
    e = b[i]
    if (!(e in prix) || horsSaison(e) || !ouvert(e) || (cat[e] in vus)) continue
    vus[cat[e]] = 1; r = r (r == "" ? "" : ",") e
  }
  return r
}
# Categories des elements hors saison d'un choix (« Noel » range : nova.js le dit sous la photo).
function ranges(liste,    m, b, i, r, vus) {
  m = split(liste, b, ","); r = ""
  for (i = 1; i <= m; i++) if ((b[i] in prix) && horsSaison(b[i]) && !(cat[b[i]] in vus)) { vus[cat[b[i]]] = 1; r = r (r == "" ? "" : ",") cat[b[i]] }
  return r
}
# Album : places en plus des 3 offertes (0 a 3) ; la k-ieme coute 3 + k pieces (4, 5, 6 ; utilisateur, 2026-12-08).
function prixPlaces(k,    i, t) { t = 0; for (i = 1; i <= k; i++) t += 3 + i; return t }

BEGIN {
  while ((getline l < catalogue) > 0) {
    if (l ~ /^#/) continue
    n = split(l, c, " ")
    if (n < 3 || n > 4 || (n == 4 && c[4] !~ /^mois=[0-9,]+$/)) continue
    e = c[1] "." c[2]
    ne++; ordre[ne] = e; prix[e] = c[3]; cat[e] = c[1]
    if (n == 4) saison[e] = c[4]
  }
  close(catalogue)
}

/^#conf$/ { section = "conf"; next }
/^#fichier$/ { section = "fichier"; next }
/^#album$/ { section = "album"; next }
/^#stock$/ { section = "stock"; next }
/^#zone / { section = "score"; zone = $2; next }

section == "conf" {
  n = split($0, morceaux, /[;{}]/)
  for (i = 1; i <= n; i++) {
    if (!match(morceaux[i], /--nova-[a-z0-9-]+[ \t]*:/)) continue
    cle = substr(morceaux[i], RSTART + 7, RLENGTH - 7); sub(/[ \t]*:$/, "", cle)
    v = substr(morceaux[i], RSTART + RLENGTH); gsub(/^[ \t]+|[ \t]+$/, "", v); gsub(/["']/, "", v)
    conf[cle] = v
  }
  next
}
section == "fichier" {
  if ($1 == "choix") ancienChoix = $2
  else if ($1 == "ouverts") { for (i = 2; i <= NF; i++) if ($i in prix) achete[$i] = 1; else if ($i ~ /^[A-Za-z0-9]+[.][A-Za-z0-9]+$/) inconnus = inconnus " " $i }
  else if ($1 == "bonus" && $2 ~ /^[0-9]+$/) bonus += $2
  next
}
section == "album" {
  if ($1 == "partage") partage = ($2 == "oui") ? "oui" : "non"
  else if ($1 == "places" && $2 ~ /^[0-3]$/) places = $2 + 0
  else if ($1 == "photo" && alN < 6 && NF >= 2) { alN++; alC[alN] = $2; alNom[alN] = (NF >= 3 && $3 ~ /^[A-Za-z0-9%._~-]+$/ && length($3) <= 60) ? $3 : "-" }
  next
}
section == "stock" {
  for (i = 2; i <= NF; i++) if ($i ~ /^niveau=/) { v = substr($i, 8) + 0; if (v > niv[$1]) niv[$1] = v }
  next
}
section == "score" {
  t = $1; ex = ""
  if (t ~ /^E/) { t = substr(t, 2); ex = "E" }
  if (t !~ /^[0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9]\.[0-9][0-9]:[0-9][0-9]:[0-9][0-9]$/) next
  k = zone " " ex $3 "." ($4 + 0)
  if ($5 == "new") { ouverture[$2, k] = secondes(t); next }
  if ($5 != "score" || $6 !~ /^[0-9]+(\.[0-9]+)?$/) next
  if (!(($2, k) in ouverture)) next
  reponses[++nr] = substr(t, 1, 8) " " k " " $6 " " (secondes(t) - ouverture[$2, k])
  next
}

END {
  # Trombinoscope de l'enseignant (avatars-classe.sh, -v niveaux=1) : niveaux des badges meme sans avatar.
  if (conf["avatar"] != "oui") { print "avatar off"; if (niveaux == 1) print ligneNiveaux(); exit }
  print "avatar on"
  seuil = nombre(conf["avatar-seuil"], 0, 10, 7)
  delai = int(nombre(conf["avatar-secondes"], 0, 600, 15))
  maxj = int(nombre(conf["avatar-max-jour"], 1, 100, 10))
  pas = int(nombre(conf["avatar-pas"], 1, 100, 10))
  depart = int(nombre(conf["avatar-depart"], 0, 20, 1))
  liste = conf["avatar-paliers"]; if (liste == "") liste = "3 10 20 30 40"
  m = split(liste, brut, /[ ,]+/); np = 0
  for (i = 1; i <= m && np < 20; i++) {
    if (brut[i] !~ /^[0-9]+$/) continue
    p = brut[i] + 0; if (p < 1) p = 1; if (np && p <= pal[np]) p = pal[np] + 1
    pal[++np] = p
  }
  if (!np) np = split("3 10 20 30 40", pal, " ")

  # Exercices comptes : une fois par jour et par exercice, au plus maxj par jour.
  total = 0; ajd = 0
  for (r = 1; r <= nr; r++) {
    split(reponses[r], c, " ")
    if (c[4] + 0 < seuil || c[5] + 0 < delai) continue
    cle = c[1] " " c[2] " " c[3]
    if (cle in compte) continue
    compte[cle] = 1
    if (parjour[c[1]] >= maxj) continue
    parjour[c[1]]++; total++
    if (c[1] == auj) ajd++
  }
  # Jetons gagnes et prochain seuil.
  gagnes = depart + (bonus > 999 ? 999 : bonus)
  for (i = 1; i <= np; i++) if (total >= pal[i]) gagnes++
  if (total >= pal[np]) { g = int((total - pal[np]) / pas); gagnes += g; avant = pal[np] + g * pas; apres = avant + pas }
  else { avant = 0; for (i = 1; i <= np; i++) { if (total >= pal[i]) avant = pal[i]; else { apres = pal[i]; break } } }
  reste = apres - total
  pc = int(100 * (total - avant) / (apres - avant))

  # Ouverture demandee (ouvrir=cat.val) : element a jetons, pas encore ouvert, assez de jetons.
  message = "-"
  depenses = 0; for (e in achete) if (aPrix(prix[e])) depenses += prix[e]
  depenses += prixPlaces(places + 0)
  if (ouvrir != "") {
    s = ((ouvrir in prix) && !horsSaison(ouvrir)) ? etat(ouvrir) : ""
    if (aPrix(s) && gagnes - depenses >= s + 0) { achete[ouvrir] = 1; depenses += s; message = "ouvert" }
    else message = "refus"
  }
  # Choix demande : chaque categorie au plus une fois, element ouvert ; sinon on garde l'ancien choix.
  nouveau = ""
  if (choix != "") {
    m = split(choix, brut, ",")
    for (i = 1; i <= m; i++) {
      e = brut[i]
      if (!(e in prix) || horsSaison(e) || !ouvert(e) || (cat[e] in pris)) continue
      pris[cat[e]] = 1; nouveau = nouveau (nouveau == "" ? "" : ",") e
    }
    # Elements hors saison de l'ancien choix : gardes pour leur saison (l'eleve ne les voit pas, il ne peut pas les retirer).
    if (nouveau != "") {
      m = split(ancienChoix, brut, ",")
      for (i = 1; i <= m; i++) if (brut[i] in prix && horsSaison(brut[i]) && !(cat[brut[i]] in pris)) {
        pris[cat[brut[i]]] = 1; nouveau = nouveau "," brut[i]
      }
      # Element inconnu de ce catalogue : garde tant que l'eleve n'a rien choisi dans sa categorie.
      for (i = 1; i <= m; i++) if (brut[i] ~ /^[A-Za-z0-9]+[.][A-Za-z0-9]+$/ && !(brut[i] in prix)) {
        e = brut[i]; sub(/[.].*/, "", e)
        if (!(e in pris)) { pris[e] = 1; nouveau = nouveau "," brut[i] }
      }
    }
    if (nouveau != "") message = (message == "refus") ? "refus" : "choix"
    else { nouveau = ancienChoix; message = "refus" }
  } else nouveau = ancienChoix

  # Album (2026-12-08) : une action a la fois ; le fichier n'est reecrit que si elle a abouti.
  if (partage == "") partage = "non"
  places += 0; messageA = "-"; ecrireA = 0
  if (album == "place") {
    if (places < 3 && gagnes - depenses >= places + 4) { depenses += places + 4; places++; messageA = "place"; ecrireA = 1 }
    else messageA = "refus"
  } else if (album == "photo") {
    v = valide(albumv)
    if (v == "") messageA = "refus"
    else if (alN >= places + 3) messageA = "plein"
    else { alN++; alC[alN] = v; alNom[alN] = "-"; messageA = "photo"; ecrireA = 1 }
  } else if (album == "suppr" || album == "nom") {
    i = (albumn ~ /^[1-6]$/) ? albumn + 0 : 0
    if (i < 1 || i > alN) messageA = "refus"
    else if (album == "suppr") { for (; i < alN; i++) { alC[i] = alC[i + 1]; alNom[i] = alNom[i + 1] } alN--; messageA = "suppr"; ecrireA = 1 }
    else if (albumv == "" || (albumv ~ /^[A-Za-z0-9%._~-]+$/ && length(albumv) <= 60)) { alNom[i] = (albumv == "" ? "-" : albumv); messageA = "nom"; ecrireA = 1 }
    else messageA = "refus"
  } else if (album == "partage") {
    if (albumv == "oui" || albumv == "non") { partage = albumv; messageA = "partage"; ecrireA = 1 } else messageA = "refus"
  }
  dispo = gagnes - depenses; if (dispo < 0) dispo = 0
  print "jetons " gagnes " " depenses " " dispo " " total " " ajd " " maxj " " reste " " pc
  print "message " message
  montre = deSaison(nouveau)
  print "choix " (montre == "" ? "-" : montre)
  ligne = "elements"
  for (i = 1; i <= ne; i++) { e = ordre[i]; if (horsSaison(e)) continue; ligne = ligne " " cat[e] ":" substr(e, length(cat[e]) + 2) ":" etat(e) }
  print ligne
  liste = ""; for (i = 1; i <= ne; i++) if (ordre[i] in achete) liste = liste " " ordre[i]
  liste = liste inconnus
  ecrire = (nouveau != ancienChoix || message == "ouvert") ? 1 : 0
  print "ecrire " ecrire
  print "choix " nouveau
  print "ouverts" liste
  print seuil " " delai " " maxj
  print ligneNiveaux()
  print "album " (conf["avatar-galerie"] == "oui" ? "oui" : "non") " " partage " " (places + 3) " " (places < 3 ? places + 4 : "-") " " messageA
  ligne = "photos"
  for (i = 1; i <= alN; i++) { v = deSaison(alC[i]); r = ranges(alC[i]); ligne = ligne " " (v == "" ? "-" : v) "~" alNom[i] "~" (r == "" ? "-" : r) }
  print ligne
  print "ecrire-album " ecrireA
  print "partage " partage
  print "places " places
  for (i = 1; i <= alN; i++) print "photo " alC[i] " " alNom[i]
}

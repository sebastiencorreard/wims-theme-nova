# Nova : les exercices sont-ils fermes en ce moment par la restriction d'acces ? (2026-12-07, utilisateur)
# Refait access_check de WIMS 4.32 (src/auth.c) avec checkhostt et checkhost (src/lines.c), pour un
# exercice d'un participant connecte : droits "class" et "exo". WIMS laisse ouvertes les pages adm/
# (examen, feuille, accueil) mais refuse l'exercice, APRES avoir demarre une session d'examen (essai
# compte, contributions-wims/examen-acces-ferme.txt) : nova.js previent avant le clic. WIMS garde le
# dernier mot (le calcul ici ne sert qu'a prevenir).
# Fichiers : restriction de la classe (access.conf), puis du site (log/wims.conf.access) : WIMS
# examine les deux, la premiere ligne qui convient decide dans chacun.
# Entree : -v now=aaaammjj.hh:mm:ss (wims_now) -v ip=REMOTE_ADDR -v host=REMOTE_HOST.
# Sortie : rien si ouvert ; sinon "ferme <fin> <now>", fin = aaaammjj.hh:mm (borne "<" de la
# ligne qui ferme, jokers remplaces) ou "-", now tel que recu.
# mawk 1.3.4 : ni and(), ni {n} dans les regex.

function hote(liste,    n, w, i, mot, pb, pe, cible) {
  liste = tolower(liste)
  gsub(/[^a-z0-9._-]/, " ", liste)
  sub(/^ +/, "", liste); sub(/ +$/, "", liste)
  if (liste == "all") return 1
  n = split(liste, w, " ")
  for (i = 1; i <= n; i++) {
    mot = w[i]
    if (length(mot) < 3) continue
    pb = (substr(mot, 1, 1) ~ /[a-z0-9]/) ? "+" : ""
    pe = (substr(mot, length(mot), 1) ~ /[a-z0-9]/) ? "+" : ""
    if (mot ~ /^[0-9.]+$/) cible = "+" ip "+"
    else if (host != "") cible = "+" tolower(host) "+"
    else cible = ""
    if (cible != "" && index(cible, pb mot pe)) return 1
  }
  return 0
}

# Remplace dans d (14 caracteres) les positions choisies par celles de maintenant.
function joker(d, tout,    i, c, r) {
  r = ""
  for (i = 1; i <= 14; i++) {
    c = substr(d, i, 1)
    if (tout ? (c !~ /[0-9]/) : (c == "*")) c = substr(now, i, 1)
    r = r c
  }
  return r
}

# 1 si l'heure et le poste conviennent ; pose fin (derniere borne "<").
function heurehote(spec,    n, t, i, mot, reste, d) {
  fin = "-"; reste = ""
  n = split(spec, t, /[ \t]+/)
  for (i = 1; i <= n; i++) {
    mot = t[i]
    if (mot == ">" || mot == "<") { if (i < n) { i++; mot = mot t[i] } }
    if (mot ~ /^>/ && length(mot) == 15) {
      d = substr(mot, 2)
      d = substr(d, 1, 8) "." substr(d, 10, 2) ":" substr(d, 13, 2)
      d = joker(d, 0)
      if (substr(now, 1, 14) < d) return 0
    } else if (mot ~ /^</ && length(mot) == 15) {
      d = joker(substr(mot, 2), 1)
      if (substr(now, 1, 14) > d) return 0
      fin = d
    } else reste = reste " " mot
  }
  sub(/^ +/, "", reste)
  if (reste == "") return 1
  return hote(reste)
}

FNR == 1 { decide = 0 }
decide { next }
{
  l = $0; sub(/^[ \t\r]+/, "", l); sub(/[ \t\r]+$/, "", l)
  if (l !~ /^[A-Za-z]/) next
  i = index(l, ":"); if (!i) next
  types = substr(l, 1, i - 1); spec = substr(l, i + 1)
  sub(/^[ \t]+/, "", spec)
  refus = 0
  if (substr(spec, 1, 1) == "!") { refus = 1; spec = substr(spec, 2); sub(/^[ \t]+/, "", spec) }
  fin = "-"
  if (spec != "" && !heurehote(spec)) next
  types = tolower(types); gsub(/[^a-z]/, " ", types)
  split("", pol); split("", acc)
  acc["class"] = 1; acc["exo"] = 1
  n = split(types, w, " "); vu = 0
  for (k = 1; k <= n; k++) {
    mot = w[k]; non = 0
    if (substr(mot, 1, 3) == "non") { mot = substr(mot, 4); non = 1 }
    if (mot == "exercise") mot = "exo"
    else if (mot == "recreation") mot = "recre"
    else if (mot == "document") mot = "doc"
    if (mot !~ /^(class|exo|tool|recre|doc|freework|local|com|hint)$/) continue
    if (non) acc[mot] = !acc[mot]
    pol[mot] = 1; vu = 1
  }
  if (!vu) next
  for (m in pol) if (!acc[m]) next
  if (refus) { print "ferme", fin, now; exit }
  decide = 1
}

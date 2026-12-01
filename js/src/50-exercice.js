
  /* ===== js/src/50-exercice.js : page de réponse, claviers, images cliquables, dominos ===== */
  /* Tableau du verdict mêlé (2026-11-12, utilisateur) : une colonne de réponses (« Votre réponse », « Bonne réponse ») est
   * centrée sous son titre quand toutes ses réponses sont courtes (au plus 10 rem de large : un nombre, un mot, une tuile),
   * sinon alignée à gauche (seuil choisi par Claude : au-delà, une phrase ou une expression se lit mieux à gauche). Cadre
   * d'une réponse vide à la taille d'une tuile dans un exercice à tuiles. Mesures refaites après MathJax (~1 s après
   * « load ») et au redimensionnement. */
  function alignerVerdict(table) {
    var seuil = 10 * (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);
    var largeur = function (c) {
      var w = 0;
      Array.prototype.forEach.call(c.childNodes, function (n) {
        var r = null, lignes = 1;
        if (n.nodeType === 1) { r = n.getBoundingClientRect(); lignes = n.getClientRects().length; }
        else if (n.nodeType === 3 && n.nodeValue.trim()) { var g = document.createRange(); g.selectNodeContents(n); r = g.getBoundingClientRect(); lignes = g.getClientRects().length; }
        // Une réponse coupée sur plusieurs lignes (cellule étroite, au téléphone) compte comme longue.
        if (r) w = Math.max(w, lignes > 1 ? Infinity : r.width);
      });
      return w;
    };
    var mesurer = function () {
      if (!table.isConnected) return;
      var tuile = table.querySelector('.fill_container > .drag_label');
      if (tuile) {
        var t = tuile.getBoundingClientRect();
        table.style.setProperty('--nova-vide-l', Math.round(t.width) + 'px');
        table.style.setProperty('--nova-vide-h', Math.round(t.height) + 'px');
      } else if (document.querySelector('.fill_container > .drag_label')) {
        table.style.setProperty('--nova-vide-l', '44px');
        table.style.setProperty('--nova-vide-h', '44px');
      }
      var corps = table.tBodies[0];
      [1, 2].forEach(function (k) {
        var cellules = Array.prototype.map.call(corps.rows, function (r) { return r.cells[k]; }).filter(Boolean);
        table.classList.toggle('nova-verdict-centre-' + (k + 1), cellules.length > 0 && cellules.every(function (c) { return largeur(c) <= seuil; }));
      });
    };
    mesurer();
    window.addEventListener('load', function () { mesurer(); setTimeout(mesurer, 1500); });
    if (document.readyState === 'complete') setTimeout(mesurer, 1500);
    var attente;
    window.addEventListener('resize', function () { clearTimeout(attente); attente = setTimeout(mesurer, 150); });
  }

  /* Exercice OEF (demande de l'utilisateur, 2026-10-05). « Envoyer la réponse » (div.send_answer) devient
   * « Valider ». Page de réponse (scripts/oef/answer.phtml) : le tableau « Analyse de votre réponse » (une
   * ligne par réponse : nom, réponse de l'élève, span.oef_indgood|oef_indbad|oef_indpartial|oef_indprec et la
   * bonne réponse en div.inline.tt) devient un verdict en tête de .oefanswer ; le CSS masque le reste du bloc
   * sauf .oef_feedbacks. La réponse réaffichée dans l'énoncé (scripts/oef/embed.phtml : div.oef_ind… suivi de
   * <sup><small>[k]</small></sup>, k = nom de la ligne) : rouge si fausse ; étoiles (depuis la place du bouton « Valider ») si tout est juste, la page vibre si tout est faux ;
   * oef_indneutral (bonne réponse non montrée) prend l'état de sa ligne. Ligne inconnue (conditions, « voir
   * l'analyse ») : rien ne change. */
  function retourReponse() {
    if (standard('reponse')) return;   // réglage « Réponse comme le thème standard »
    var textes = document.getElementById('nova-textes');
    var texte = function (cle, defaut) { return (textes && textes.getAttribute('data-' + cle)) || defaut; };
    document.querySelectorAll('.wimsbody .send_answer input[type="submit"]').forEach(function (b) {
      b.value = texte('valider', 'Submit');
      b.classList.add('nova-valider');
      // Place du bouton à l'envoi, à l'écran : les étoiles de la page de réponse en partiront.
      if (b.form) b.form.addEventListener('submit', function () {
        var r = b.getBoundingClientRect();
        try { sessionStorage.setItem('nova-valider', JSON.stringify({ l: r.left, t: r.top, w: r.width, h: r.height, quand: Date.now() })); } catch (e) { /* sans stockage : étoiles sur le verdict */ }
      });
    });
    var reponse = document.querySelector('.wimsbody .oefanswer');
    if (!reponse) return;
    var tableau = reponse.querySelector('table.answeranalysis');
    var lignes = [], inconnues = 0, conditions = 0;
    // Lignes du tableau seulement : une bonne réponse peut être elle-même un tableau (éléments à associer, OEF correspond),
    // dont les lignes ne sont pas des réponses (vécu, 2026-11-11 : verdict de WIMS laissé tel quel).
    if (tableau) tableau.querySelectorAll(':scope > tbody > tr, :scope > tr').forEach(function (tr) {
      // L'état est le span en tête de la dernière cellule : oef_ind… pour une réponse, oef_cond… pour une
      // condition (OUI/NON). La bonne réponse montrée à côté peut porter elle-même oef_indgood (étiquettes
      // clickfill, E3/measurement/oefdatagestion.fr, vécu 2026-10-05) : ne pas chercher ailleurs.
      var derniere = tr.lastElementChild;
      var marque = derniere && derniere.querySelector(':scope > span[class^="oef_ind"], :scope > span[class^="oef_cond"]');
      var m = marque && /^oef_(ind|cond)(good|bad|partial|prec)\b/.exec(marque.className);
      var etat = m ? { good: 'bonne', bad: 'mauvaise', partial: 'partielle', prec: 'precision' }[m[2]] : null;
      if (!etat) { if (tr.textContent.trim()) inconnues++; return; }
      var reponseEleve = m[1] === 'ind' && tr.children.length >= 3;
      if (m[1] === 'cond') conditions++;
      lignes.push({ etat: etat, nom: tr.children[0].textContent.replace(/[\s:=]+$/, '').trim(), nomEl: tr.children[0],
        condition: m[1] === 'cond', eleve: reponseEleve ? tr.children[1] : null, juste: reponseEleve ? tr.children[2].querySelector('div.inline.tt') : null, champs: [] });
    });
    // Lignes sans état (« voir l'analyse », renvois) : sans conséquence s'il y a des conditions, qui donnent
    // alors le verdict ; sinon, WIMS tel quel, et l'animation suit la note (noteSeule).
    if (!lignes.length || (inconnues && !conditions)) { reponse.classList.add('nova-retour-pret'); noteSeule(reponse); return; }

    // Réponses réaffichées dans l'énoncé, rattachées à leur ligne par le renvoi [k].
    var renvoiDe = function (el) { var r = el.nextElementSibling; return r && r.tagName === 'SUP' ? r.textContent.trim() : ''; };
    document.querySelectorAll('.oefstatement div[class*="oef_ind"]').forEach(function (champ) {
      var m = /\boef_ind(good|bad|partial|prec|neutral)\b/.exec(champ.className);
      if (!m) return;
      var nom = renvoiDe(champ);
      var ligne = lignes.filter(function (l) { return nom && l.nom === nom; })[0];
      if (ligne) ligne.champs.push(champ);
      else if (m[1] === 'bad') champ.classList.add('nova-faux');
    });
    // Réponses à choix (cases à cocher, mots à marquer, choix unique réaffichés en liste : scripts/oef/embed.phtml ;
    // variante A choisie par l'utilisateur le 2026-11-08) : chaque choix est marqué dans l'énoncé — cadre et
    // pastille ✓ (choisi, juste), ✕ (choisi à tort), ! en pointillé (oublié : oef_indforget), choix non retenus
    // pâlis ; sans bonne réponse montrée (presentgood=0), seulement « choisi », en couleur d'accent. Une ligne est
    // « à choix » si elle a plusieurs champs, ou si des choix non retenus (sans renvoi) sont à côté de son champ.
    // Réponse partiellement juste : WIMS marque tous les choix « partial » ; le bon est retrouvé dans sa liste
    // « la bonne réponse est … » (même image, ou même texte).
    var nonRetenus = Array.prototype.filter.call(document.querySelectorAll('.oefstatement div.inline[class*="oef_"]'), function (d) {
      return /\boef_(indforget|indneutral|empty)\b/.test(d.className) && !renvoiDe(d);
    });
    var voisin = function (champ) {
      var zone = champ.parentElement && champ.parentElement.parentElement;
      return zone && nonRetenus.some(function (d) { return zone.contains(d); });
    };
    var cleChoix = function (el) {
      var img = el.querySelector('img');
      return img ? 'img:' + img.getAttribute('src') : 'txt:' + el.textContent.replace(/\s+/g, ' ').trim();
    };
    var oublies = 0, aTort = 0, choixVus = false;
    lignes.forEach(function (ligne) {
      if (!ligne.champs.length || !(ligne.champs.length > 1 || ligne.champs.some(voisin))) return;
      ligne.choix = true;
      choixVus = true;
      var bons = null;
      if (ligne.juste) {
        bons = {};
        Array.prototype.forEach.call(ligne.juste.querySelectorAll('img'), function (i) { bons['img:' + i.getAttribute('src')] = true; });
        ligne.juste.textContent.split(',').forEach(function (t) { t = t.replace(/\s+/g, ' ').trim(); if (t) bons['txt:' + t] = true; });
      }
      ligne.champs.forEach(function (champ) {
        var m = /\boef_ind(good|bad|partial|prec|neutral)\b/.exec(champ.className);
        var etat = m[1] === 'good' ? 'juste' : m[1] === 'bad' ? 'faux' : 'pris';
        if (etat === 'pris' && m[1] !== 'neutral' && bons) etat = bons[cleChoix(champ)] ? 'juste' : 'faux';
        if (etat === 'faux') aTort++;
        champ.classList.add('nova-choix', 'nova-choix-' + etat);
      });
    });
    if (choixVus) nonRetenus.forEach(function (d) {
      if (/\boef_indforget\b/.test(d.className)) { d.classList.add('nova-choix', 'nova-choix-oublie'); oublies++; }
      else if (/\boef_indneutral\b/.test(d.className)) d.classList.add('nova-choix-neutre');
    });
    // Pastilles et noms des états, pour les lecteurs d'écran (pastille dessinée en CSS).
    document.querySelectorAll('.oefstatement .nova-choix').forEach(function (champ) {
      var etat = /nova-choix-(juste|faux|oublie|pris)/.exec(champ.className)[1];
      var p = document.createElement('span');
      p.className = 'nova-choix-pastille';
      p.setAttribute('role', 'img');
      p.setAttribute('aria-label', texte('choix-' + etat, { juste: 'chosen, correct', faux: 'chosen, wrong', oublie: 'missed', pris: 'chosen' }[etat]));
      champ.appendChild(p);
      // Choix « image » (figure, photo) : cadre collé à l'image. Une formule rendue en image par WIMS (formules en mode
      // image, réglage de l'élève ou du site) reste un choix « texte » : petite image, de la hauteur d'une ligne
      // (vu le 2026-11-08 : texte coupé par le cadre). Seuil : 40 px.
      var imgs = [].slice.call(champ.querySelectorAll('img'));
      var texteSeul = champ.textContent.replace(/\s+/g, '').length;
      if (!imgs.length || texteSeul) return;
      var classer = function () {
        if (imgs.some(function (i) { return !i.complete; })) return;
        if (imgs.some(function (i) { return Math.max(i.naturalHeight || 0, i.getBoundingClientRect().height) >= 40; })) champ.classList.add('nova-choix-image');
      };
      imgs.forEach(function (i) { if (!i.complete) i.addEventListener('load', classer); });
      classer();
    });
    // Le verdict ne répète plus les choix (demande de l'utilisateur, 2026-11-08) : « il manque n réponses »,
    // « n réponses choisies à tort ».
    var pluriel = function (n, cle, un, plusieurs) { return texte(cle + (n > 1 ? 's' : ''), n > 1 ? plusieurs : un).replace('%1', n); };
    lignes.forEach(function (ligne) {
      if (!ligne.choix || !ligne.juste || ligne.etat === 'bonne') return;
      var r = [];
      if (aTort) r.push(pluriel(aTort, 'choix-a-tort', '%1 answer chosen by mistake', '%1 answers chosen by mistake'));
      if (oublies) r.push(pluriel(oublies, 'choix-manque', '%1 answer missing', '%1 answers missing'));
      if (r.length) { ligne.resume = r.join(', '); ligne.juste = null; }
    });
    lignes.forEach(function (ligne) {
      if (ligne.etat === 'mauvaise' && !ligne.choix) ligne.champs.forEach(function (champ) { champ.classList.add('nova-faux'); });
    });

    var toutes = lignes.every(function (l) { return l.etat === 'bonne'; });
    var fausse = lignes.some(function (l) { return l.etat === 'mauvaise'; });
    // Animations seulement si le verdict est entier (demande de l'utilisateur, 2026-10-05) : étoiles quand
    // tout est juste, vibration quand tout est faux ; rien dans les cas intermédiaires.
    var toutesFausses = lignes.every(function (l) { return l.etat === 'mauvaise'; });
    var boite = document.createElement('div');
    boite.className = 'nova-verdict nova-verdict-' + (toutes ? 'bonne' : fausse ? 'mauvaise' : 'partielle');
    boite.setAttribute('role', 'status');
    var corps = document.createElement('div');
    corps.className = 'nova-verdict-corps';
    boite.appendChild(corps);
    var titre = document.createElement('p');
    titre.className = 'nova-verdict-titre';
    corps.appendChild(titre);
    // Nom d'une ligne : une formule (MathML, MathJax) est deplacee telle quelle, sans le « = » final (H4/math/quizzautomat
    // courseop, signale par l'utilisateur le 2026-11-27 : « 3 x 35 » pour 3 x 3/5, barre de fraction perdue en texte).
    var nomVers = function (el, ligne) {
      var source = ligne.nomEl;
      if (!source || !source.querySelector('.wims_mathml, math, mjx-container')) { el.appendChild(document.createTextNode(ligne.nom)); return; }
      var dernier = function () { var n = source.lastChild; while (n && n.nodeType === 3 && !n.nodeValue.trim()) { var p = n.previousSibling; source.removeChild(n); n = p; } return n; };
      var n = dernier();
      if (n && n.nodeType === 3) n.nodeValue = n.nodeValue.replace(/[\s:=]+$/, '');
      else if (n && n.nodeType === 1 && /^[\s=:]*$/.test(n.textContent) && n.textContent.trim()) source.removeChild(n);
      while (source.firstChild) el.appendChild(source.firstChild);
    };
    var libelle = function (etat) {
      return etat === 'mauvaise' ? texte('mauvaise', 'Wrong answer') : etat === 'partielle' ? texte('partielle', 'Partly correct answer')
        : etat === 'precision' ? texte('precision', 'Not precise enough') : texte('bonne', 'Correct answer');
    };
    // « …, la bonne réponse était X » : la bonne réponse de WIMS est déplacée (MathJax compris).
    var completer = function (el, ligne) {
      if (ligne.resume) el.appendChild(document.createTextNode(', ' + ligne.resume));
      if (!ligne.juste) return;
      el.appendChild(document.createTextNode(', ' + texte('bonne-etait', 'the correct answer was') + ' '));
      ligne.juste.classList.add('nova-verdict-juste');
      el.appendChild(ligne.juste);
    };
    // Reponse de l'eleve non vide : du texte, ou une image ou une formule seule (etiquettes images d'un exercice a cases,
    // H1/geometry/oefevalwimssym : prises pour des cases vides, signale par l'utilisateur le 2026-11-23).
    var reponseDonnee = function (el) { return !!(el.textContent.trim() || el.querySelector('img, svg, math, mjx-container')); };
    // Réponse hors énoncé, fausse : copie de la réponse de l'élève, en rouge.
    var eleve = function (ligne) {
      if (!ligne.eleve || ligne.champs.length || ligne.etat === 'bonne' || !reponseDonnee(ligne.eleve)) return;
      var p = document.createElement('p');
      p.className = 'nova-verdict-eleve';
      p.appendChild(document.createTextNode(texte('votre-reponse', 'Your answer:') + ' '));
      var copie = document.createElement('span');
      copie.className = ligne.etat === 'mauvaise' ? 'nova-faux' : '';
      while (ligne.eleve.firstChild) copie.appendChild(ligne.eleve.firstChild);
      p.appendChild(copie);
      corps.appendChild(p);
    };
    if (toutes) {
      titre.textContent = lignes.length > 1 ? texte('bonnes', 'Correct answers') : texte('bonne', 'Correct answer');
      // Étoiles sur la réponse réaffichée dans l'énoncé (demande de l'utilisateur, 2026-11-11), sinon comme avant.
      etoiles(boite, [].concat.apply([], lignes.map(function (l) { return l.champs; })));
    } else if (lignes.length === 1) {
      titre.textContent = libelle(lignes[0].etat);
      completer(titre, lignes[0]);
      eleve(lignes[0]);
    } else if (lignes.some(function (l) { return l.etat === 'bonne'; })) {
      // Réponses justes et à revoir mêlées (variante A, choisie par l'utilisateur le 2026-11-12 ; avant : deux colonnes
      // Justes | À revoir, 2026-10-08) : carte neutre, titre « n réponses justes sur N », puis un tableau dans l'ordre des
      // réponses : [k] | votre réponse (verte si juste, rouge si fausse) | la bonne réponse de WIMS (déplacée, MathJax
      // compris ; une coche pour une réponse juste). Les renvois [k] de l'énoncé restent tous.
      var justes = lignes.filter(function (l) { return l.etat === 'bonne'; }).length;
      titre.textContent = texte(justes > 1 ? 'justes-sur' : 'juste-sur', justes > 1 ? '%1 correct answers out of %2' : '%1 correct answer out of %2')
        .replace('%1', justes).replace('%2', lignes.length);
      boite.className = 'nova-verdict nova-verdict-mixte';
      var cadre = document.createElement('div');
      cadre.className = 'nova-verdict-cadre';
      var table = document.createElement('table');
      table.className = 'nova-verdict-tableau';
      // Conditions de l'auteur seulement (« 25 : OUI », H1/number/OEFevalwimsope decomp ; signalé par l'utilisateur,
      // 2026-11-12) : ni réponse de l'élève ni bonne réponse à montrer ; deux colonnes, nom et pastille, sans en-tête.
      // Idem quand WIMS ne montre aucune reponse, ni de l'eleve ni la bonne (option noanalyzeprint de l'auteur, quizzautomat
      // courseop, 2026-11-27 : colonne de cadres vides) : nom et pastille ; une reponse placee dans l'enonce y reste marquee.
      var sansReponses = lignes.every(function (l) { return l.condition; }) || lignes.every(function (l) {
        return !l.condition && !(l.eleve && reponseDonnee(l.eleve)) && !l.juste && !l.resume;
      });
      var entete = sansReponses ? null : table.createTHead().insertRow();
      if (entete) [['', 'num'], [texte('votre-reponse', 'Your answer:').replace(/\s*:\s*$/, ''), 'eleve'], [texte('bonne', 'Correct answer'), 'bonne']].forEach(function (c) {
        var th = document.createElement('th');
        th.scope = 'col';
        th.className = 'nova-verdict-col-' + c[1];
        th.textContent = c[0];
        entete.appendChild(th);
      });
      var tbody = table.createTBody();
      // Ordre de l'énoncé : WIMS range son analyse dans l'ordre de ses réponses (l'unité d'abord dans une soustraction
      // posée, E6/number/OEFaddsous) ; renvois numérotés triés par numéro.
      var ordre = lignes.slice();
      // Nom de ligne « 2 » ou « [2] » (réponse placée dans l'énoncé).
      var numero = function (l) { var m = /^\[?(\d+)\]?$/.exec(l.nom); return m ? +m[1] : NaN; };
      if (ordre.every(function (l) { return !l.condition && !isNaN(numero(l)); })) ordre.sort(function (x, y) { return numero(x) - numero(y); });
      ordre.forEach(function (ligne) {
        var tr = tbody.insertRow();
        tr.className = 'nova-verdict-ligne-' + ligne.etat;
        var num = document.createElement('th');
        num.scope = 'row';
        num.className = 'nova-verdict-num';
        if (ligne.nom && !ligne.condition && /^\d+$/.test(ligne.nom)) num.textContent = '[' + ligne.nom + ']';
        else if (ligne.nom) nomVers(num, ligne);
        tr.appendChild(num);
        var celEleve = tr.insertCell();
        if (ligne.condition || sansReponses) {
          // Condition (OUI / NON) : pastille ✓ ou ✕ dans la colonne « Bonne réponse » (seule colonne sans réponse).
          var marque = document.createElement('span');
          marque.className = ligne.etat === 'bonne' ? 'nova-verdict-coche' : 'nova-verdict-croix';
          marque.setAttribute('role', 'img');
          marque.setAttribute('aria-label', libelle(ligne.etat));
          (sansReponses ? celEleve : tr.insertCell()).appendChild(marque);
          return;
        }
        var celBonne = tr.insertCell();
        var donnee = ligne.eleve && reponseDonnee(ligne.eleve) ? document.createElement('span') : null;
        if (donnee) {
          while (ligne.eleve.firstChild) donnee.appendChild(ligne.eleve.firstChild);
          donnee.className = ligne.etat === 'bonne' ? 'nova-juste' : ligne.etat === 'mauvaise' ? 'nova-faux' : 'nova-partiel';
          celEleve.appendChild(donnee);
        }
        if (ligne.etat === 'bonne') {
          if (!donnee) {
            // Case laissée vide à raison : cadre vert vide.
            var videJuste = document.createElement('span');
            videJuste.className = 'nova-juste nova-verdict-vide';
            celEleve.appendChild(videJuste);
          }
          var coche = document.createElement('span');
          coche.className = 'nova-verdict-coche';
          coche.setAttribute('role', 'img');
          coche.setAttribute('aria-label', texte('bonne', 'Correct answer'));
          celBonne.appendChild(coche);
          return;
        }
        if (!donnee && ligne.etat === 'mauvaise') {
          // Case laissée vide : cadre rouge vide, nommé pour les lecteurs d'écran.
          var vide = document.createElement('span');
          vide.className = 'nova-faux nova-verdict-vide';
          vide.setAttribute('role', 'img');
          vide.setAttribute('aria-label', libelle('mauvaise'));
          celEleve.appendChild(vide);
        } else if (ligne.etat !== 'mauvaise') {
          var etat = document.createElement('span');
          etat.className = 'nova-verdict-etat';
          etat.textContent = libelle(ligne.etat);
          celEleve.appendChild(etat);
        }
        if (ligne.juste) {
          ligne.juste.classList.add('nova-verdict-juste', 'nova-juste');
          celBonne.appendChild(ligne.juste);
        } else if (ligne.resume) celBonne.appendChild(document.createTextNode(ligne.resume));
      });
      cadre.appendChild(table);
      corps.appendChild(cadre);
      if (!sansReponses) alignerVerdict(table);
    } else {
      titre.textContent = libelle(fausse ? 'mauvaise' : 'partielle');
      var liste = document.createElement('ul');
      lignes.forEach(function (ligne) {
        if (ligne.etat === 'bonne') return;
        var li = document.createElement('li');
        // Le titre dit déjà « Mauvaise réponse » : « [k] : la bonne réponse était X » suffit.
        if (ligne.nom) { nomVers(li, ligne); li.appendChild(document.createTextNode(' : ')); }
        if (ligne.etat === 'mauvaise' && ligne.juste) {
          li.appendChild(document.createTextNode(texte('bonne-etait', 'the correct answer was') + ' '));
          ligne.juste.classList.add('nova-verdict-juste');
          li.appendChild(ligne.juste);
        } else {
          li.appendChild(document.createTextNode(libelle(ligne.etat)));
          completer(li, ligne);
        }
        liste.appendChild(li);
      });
      corps.appendChild(liste);
      lignes.forEach(eleve);
    }
    reponse.insertBefore(boite, reponse.firstChild);
    reponse.classList.add('nova-retour', 'nova-retour-pret');
    noteExamen(reponse, boite, texte);
    // Renvois [k] de l'énoncé sans usage (demande de l'utilisateur, 2026-11-12) : le verdict ne les cite pas quand tout est
    // juste ou qu'il n'y a qu'une réponse, et le tableau de WIMS qu'ils désignent est masqué. Masqués (pas retirés).
    if (toutes || lignes.length === 1) {
      document.querySelectorAll('.oefstatement div.inline[class*="oef_"] + sup').forEach(function (sup) {
        if (/^\[[^\]]*\]$/.test(sup.textContent.trim())) sup.classList.add('nova-renvoi-inutile');
      });
    }
    if (toutesFausses) vibrer();
  }

  // Note de l'exercice en examen (2026-11-28, utilisateur) : le verdict masque .answer_analysis, donc la note de WIMS
  // (span.oef_modulescore, scripts/oef/answer.phtml) ; en session d'examen, un bouton « Voir ma note » la montre. La note
  // (et les félicitations, la pénalité de retard) est déplacée sous le verdict, cachée jusqu'au clic. Hors examen : rien.
  function noteExamen(reponse, boite, texte) {
    var session = (location.search.match(/[?&]session=([^&]*)/) || [])[1] || '';
    if (!/_exam/.test(session) && !document.body.classList.contains('nova-examen-session')) return;
    var note = reponse.querySelector('.answer_analysis .oef_modulescore');
    if (!note || !note.textContent.trim()) return;
    var bloc = document.createElement('div');
    bloc.className = 'nova-note-examen';
    var bouton = document.createElement('button');
    bouton.type = 'button';
    bouton.className = 'wims_button wims_secondary_button nova-voir-note';
    bouton.textContent = texte('voir-note', 'See my score');
    var cadre = document.createElement('p');
    cadre.className = 'nova-note-examen-texte';
    cadre.hidden = true;
    cadre.setAttribute('aria-live', 'polite');
    [note].concat(Array.prototype.slice.call(reponse.querySelectorAll('.answer_analysis :is(.oef_congratulations, .oef_penalty)')))
      .forEach(function (el) { cadre.appendChild(el); cadre.appendChild(document.createTextNode(' ')); });
    bouton.addEventListener('click', function () { cadre.hidden = false; bouton.hidden = true; });
    bloc.appendChild(bouton);
    bloc.appendChild(cadre);
    boite.parentNode.insertBefore(bloc, boite.nextSibling);
  }

  // Verdict que Nova ne sait pas lire (tableau vide : le verdict est dans les commentaires de l'auteur, ex.
  // H4/algebra/factorcom.fr) : WIMS tel quel ; étoiles si la note de l'exercice est 10/10, vibration si 0/10
  // (span.oef_modulescore : « … une note de N sur 10 », chiffres lus quelle que soit la langue).
  function noteSeule(reponse) {
    var note = reponse.querySelector('.oef_modulescore');
    var m = note && /(\d+(?:[.,]\d+)?)\D+10(?:\D|$)/.exec(note.textContent);
    if (!m) return;
    var n = parseFloat(m[1].replace(',', '.'));
    if (n >= 10) etoiles(reponse);
    else if (n === 0) vibrer();
  }

  // Petites étoiles (CSS : .nova-etoiles, sans animation si l'élève la refuse). Centrées sur la réponse de
  // l'élève réaffichée dans l'énoncé (cibles, une nuée par champ visible, quatre au plus ; demande de
  // l'utilisateur, 2026-11-11) ; à défaut, sur la place du bouton « Valider » à l'envoi (2026-10-05, position
  // fixe, toujours à l'écran) ; à défaut (envoi ancien ou inconnu), sur l'élément donné.
  function etoiles(el, cibles) {
    if (animationsCoupees()) return;
    // Une réponse en image n'a pas encore sa taille avant « load » : attendre, sinon la nuée part ailleurs.
    if (cibles && cibles.length && document.readyState !== 'complete') {
      window.addEventListener('load', function () { etoiles(el, cibles); }, { once: true });
      return;
    }
    var place = null;
    try {
      place = JSON.parse(sessionStorage.getItem('nova-valider') || 'null');
      sessionStorage.removeItem('nova-valider');
    } catch (e) { place = null; }
    var rects = (cibles || []).map(function (c) { return c.getBoundingClientRect(); }).filter(function (r) {
      return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
    }).slice(0, 4);
    if (rects.length) {
      rects.forEach(function (r) {
        var n = nueeEtoiles(Math.max(5, Math.round(12 / rects.length)));
        n.style.left = (r.left + scrollX) + 'px';
        n.style.top = (r.top + scrollY) + 'px';
        n.style.width = r.width + 'px';
        n.style.height = r.height + 'px';
        n.style.zIndex = '60';
        poserEtoiles(document.body, n);
      });
      return;
    }
    var nuee = nueeEtoiles(12);
    if (place && Date.now() - place.quand < 120000 && place.w > 0) {
      nuee.classList.add('nova-etoiles-valider');
      nuee.style.left = Math.max(0, Math.min(place.l, innerWidth - place.w)) + 'px';
      nuee.style.top = Math.max(60, Math.min(place.t, innerHeight - place.h)) + 'px';
      nuee.style.width = place.w + 'px';
      nuee.style.height = place.h + 'px';
      el = document.body;
    }
    if (el !== document.body) el.classList.add('nova-etoile-source');
    poserEtoiles(el, nuee);
  }
  function nueeEtoiles(nombre) {
    var nuee = document.createElement('span');
    nuee.className = 'nova-etoiles';
    nuee.setAttribute('aria-hidden', 'true');
    var couleurs = ['var(--nova-note-jaune)', 'var(--nova-accent)', 'var(--nova-note-jaune)', 'var(--nova-note-vert)'];
    var milieu = (nombre - 1) / 2;
    for (var i = 0; i < nombre; i++) {
      var s = document.createElement('span');
      s.textContent = '\u2605';
      s.style.setProperty('--x', (nombre > 1 ? 20 + i * 60 / (nombre - 1) : 50) + '%');
      s.style.setProperty('--dx', ((i - milieu) * 9 * 11 / Math.max(1, nombre - 1) + Math.random() * 16 - 8).toFixed(0) + 'px');
      s.style.setProperty('--h', (-70 - Math.random() * 50).toFixed(0) + 'px');
      s.style.setProperty('--d', (Math.random() * 0.35).toFixed(2) + 's');
      s.style.setProperty('--t', (11 + Math.random() * 9).toFixed(0) + 'px');
      s.style.setProperty('--r', (Math.random() * 120 - 60).toFixed(0) + 'deg');
      s.style.setProperty('--c', couleurs[i % couleurs.length]);
      nuee.appendChild(s);
    }
    return nuee;
  }
  function poserEtoiles(parent, nuee) {
    parent.appendChild(nuee);
    setTimeout(function () { if (nuee.parentNode) nuee.parentNode.removeChild(nuee); }, 2500);
  }

  // Réponse fausse : toute la page vibre, brièvement (demande de l'utilisateur, 2026-10-05).
  function vibrer() {
    if (animationsCoupees()) return;
    var racine = document.documentElement;
    racine.classList.add('nova-vibre');
    setTimeout(function () { racine.classList.remove('nova-vibre'); }, 600);
  }

  /* Champs de réponse d'un exercice (scripts/anstype/*.input : le type n'est pas visible dans le HTML) :
   * - ni correction automatique, ni vérification d'orthographe (qui trahirait une faute dans une réponse en
   *   mots), ni majuscule automatique (WIMS n'en protège pas « units » et « sigunits ») ;
   * - pas de pavé numérique : un champ « numeric » accepte le signe moins et les fractions (2/3), absents
   *   des pavés décimal ou téléphone (iPhone surtout) ; le clavier texte reste le seul complet ;
   * - Entrée dans un champ alors qu'un autre est vide : passe au champ vide suivant au lieu d'envoyer
   *   (WIMS refuserait l'envoi) ; touche Entrée du téléphone « Suivant », puis « OK » sur le dernier ;
   * - focus sur le premier champ à l'ouverture.
   * Demande de l'utilisateur, 2026-10-06. */
  function claviersReponse() {
    var form = document.forms.replyform;
    if (!form) return;
    var champs = Array.prototype.filter.call(form.querySelectorAll('input[name^="reply"], textarea[name^="reply"]'), function (c) {
      return c.tagName === 'TEXTAREA' || !c.type || c.type === 'text';
    });
    champs.forEach(function (c) {
      c.setAttribute('autocapitalize', 'off');
      c.setAttribute('autocorrect', 'off');
      c.setAttribute('spellcheck', 'false');
      c.setAttribute('autocomplete', 'off');
    });
    var lignes = champs.filter(function (c) { return c.tagName === 'INPUT' && !c.readOnly; });
    var vide = function (c) { return !c.value.trim(); };
    var majour = function () {
      lignes.forEach(function (c) {
        var autreVide = lignes.some(function (d) { return d !== c && vide(d); });
        c.setAttribute('enterkeyhint', autreVide ? 'next' : 'go');
      });
    };
    lignes.forEach(function (c, i) {
      c.addEventListener('input', majour);
      c.addEventListener('keydown', function (ev) {
        if (ev.key !== 'Enter' || ev.isComposing || ev.shiftKey || ev.altKey || ev.ctrlKey || ev.metaKey) return;
        var suivants = lignes.slice(i + 1).concat(lignes.slice(0, i));
        var cible = suivants.filter(vide)[0];
        if (!cible) return;                       // tout est rempli : envoi normal
        ev.preventDefault();
        cible.focus();
      });
    });
    majour();
    // Focus sur le premier champ de réponse (demande de l'utilisateur, 2026-10-06) : champ texte ou zone de
    // texte, sans défilement (l'énoncé reste en vue), seulement si rien d'autre n'a le focus.
    var premier = champs.filter(function (c) { return !c.readOnly && !c.disabled && c.getClientRects().length; })[0];
    var actif = document.activeElement;
    if (premier && (!actif || actif === document.body || actif === document.documentElement)) {
      try { premier.focus({ preventScroll: true }); } catch (e) { premier.focus(); }
    }
  }

  /* Tuiles à déplacer des exercices (dragfill, correspond… : bibliothèque Dynapi de WIMS, DragEvent, qui
   * n'écoute que la souris) : au doigt, le téléphone faisait défiler la page au lieu de déplacer la tuile.
   * Pont tactile (demande de l'utilisateur, 2026-10-06) : un toucher qui commence sur une couche Dynapi
   * déplaçable (écouteur DragEvent.lyrListener) ne fait plus défiler ; dès que le doigt bouge, il devient
   * mousedown / mousemove / mouseup pour Dynapi. Un simple toucher reste un « clic » (tuile puis
   * destination). */
  function glisserTactile() {
    var dyn = window.DynObject, drag = window.DragEvent;
    if (!dyn || !dyn.all || !drag || !drag.lyrListener || !('ontouchstart' in window)) return;
    var deplacable = function (el) {
      for (; el && el !== document.body; el = el.parentElement) {
        var obj = el.id && dyn.all[el.id];
        if (obj && obj._listeners && obj._listeners.indexOf(drag.lyrListener) >= 0) return el;
      }
      return null;
    };
    // Dynapi remplace window.MouseEvent par sa propre classe : évènement natif par document.createEvent.
    var souris = function (type, cible, x, y) {
      var e = document.createEvent('MouseEvents');
      e.initMouseEvent(type, true, true, window, 1, x, y, x, y, false, false, false, false, 0, null);
      (cible || document.body).dispatchEvent(e);
    };
    // Hors de l'écran, elementFromPoint ne renvoie rien : le body (Dynapi ne sait pas traiter le document).
    var sous = function (x, y) { return document.elementFromPoint(x, y) || document.body; };
    var etat = null;
    document.addEventListener('touchstart', function (ev) {
      etat = null;
      if (ev.touches.length !== 1 || !deplacable(ev.target)) return;
      var t = ev.touches[0];
      etat = { cible: ev.target, x: t.clientX, y: t.clientY, glisse: false };
    }, { capture: true, passive: true });
    document.addEventListener('touchmove', function (ev) {
      if (!etat) return;
      ev.preventDefault();                       // dès le premier mouvement : la page ne défile pas
      var t = ev.touches[0];
      if (!etat.glisse) {
        if (Math.abs(t.clientX - etat.x) + Math.abs(t.clientY - etat.y) < 6) return;
        etat.glisse = true;
        souris('mousedown', etat.cible, etat.x, etat.y);
      }
      souris('mousemove', sous(t.clientX, t.clientY), t.clientX, t.clientY);
    }, { capture: true, passive: false });
    var finir = function (ev) {
      if (!etat) return;
      var e = etat; etat = null;
      if (!e.glisse) return;                     // simple toucher : le navigateur fait son « clic »
      if (ev.cancelable) ev.preventDefault();    // pas de clic en plus après un glissement
      var t = ev.changedTouches[0];
      souris('mouseup', sous(t.clientX, t.clientY), t.clientX, t.clientY);
    };
    document.addEventListener('touchend', finir, { capture: true, passive: false });
    document.addEventListener('touchcancel', finir, { capture: true, passive: false });
  }

  /* Clavier mathématique tactile (disposition A choisie par l'utilisateur, 2026-10-06), activé par une
   * surcharge CSS (:root { --nova-clavier-maths: oui; }, jetons.css), sur un écran tactile seulement. Il
   * remplace le clavier du téléphone (inputmode="none") dans tous les champs texte de réponse ; « ABC » rend
   * le clavier du téléphone pour le champ, un petit bouton « 123 » à côté du champ ramène au clavier Nova.
   * x² → ^2, x³ → ^3, √ → sqrt() (curseur entre les parenthèses), ×10ˣ → *10^, × → *, ÷ → /. Entrée :
   * « Suivant » vers le champ vide suivant, sinon « OK » (bouton d'envoi de WIMS, sa vérification comprise).
   * Les touches ne prennent pas le focus (pointerdown sans action par défaut) : le curseur reste dans le
   * champ. */
  function clavierMaths() {
    var form = document.forms.replyform;
    if (!form || !window.matchMedia || !window.matchMedia('(pointer: coarse)').matches) return;
    var reglage = racineStyle().getPropertyValue('--nova-clavier-maths').trim().toLowerCase();
    if (!/^["']?(oui|yes|on|1)["']?$/.test(reglage)) return;
    var textes = document.getElementById('nova-textes');
    var t = function (n, d) { return (textes && textes.getAttribute('data-texte-clavier' + (n ? '-' + n : ''))) || d; };
    var champs = Array.prototype.filter.call(form.querySelectorAll('input[name^="reply"]'), function (c) {
      return (!c.type || c.type === 'text') && !c.readOnly && !c.disabled;
    });
    if (!champs.length) return;
    var natifs = [];
    var svg = function (d) {
      return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" ' +
        'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
    };
    var exp = function (b, e) { return b + '<sup>' + e + '</sup>'; };
    // Disposition A, colonnes permutées (demande de l'utilisateur, 2026-10-06) : chiffres et opérations à
    // gauche, fonctions et navigation à droite, « Suivant » en bas à droite. c = classe, v = texte écrit ou
    // action, a = nom accessible.
    var touches = [
      { l: '7' }, { l: '8' }, { l: '9' }, { l: '\u00F7', c: 'f', v: '/' },
      { l: exp('x', '2'), c: 'f', v: '^2', a: t('carre', 'Squared') }, { l: exp('x', '3'), c: 'f', v: '^3', a: t('cube', 'Cubed') },
      { l: '\u221A', c: 'f', v: 'racine', a: t('racine', 'Square root') },
      { l: '4' }, { l: '5' }, { l: '6' }, { l: '\u00D7', c: 'f', v: '*' },
      { l: '(' }, { l: ')' }, { l: '\u00D710' + '<sup>x</sup>', c: 'f', v: '*10^', a: t('puissance10', 'Times ten to the power') },
      { l: '1' }, { l: '2' }, { l: '3' }, { l: '\u2212', c: 'f', v: '-' },
      { l: svg('<path d="M15 6l-6 6 6 6"/>'), c: 'nav', v: 'gauche', a: t('gauche', 'Move left') },
      { l: svg('<path d="M9 6l6 6-6 6"/>'), c: 'nav', v: 'droite', a: t('droite', 'Move right') },
      { l: svg('<path d="M21 5H9l-6 7 6 7h12z"/><path d="M17 9l-5 6M12 9l5 6"/>'), c: 'nav', v: 'effacer', a: t('effacer', 'Delete') },
      { l: '0', c: 's2' }, { l: '.' }, { l: '+', c: 'f' },
      { l: 'ABC', c: 'abc', v: 'abc', a: t('abc', 'Phone keyboard') }, { l: '', c: 'ok s2', v: 'entree' }
    ];
    var clavier = document.createElement('div');
    clavier.className = 'nova-clavier';
    clavier.setAttribute('role', 'group');
    clavier.setAttribute('aria-label', t('', 'Math keyboard'));
    clavier.hidden = true;
    var entree = null;
    touches.forEach(function (k) {
      var b = document.createElement('button');
      b.type = 'button';
      b.tabIndex = -1;
      b.className = 'nova-touche' + (k.c ? ' ' + k.c : '');
      b.innerHTML = '<span>' + k.l + '</span>';
      b.setAttribute('data-v', k.v || k.l);
      if (k.a) b.setAttribute('aria-label', k.a);
      if (k.v === 'entree') entree = b;
      clavier.appendChild(b);
    });
    document.body.appendChild(clavier);

    var champ = null;
    var evenement = function (c) { var e = document.createEvent('Event'); e.initEvent('input', true, true); c.dispatchEvent(e); };
    var vide = function (c) { return !c.value.trim(); };
    var suivantVide = function () {
      var i = champs.indexOf(champ);
      return champs.slice(i + 1).concat(champs.slice(0, i)).filter(vide)[0] || null;
    };
    var majEntree = function () {
      if (!entree || !champ) return;
      var suite = suivantVide();
      entree.querySelector('span').textContent = suite ? t('suivant', 'Next') : t('ok', 'OK');
    };
    var inserer = function (txt, recul) {
      var a = champ.selectionStart, b = champ.selectionEnd;
      champ.setRangeText(txt, a, b, 'end');
      if (recul) { var q = champ.selectionStart - recul; champ.setSelectionRange(q, q); }
      evenement(champ);
    };
    var agir = function (v) {
      if (!champ) return;
      var a = champ.selectionStart, b = champ.selectionEnd;
      if (v === 'gauche') { var g = a === b ? Math.max(0, a - 1) : a; champ.setSelectionRange(g, g); }
      else if (v === 'droite') { var d = a === b ? Math.min(champ.value.length, b + 1) : b; champ.setSelectionRange(d, d); }
      else if (v === 'effacer') {
        if (a !== b) champ.setRangeText('', a, b, 'end');
        else if (a > 0) champ.setRangeText('', a - 1, a, 'end');
        evenement(champ);
      }
      else if (v === 'racine') inserer('sqrt()', 1);
      else if (v === 'abc') natif(champ);
      else if (v === 'entree') {
        var suite = suivantVide();
        if (suite) { suite.focus(); return; }
        var envoi = form.querySelector('.send_answer input[type="submit"], input[type="submit"]');
        if (envoi) envoi.click(); else form.submit();
      }
      else inserer(v);
      majEntree();
    };
    // Les touches ne prennent pas le focus : le curseur reste dans le champ.
    clavier.addEventListener('pointerdown', function (ev) { if (ev.target.closest('.nova-touche')) ev.preventDefault(); });
    clavier.addEventListener('mousedown', function (ev) { ev.preventDefault(); });
    clavier.addEventListener('click', function (ev) {
      var b = ev.target.closest('.nova-touche');
      if (b) agir(b.getAttribute('data-v'));
    });

    var afficher = function (c) {
      champ = c;
      clavier.hidden = false;
      document.documentElement.classList.add('nova-clavier-ouvert');
      document.documentElement.style.setProperty('--nova-clavier-h', clavier.offsetHeight + 'px');
      majEntree();
      // Le champ reste visible au-dessus du clavier.
      var r = c.getBoundingClientRect(), bas = window.innerHeight - clavier.offsetHeight - 12;
      if (r.bottom > bas) window.scrollBy(0, r.bottom - bas);
      else if (r.top < 72) window.scrollBy(0, r.top - 72);
    };
    var cacher = function () {
      clavier.hidden = true;
      document.documentElement.classList.remove('nova-clavier-ouvert');
    };
    // « ABC » : clavier du téléphone pour ce champ ; « 123 » à côté du champ pour revenir.
    var natif = function (c) {
      if (natifs.indexOf(c) < 0) natifs.push(c);
      c.setAttribute('inputmode', 'text');
      c.classList.add('nova-champ-natif');
      cacher();
      c.blur();
      c.focus();
    };
    champs.forEach(function (c) {
      c.setAttribute('inputmode', 'none');
      // Liste de suggestions vide de WIMS (list="emptylist", contre la saisie automatique) : une flèche ▼
      // apparaît sur le champ au téléphone ; inutile ici (autocomplete déjà coupé par claviersReponse).
      c.removeAttribute('list');
      c.addEventListener('input', majEntree);
    });
    // Pastille flottante en bas à droite, quand le clavier Nova est rangé : le rouvre sur le dernier champ
    // utilisé (demande de l'utilisateur, 2026-10-06). Elle suit le haut du clavier du téléphone s'il est
    // ouvert (visualViewport).
    var dernier = champs[0];
    var pastille = document.createElement('button');
    pastille.type = 'button';
    pastille.className = 'nova-pastille-clavier';
    pastille.setAttribute('aria-label', t('123', 'Math keyboard'));
    pastille.title = t('123', 'Math keyboard');
    pastille.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 8h.01"/><path d="M12 12h.01"/><path d="M14 8h.01"/><path d="M16 12h.01"/><path d="M18 8h.01"/><path d="M6 8h.01"/><path d="M7 16h10"/><path d="M8 12h.01"/><rect width="20" height="16" x="2" y="4" rx="2"/></svg>';
    pastille.addEventListener('pointerdown', function (ev) { ev.preventDefault(); });
    pastille.addEventListener('mousedown', function (ev) { ev.preventDefault(); });
    pastille.addEventListener('click', function () {
      var c = dernier;
      var n = natifs.indexOf(c);
      if (n >= 0) natifs.splice(n, 1);
      c.classList.remove('nova-champ-natif');
      c.setAttribute('inputmode', 'none');
      c.blur();
      c.focus();
      afficher(c);
    });
    document.body.appendChild(pastille);
    document.documentElement.classList.add('nova-clavier-permis');
    if (window.visualViewport) {
      var suivreClavier = function () {
        var vv = window.visualViewport;
        var bas = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
        document.documentElement.style.setProperty('--nova-vv-bas', bas + 'px');
      };
      window.visualViewport.addEventListener('resize', suivreClavier);
      window.visualViewport.addEventListener('scroll', suivreClavier);
    }
    // Toucher ailleurs (énoncé, figure…) range le clavier Nova et rend la page entière ; la pastille le rouvre.
    document.addEventListener('pointerdown', function (ev) {
      if (clavier.hidden || clavier.contains(ev.target) || pastille.contains(ev.target) || champs.indexOf(ev.target) >= 0) return;
      cacher();
      if (champs.indexOf(document.activeElement) >= 0) document.activeElement.blur();
    }, true);
    document.addEventListener('focusin', function (ev) {
      if (champs.indexOf(ev.target) >= 0) dernier = ev.target;
      if (champs.indexOf(ev.target) >= 0 && natifs.indexOf(ev.target) < 0) afficher(ev.target);
      else if (!clavier.contains(ev.target)) cacher();
    });
    document.addEventListener('focusout', function () {
      setTimeout(function () {
        var actif = document.activeElement;
        if (champs.indexOf(actif) < 0 || natifs.indexOf(actif) >= 0) cacher();
      }, 0);
    });
    if (champs.indexOf(document.activeElement) >= 0) afficher(document.activeElement);
  }

  /* Images cliquables des exercices (<input type="image">, réponses « coord », droites graduées…) : le
   * navigateur envoie la position du clic en pixels AFFICHÉS, que WIMS lit comme des pixels de l'image. Nova
   * réduit les champs à la largeur de la page (max-width: 100 %) : sur un écran étroit ou zoomé, le point partait
   * ailleurs (signalé par un collègue de l'utilisateur, 2026-10-07, H2/number/OEFevalwimsnbrel.fr ; pas avec Pion3,
   * qui laisse l'image déborder). La position est ramenée à l'image d'origine avant l'envoi. Clavier (Entrée) :
   * envoi ordinaire. Depuis le 2026-11-18 (utilisateur) : une image plus large que la page est réduite à sa largeur
   * (classe nova-image-reduite, recalculée à chaque changement de largeur) ; au doigt, ou si elle perd plus de 40 %,
   * un toucher ouvre une loupe en taille réelle (nova-loupe-image) et la réponse part par « Valider ce point ». Réglage « Réponse du thème standard » : image en taille réelle. */
  function imagesCliquables() {
    var images = Array.prototype.slice.call(document.querySelectorAll('.wimsbody input[type="image"]'));
    if (!images.length) return;
    var tailles = {};
    var textes = document.getElementById('nova-textes');
    var texte = function (cle, defaut) { return (textes && textes.getAttribute('data-' + cle)) || defaut; };
    var avecLoupe = !standard('reponse');
    var tactile = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    // Envoi de la position (pixels de l'image) : deux champs cachés <nom>.x / <nom>.y, comme le navigateur.
    function envoyer(i, x, y) {
      var t = tailles[i.src];
      x = Math.max(0, Math.min(t[0] - 1, Math.round(x)));
      y = Math.max(0, Math.min(t[1] - 1, Math.round(y)));
      var nom = i.name ? i.name + '.' : '';
      Array.prototype.forEach.call(i.form.querySelectorAll('input.nova-clic-image'), function (h) { h.remove(); });
      [['x', x], ['y', y]].forEach(function (v) {
        var h = document.createElement('input');
        h.type = 'hidden'; h.className = 'nova-clic-image'; h.name = nom + v[0]; h.value = v[1];
        i.form.appendChild(h);
      });
      if (typeof i.form.requestSubmit === 'function') i.form.requestSubmit(); else i.form.submit();
    }
    // Loupe (demande de l'utilisateur, 2026-11-18) : une image plus large que la page est réduite à sa largeur ;
    // un toucher ouvre la zone touchée en taille réelle, l'élève y touche le point exact puis « Valider ce point ».
    function ajuster(i) {
      var t = tailles[i.src];
      if (!t || !avecLoupe) return;
      var bloc = i.parentNode;
      while (bloc && bloc !== document.body && !bloc.clientWidth) bloc = bloc.parentNode;
      var place = bloc ? bloc.clientWidth : 0;
      var reduite = !!place && t[0] > place + 1;
      i.classList.toggle('nova-image-reduite', reduite);
      // Loupe au doigt, ou si l'image perd plus de 40 % ; à la souris, une légère réduction se clique directement.
      i.classList.toggle('nova-loupe-image', reduite && (tactile || place / t[0] < 0.6));
      var aide = i.nextElementSibling && i.nextElementSibling.classList.contains('nova-loupe-aide') ? i.nextElementSibling : null;
      if (i.classList.contains('nova-loupe-image') && !aide) {
        aide = document.createElement('p');
        aide.className = 'nova-loupe-aide';
        aide.textContent = texte('loupe-aide', 'Touch the picture near the point: it gets bigger so you can choose the exact point.');
        i.parentNode.insertBefore(aide, i.nextSibling);
      } else if (!i.classList.contains('nova-loupe-image') && aide) aide.remove();
    }
    function ouvrirLoupe(i, xImage, yImage) {
      var t = tailles[i.src];
      var fond = document.createElement('div');
      fond.className = 'nova-loupe';
      var p = document.createElement('div');
      p.className = 'nova-loupe-panneau';
      p.setAttribute('role', 'dialog');
      p.setAttribute('aria-modal', 'true');
      var titre = document.createElement('p');
      titre.className = 'nova-loupe-titre';
      titre.id = 'nova-loupe-titre';
      titre.textContent = texte('loupe-titre', 'Touch the exact point');
      p.setAttribute('aria-labelledby', titre.id);
      var zone = document.createElement('div');
      zone.className = 'nova-loupe-zone';
      var img = document.createElement('img');
      img.src = i.src; img.alt = i.alt || '';
      img.style.width = t[0] + 'px'; img.style.height = t[1] + 'px';
      zone.appendChild(img);
      var repere = document.createElement('span');
      repere.className = 'nova-loupe-repere';
      repere.hidden = true;
      zone.appendChild(repere);
      var jauge = document.createElement('div');
      jauge.className = 'nova-loupe-jauge';
      jauge.setAttribute('aria-hidden', 'true');
      var vue = document.createElement('span');
      jauge.appendChild(vue);
      var boutons = document.createElement('div');
      boutons.className = 'nova-loupe-boutons';
      var annuler = document.createElement('button');
      annuler.type = 'button'; annuler.className = 'nova-loupe-annuler';
      annuler.textContent = texte('loupe-annuler', 'Cancel');
      var valider = document.createElement('button');
      valider.type = 'button'; valider.className = 'nova-loupe-valider';
      valider.textContent = texte('loupe-valider', 'Submit this point');
      valider.disabled = true;
      boutons.appendChild(annuler); boutons.appendChild(valider);
      [titre, zone, jauge, boutons].forEach(function (e) { p.appendChild(e); });
      fond.appendChild(p);
      document.body.appendChild(fond);
      document.documentElement.classList.add('nova-loupe-ouverte');
      var choix = null;
      function majJauge() {
        vue.style.left = (zone.scrollLeft / t[0] * 100) + '%';
        vue.style.width = Math.min(100, zone.clientWidth / t[0] * 100) + '%';
      }
      // Panneau à la hauteur de l'image (la consigne au-dessus reste lisible), zone touchée au centre.
      var r = i.getBoundingClientRect();
      var haut = Math.max(8, Math.min(r.top - 8, window.innerHeight - p.offsetHeight - 8));
      p.style.marginTop = haut + 'px';
      zone.scrollLeft = xImage - zone.clientWidth / 2;
      zone.scrollTop = yImage - zone.clientHeight / 2;
      jauge.hidden = zone.scrollWidth <= zone.clientWidth + 1;
      majJauge();
      zone.addEventListener('scroll', majJauge, { passive: true });
      function fermer() {
        fond.remove();
        document.documentElement.classList.remove('nova-loupe-ouverte');
        document.removeEventListener('keydown', clavier, true);
        i.focus({ preventScroll: true });
      }
      function clavier(e) { if (e.key === 'Escape') { e.preventDefault(); fermer(); } }
      document.addEventListener('keydown', clavier, true);
      zone.addEventListener('click', function (e) {
        var ri = img.getBoundingClientRect();
        choix = [(e.clientX - ri.left) * t[0] / ri.width, (e.clientY - ri.top) * t[1] / ri.height];
        if (choix[0] < 0 || choix[1] < 0 || choix[0] > t[0] || choix[1] > t[1]) { choix = null; return; }
        repere.style.left = choix[0] + 'px'; repere.style.top = choix[1] + 'px';
        repere.hidden = false;
        valider.disabled = false;
      });
      fond.addEventListener('click', function (e) { if (e.target === fond) fermer(); });
      annuler.addEventListener('click', fermer);
      valider.addEventListener('click', function () {
        if (!choix) return;
        valider.disabled = true; annuler.disabled = true;
        envoyer(i, choix[0], choix[1]);
      });
      annuler.focus({ preventScroll: true });
    }
    images.forEach(function (i) {
      var im = new Image();
      im.onload = function () { tailles[i.src] = [im.naturalWidth, im.naturalHeight]; ajuster(i); };
      im.src = i.src;
    });
    if (avecLoupe && typeof ResizeObserver === 'function') {
      var ro = new ResizeObserver(function () { images.forEach(ajuster); });
      images.forEach(function (i) { ro.observe(i.parentNode); });
    }
    document.addEventListener('click', function (e) {
      var i = e.target;
      if (!i || i.tagName !== 'INPUT' || i.type !== 'image' || !i.form || !i.closest('.wimsbody') || e.detail === 0) return;
      var t = tailles[i.src];
      var r = i.getBoundingClientRect();
      var c = getComputedStyle(i);
      var gauche = r.left + parseFloat(c.borderLeftWidth) + parseFloat(c.paddingLeft);
      var haut = r.top + parseFloat(c.borderTopWidth) + parseFloat(c.paddingTop);
      var largeur = r.width - parseFloat(c.borderLeftWidth) - parseFloat(c.borderRightWidth) - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight);
      var hauteur = r.height - parseFloat(c.borderTopWidth) - parseFloat(c.borderBottomWidth) - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom);
      if (!t || !largeur || !hauteur) return;
      var x = (e.clientX - gauche) * t[0] / largeur, y = (e.clientY - haut) * t[1] / hauteur;
      if (i.classList.contains('nova-loupe-image')) { e.preventDefault(); ouvrirLoupe(i, x, y); return; }
      if (Math.abs(largeur - t[0]) < 0.5 && Math.abs(hauteur - t[1]) < 0.5 && Math.abs(gauche - r.left) < 0.5 && Math.abs(haut - r.top) < 0.5) return;   // taille réelle : rien à corriger
      e.preventDefault();
      envoyer(i, x, y);
    }, true);
  }

  /* Exercices à dominos (étiquettes faites d'un tableau, scripts/anstype/fill.after ; demandes de l'utilisateur,
   * 2026-10-08) :
   *  - une consigne au-dessus des dominos (insérée avant que Dynapi ne place ses calques sur les repères
   *    fillobj1…, après « load » : rien ne se décale) ;
   *  - une seule taille de texte pour tous les dominos, la plus grande sans débordement (mesurée une fois les
   *    formules affichées par MathJax) ;
   *  - la case où le domino tomberait, en surbrillance pendant le glissement (règle de WIMS, f_cright : coin du
   *    domino à moins des 2/3 de la case), ou la case sous le pointeur quand un domino est choisi d'un clic. */
  function dominos() {
    if (standard('dominos')) return;   // réglage « Dominos du thème standard »
    var repere = document.getElementById('fillobj1');
    var exercice = !!repere && Array.prototype.some.call(document.scripts, function (sc) { return /f_objs/.test(sc.textContent) && /wimsborder/.test(sc.textContent); });
    // Page de correction (demande de l'utilisateur, 2026-10-08) : dominos réaffichés par WIMS (.drag_label >
    // .drag_content > table, dans l'énoncé et l'analyse) et ceux de la solution de l'auteur (tableaux à une ligne de
    // deux cases, marqués ici nova-domino-solution) : même habillage, même taille commune.
    var correction = !exercice && !!document.querySelector('.drag_content > table.wimsborder');
    if (!exercice && !correction) return;
    if (correction) Array.prototype.forEach.call(document.querySelectorAll('.wimsbody table.wimsborder'), function (t) {
      var lignes = t.rows;
      if (t.closest('.drag_content') || t.querySelector('table') || lignes.length !== 1 || lignes[0].cells.length !== 2) return;
      t.classList.add('nova-domino-solution');
    });
    // Ligne de solution trop large (dominos à 205 px et « = 6 = ») : elle défile dans son cadre, la page ne s'élargit pas.
    if (correction) Array.prototype.forEach.call(document.querySelectorAll('.wimsbody table:has(table.nova-domino-solution)'), function (t) {
      if (t.querySelector('table:has(table.nova-domino-solution)') || t.parentElement.classList.contains('nova-defile-x')) return;
      var cadre = document.createElement('div');
      cadre.className = 'nova-defile-x';
      t.parentNode.insertBefore(cadre, t);
      cadre.appendChild(t);
    });
    // Placement des calques par Dynapi (fill.after) : les cases d'un même groupe sont rangées en grille à partir du
    // repère du groupe, f_cut cases par ligne, pas de 205 px (stretchH) en largeur et de 50 px (stretchV) en hauteur ;
    // les dominos, sur leur repère fillobj<n> (décalage left de -205 px). Nova les fait plus hauts (80 px, CSS) : le
    // pas vertical est agrandi d'autant, sinon des cases sur plusieurs lignes se chevaucheraient. Au téléphone
    // (demande de l'utilisateur, 2026-10-08), ils sont moins larges (175 px ; 150 px d'abord : texte trop petit) :
    // places réservées, largeur, décalages et nombre de cases par ligne (f_cut) réduits avant « load », quand Dynapi
    // place ses calques.
    if (exercice && window.DynLayer && DynLayer.prototype.setAnchor) {
      var telephone = !!(window.matchMedia && matchMedia('(max-width: 639.98px)').matches);
      var etroit = 175, haut = 80 + 8, origine = null, origineV = null;
      Array.prototype.forEach.call(document.querySelectorAll('a[id^="fill"] > img, div:has(> a[id^="fillobj"]) > img'), function (im) {
        var w = parseFloat(im.style.width);
        if (!(w > 1)) return;
        if (!origine) origine = w;
        if (telephone) im.style.width = Math.round(w * etroit / origine) + 'px';
      });
      if (!telephone) etroit = origine;
      if (telephone && origine && window.f_cut) {
        var place = (document.querySelector('.wims_question') || repere.parentNode).clientWidth || 0;
        var parLigne = Math.max(1, Math.floor(place / etroit));
        for (var ic = 0; ic < f_cut.length; ic++) if (f_cut[ic] > parLigne) f_cut[ic] = parLigne;
      }
      if (origine) {
        var ancrer = DynLayer.prototype.setAnchor;
        DynLayer.prototype.setAnchor = function (a) {
          if (a && a.stretchH === origine) {
            var b = {};
            for (var k in a) if (Object.prototype.hasOwnProperty.call(a, k)) b[k] = a[k];
            if (origineV === null && typeof a.stretchV === 'number') origineV = a.stretchV;
            b.stretchH = etroit;
            if (typeof b.left === 'number') b.left = Math.round(b.left * etroit / origine);
            if (typeof b.top === 'number' && origineV) b.top = Math.round(b.top * haut / origineV);
            a = b;
          }
          return ancrer.call(this, a);
        };
      }
    }
    // Page à dominos : marquée avant « load » (le CSS agrandit dominos, cases et places réservées avant que Dynapi ne
    // calcule ses positions).
    document.documentElement.classList.add('nova-dominos');
    var textes = document.getElementById('nova-textes');
    var consigne = textes && textes.getAttribute('data-texte-consigne-dominos');
    var bloc = repere && repere.parentElement;
    if (exercice && consigne && bloc && !document.querySelector('.nova-consigne-glisser')) {
      var pc = document.createElement('p');
      pc.className = 'nova-consigne-glisser';
      pc.textContent = consigne;
      bloc.parentNode.insertBefore(pc, bloc);
    }
    // Taille commune : essais à 20 px, puis la plus grande qui tient partout, sur la face la plus large ou la plus
    // haute (bornée à 26 px).
    var essais = 0;
    var taille = function () {
      var faces = Array.prototype.slice.call(document.querySelectorAll('.wims_grabbable .fill_content > table.wimsborder :is(th, td), .drag_content > table.wimsborder :is(th, td), table.nova-domino-solution :is(th, td)'));
      var pretes = faces.length && faces.every(function (c) { return !c.querySelector('math') || c.querySelector('mjx-container'); });
      if (!pretes) { if (++essais < 40) setTimeout(taille, 200); return; }
      // Même taille pour tous les dominos affichés ensemble (cette page) ; elle peut changer d'un exercice à l'autre
      // (précision de l'utilisateur, 2026-10-08). Par un zoom commun sur les formules, et non par la taille de police :
      // MathJax recalcule l'échelle de ses formules d'après la police qui les entoure et annulait le changement (vécu :
      // largeurs inchangées de 10 à 26 px). Mesure au naturel (zoom 1), puis le plus grand zoom qui tient partout.
      var mesure = function (c) {
        // Rendu visible de MathJax (le MathML gardé pour les lecteurs d'écran fausserait la mesure), sinon le texte.
        var mj = c.querySelectorAll('mjx-container');
        if (mj.length) {
          var g = Infinity, d = -Infinity, h = Infinity, bas = -Infinity;
          Array.prototype.forEach.call(mj, function (m) { var q = m.getBoundingClientRect(); g = Math.min(g, q.left); d = Math.max(d, q.right); h = Math.min(h, q.top); bas = Math.max(bas, q.bottom); });
          return { width: d - g, height: bas - h };
        }
        var r = document.createRange(); r.selectNodeContents(c); return r.getBoundingClientRect();
      };
      var contenus = faces.map(function (c) { return c.querySelector('.wims_mathml') || c; });
      contenus.forEach(function (e) { e.style.zoom = ''; });
      var z = Infinity;
      faces.forEach(function (c) {
        var b = mesure(c), cs = getComputedStyle(c);
        var largeur = c.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 4;   // 2 px d'air de plus de chaque côté
        var hauteur = c.closest('.wims_grabbable, .drag_label, .nova-domino-solution').clientHeight - 12;  // marges et air
        if (b.width > 0) z = Math.min(z, largeur / b.width);
        if (b.height > 0) z = Math.min(z, hauteur / b.height);
      });
      if (!isFinite(z)) return;
      z = Math.max(0.5, Math.min(3, Math.floor(z * 100) / 100));   // la hauteur du domino borne déjà la taille
      contenus.forEach(function (e) { e.style.zoom = String(z); });
      document.documentElement.setAttribute('data-nova-dominos-zoom', String(z));
    };
    // MathJax retouche encore ses formules plusieurs secondes après « load » (fontes, taille relative à la police) :
    // mesures répétées toutes les 500 ms pendant 8 s, puis à chaque fin de rendu MathJax (vécu : 20 px posés d'après
    // une mesure prise trop tôt, texte qui débordait). Mesure et taille finale dans la même tâche : rien ne clignote.
    var relancer = function () { essais = 0; taille(); };
    window.addEventListener('load', function () {
      var n = 0;
      var tic = setInterval(function () { relancer(); if (++n >= 16) clearInterval(tic); }, 500);
      if (window.MathJax && MathJax.startup && MathJax.startup.promise) MathJax.startup.promise.then(function () { setTimeout(relancer, 150); });
    });
    if (!exercice) return;
    // Téléphone en portrait, dominos ou cases sur plusieurs lignes : fenêtre flottante qui propose le mode paysage
    // (demande de l'utilisateur, 2026-10-08). Elle part en paysage ou quand on la ferme (pas de retour de la session).
    var portrait = window.matchMedia ? matchMedia('(orientation: portrait)') : null;
    var surUneLigne = function (sel) {
      var hauts = Array.prototype.map.call(document.querySelectorAll(sel), function (e) { return Math.round(e.getBoundingClientRect().top + window.scrollY); });
      return !hauts.length || Math.max.apply(null, hauts) - Math.min.apply(null, hauts) < 4;
    };
    var fenetre = null;
    var paysage = function () {
      var ferme = false;
      try { ferme = sessionStorage.getItem('nova-paysage-ferme') === '1'; } catch (e) { /* sans stockage */ }
      var montrer = !ferme && portrait && portrait.matches && document.querySelector('.wims_droppable') &&
        !(surUneLigne('.wims_droppable') && surUneLigne('.wims_grabbable'));
      if (!montrer) { if (fenetre) fenetre.hidden = true; return; }
      if (!fenetre) {
        fenetre = document.createElement('div');
        fenetre.className = 'nova-paysage';
        fenetre.setAttribute('role', 'status');
        fenetre.innerHTML = '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="2" width="10" height="16" rx="2"/><path d="M3 15a9 9 0 0 0 15 6"/><path d="M18 17v4h-4"/></svg><span></span><button type="button"></button>';
        fenetre.querySelector('span').textContent = (textes && textes.getAttribute('data-texte-paysage')) || 'Turn your phone sideways.';
        var bouton = fenetre.querySelector('button');
        bouton.textContent = '\u00d7';
        bouton.setAttribute('aria-label', (textes && textes.getAttribute('data-texte-fermer')) || 'Close');
        bouton.addEventListener('click', function () {
          fenetre.hidden = true;
          try { sessionStorage.setItem('nova-paysage-ferme', '1'); } catch (e) { /* cette page seulement */ }
        });
        document.body.appendChild(fenetre);
      }
      fenetre.hidden = false;
    };
    window.addEventListener('load', function () { setTimeout(paysage, 1200); });
    if (portrait && portrait.addEventListener) portrait.addEventListener('change', function () { setTimeout(paysage, 600); });
    caseVisee();
  }

  /* Tuiles à déplacer des autres exercices à cases (étiquettes qui ne sont pas des dominos : clickfill, dragfill ;
   * maquette C « poignée et creux », choisie par l'utilisateur le 2026-11-11, rattachée au réglage « dominos »).
   * html.nova-tuiles avant « load » (le CSS habille tuiles et cases, _css/composants-dominos.css) ; tuiles et cases
   * plus petites que 44 px agrandies (même taille pour toutes, fill_sx x fill_sy de fill.after) ; poignée et « Déposer
   * ici » seulement quand les tuiles sont vraiment larges (160 px et plus, demande de l'utilisateur) ; la tuile « ? »
   * qui vide une case (clickfill : une de plus que les étiquettes) marquée nova-tuile-vider. */
  function tuiles() {
    if (standard('dominos')) return;
    var script = Array.prototype.filter.call(document.scripts, function (sc) { return /f_objs/.test(sc.textContent); })[0];
    if (!script || /wimsborder/.test(script.textContent) || !document.getElementById('fillobj1')) return;
    // Exercice qui place lui-même les repères de Dynapi (un autre script cite fillobj : étiquettes déplacées dans le
    // texte, cases à sa taille ; module P7 « proportionnalité », signalé par l'utilisateur le 2026-11-18) : mise en page
    // de l'auteur, Nova ne change ni les tailles ni l'aspect des tuiles (agrandies, elles débordaient de la ligne).
    if (Array.prototype.some.call(document.scripts, function (sc) { return sc !== script && /fillobj/.test(sc.textContent); })) { caseVisee(); return; }
    // Taille des tuiles : celle de l'ancrage de la reserve (f_toright, fillobj). La premiere taille du script peut etre
    // celle de la figure (f_bigimage, cases posees sur une image : H1/geometry/oefevalwimssym, 300 x 300 lu au lieu de 24 ;
    // tuiles prises pour larges, poignee sur le symbole, signale par l'utilisateur le 2026-11-23).
    var m = script.textContent.match(/leftA:'fillobj'[^}]*?stretchH:(\d+),stretchV:(\d+)/) || script.textContent.match(/stretchH:(\d+),stretchV:(\d+)/);
    if (!m) return;
    var sx = +m[1], sy = +m[2], racine = document.documentElement;
    // Cases posees sur une figure (coordonnees de l'auteur) : seules les tuiles de la reserve sont agrandies ; cases et
    // tuiles posees gardent leur taille et leur place sur la figure.
    var figure = /f_bigimage/.test(script.textContent);
    racine.classList.add('nova-tuiles');
    if (figure) racine.classList.add('nova-tuiles-figure');
    if (sx >= 160) racine.classList.add('nova-tuiles-larges');
    // Avant « load » : petites tuiles agrandies à 44 px, et 8 px entre les cases d'un même groupe (Dynapi les colle :
    // pas de fill_sx, f_cut cases par ligne ; demande de l'utilisateur, 2026-11-11). Places réservées dans la page
    // (images transparentes dans fill<nom>, k cases de large et r de haut, et devant fillobj<n>, plus leurs cales de
    // 1 px de large), puis taille et décalages que Dynapi donne à ses calques.
    var nsx = Math.max(sx, 44), nsy = Math.max(sy, 44), ecart = 8;
    if (window.DynLayer && DynLayer.prototype.setAnchor) {
      Array.prototype.forEach.call(document.querySelectorAll('a[id^="fill"] > img, img:has(+ a[id^="fill"])'), function (im) {
        var w = parseFloat(im.style.width), h = parseFloat(im.style.height);
        var lien = /^fill/.test(im.parentElement.id || '') ? im.parentElement : im.nextElementSibling;
        var groupe = !!lien && !/^fillobj/.test(lien.id || '');
        if (figure && groupe) return;
        var k = Math.round(w / sx), r = Math.floor(h / sy);
        if (k >= 1 && Math.abs(w - k * sx) < 1) im.style.width = (k * nsx + (groupe ? (k - 1) * ecart : 0)) + 'px';
        if (r >= 1) im.style.height = (h + r * (nsy - sy) + (groupe ? (r - 1) * ecart : 0)) + 'px';
      });
      var ancrer = DynLayer.prototype.setAnchor;
      DynLayer.prototype.setAnchor = function (a) {
        // Une seule fois par ancrage : Dynapi repasse ici l'ancrage d'un calque créé avant d'être ajouté à la page
        // (addChild, event.js) ; sans la marque, cases décalées deux fois quand la taille ne change pas (vécu,
        // tuiles de 44 px et plus : tuiles posées à côté des cases, 2026-11-11).
        centrer();
        if (a && !a.novaAjuste && a.stretchH === sx && a.stretchV === sy && !(figure && !/^fillobj/.test(a.leftA || ''))) {
          var b = { novaAjuste: true }, groupe = !/^fillobj/.test(a.leftA || '');
          for (var k in a) if (Object.prototype.hasOwnProperty.call(a, k)) b[k] = a[k];
          b.stretchH = nsx; b.stretchV = nsy;
          if (typeof b.left === 'number') {
            var col = groupe ? Math.max(0, Math.floor(b.left / sx)) : 0;
            b.left = Math.round(b.left * nsx / sx) + col * (groupe ? ecart : 0);
          }
          if (typeof b.top === 'number') {
            var lig = groupe ? Math.max(0, Math.floor(b.top / sy)) : 0;
            b.top = Math.round(b.top * nsy / sy) + lig * (groupe ? ecart : 0);
          }
          a = b;
        }
        var r = ancrer.call(this, a);
        // Dynapi ecrit la taille d'un calque deja affiche sans unite (css.width = 24, dynlayer_base.js setSize), ce que le
        // navigateur ignore : une tuile de la reserve (44 px) posee sur la figure (24 px) garderait 44 px. Unite remise.
        if (figure && this.css && this.w != null && this.h != null) { this.css.width = this.w + 'px'; this.css.height = this.h + 'px'; }
        // Tuile posee sur la figure : sans bord ni ombre (CSS), le symbole retombe sur les traits de la figure.
        if (figure && this.elm && this.elm.classList && /wims_grabbable/.test(this.elm.className)) this.elm.classList.toggle('nova-tuile-sur-figure', !!a && !/^fillobj/.test(a.leftA || ''));
        return r;
      };
      if (nsx !== sx || nsy !== sy) racine.classList.add('nova-tuiles-agrandies');
      // Tableau de cases plus large que l'énoncé (addition posée de E4/number/oefoperation au téléphone ; signalé par
      // l'utilisateur, 2026-11-11) : centré sur l'écran par une marge négative, posée avant « load » (Dynapi place
      // alors les cases dessus). Les cases gardent leur taille ; .wimsbody ne défile pas (calques hors de lui).
      var tableaux = Array.prototype.map.call(document.querySelectorAll('td > a[id^="fill"]:not([id^="fillobj"])'), function (a) { return a.closest('table'); })
        .filter(function (t, i, l) { return t && l.indexOf(t) === i; });
      // Cellules sans marge intérieure dès maintenant ; centrage mesuré au premier ancrage de Dynapi (au « load », avant le
      // calcul des positions) : mesuré ici, le tableau gardait encore ses anciennes marges (vécu, 2026-11-11).
      tableaux.forEach(function (t) {
        if (t.getBoundingClientRect().width <= t.parentElement.getBoundingClientRect().width + 1) return;
        Array.prototype.forEach.call(t.rows, function (tr) { Array.prototype.forEach.call(tr.cells, function (c) { c.style.paddingLeft = c.style.paddingRight = '1px'; }); });
        t.classList.add('nova-tuiles-tableau');
      });
      var centre = false;
      var centrer = function () {
        if (centre) return;
        centre = true;
        Array.prototype.forEach.call(document.querySelectorAll('table.nova-tuiles-tableau'), function (t) {
          var parent = t.parentElement, rt = t.getBoundingClientRect(), rp = parent.getBoundingClientRect();
          if (rt.width <= rp.width + 1) return;
          var gauche = Math.max(4, (document.documentElement.clientWidth - rt.width) / 2);
          var cs = getComputedStyle(parent), bord = rp.left + parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth);
          t.style.marginLeft = Math.round(gauche - bord) + 'px';
          t.style.marginRight = '0';
          racine.classList.add('nova-tuiles-debord');
        });
      };
    }
    var textes = document.getElementById('nova-textes');
    var consigne = textes && textes.getAttribute('data-texte-consigne-tuiles');
    var bloc = document.getElementById('fillobj1').parentElement;
    if (consigne && bloc && !document.querySelector('.nova-consigne-glisser')) {
      var pc = document.createElement('p');
      pc.className = 'nova-consigne-glisser';
      pc.textContent = consigne;
      bloc.parentNode.insertBefore(pc, bloc);
    }
    // Calques créés par Dynapi au chargement : tuile « vider » et texte des grandes cases.
    var deposer = (textes && textes.getAttribute('data-texte-deposer')) || 'Drop here';
    var marquer = function () {
      var lb = window.f_lbis, ob = window.f_objs;
      if (lb && ob && lb.length === ob.length && lb[lb.length - 1]) {
        var v = document.getElementById(lb[lb.length - 1].id);
        if (v) v.classList.add('nova-tuile-vider');
      }
      if (sx >= 160) Array.prototype.forEach.call(document.querySelectorAll('.wims_droppable'), function (z) { z.setAttribute('data-nova-deposer', deposer); });
    };
    window.addEventListener('load', function () { setTimeout(marquer, 0); setTimeout(marquer, 600); });
    caseVisee();
  }

  /* Correction des exercices à tuiles (demande de l'utilisateur, 2026-11-11) : quand WIMS ne marque pas les tuiles
   * réaffichées dans l'énoncé (div.inline.colorr_none, verdict seulement dans les conditions de l'auteur, ex.
   * E5/number/oefdecimal jeudesfamilles : « 8 x 100 = 800 : OUI »), chaque tuile prend le verdict de la ligne de
   * l'analyse qui commence par son texte : verte (bien placée) ou rouge (mal placée), pastille comme les choix.
   * Une tuile sans ligne, ou avec des lignes qui se contredisent, reste neutre. Réglage « dominos ». */
  function tuilesCorrigees() {
    if (standard('dominos') || document.documentElement.classList.contains('nova-dominos')) return;
    var tuiles = document.querySelectorAll('.oefstatement .drag_label');
    if (!tuiles.length) return;
    var texte = function (e) { return (e.textContent || '').replace(/\s+/g, ' ').trim(); };
    var lignes = [];
    Array.prototype.forEach.call(document.querySelectorAll('table.answeranalysis tr'), function (tr) {
      var c = tr.querySelector('td.bold'), v = tr.querySelector('.oef_condgood, .oef_condbad');
      if (c && v) lignes.push({ t: texte(c) + ' ', ok: v.classList.contains('oef_condgood') });
    });
    if (!lignes.length) return;
    Array.prototype.forEach.call(tuiles, function (d) {
      if (d.closest('.oef_indgood, .oef_indbad, .oef_indpartial') || d.classList.contains('nova-tuile-juste') || d.classList.contains('nova-tuile-fausse')) return;
      var t = texte(d.querySelector('.drag_content') || d);
      if (!t) return;
      var vus = lignes.filter(function (l) { return l.t.indexOf(t + ' ') === 0; });
      if (!vus.length || vus.some(function (l) { return l.ok !== vus[0].ok; })) return;
      d.classList.add(vus[0].ok ? 'nova-tuile-juste' : 'nova-tuile-fausse');
      var p = document.createElement('span');
      p.className = 'nova-choix-pastille';
      p.setAttribute('aria-hidden', 'true');
      d.appendChild(p);
    });
  }


  /* Éléments à associer (OEF correspond, scripts/anstype/correspond.input et correspond ; variante A « Trait » choisie par
   * l'utilisateur sur maquette, 2026-11-11 ; réglage « dominos »). Saisie : calques Dynapi globaux c<i>_lleft, _lright
   * (rangé par c<i>_ys), _lmid, état c<i>_det (paire faite par ligne), c<i>_clx (1 gauche, 2 droite) et c<i>_cly (ligne
   * choisie) ; c<i>_update, appelée à chaque changement, est enveloppée pour poser les classes d'ÉTAT : choisie, cibles
   * de l'autre colonne, liée, et sur le milieu trait plein ou pointillés vers un rond « ? » (flèches de WIMS alors
   * masquées). L'aspect de repos (tuiles, cadre, correction) est dans le CSS, d'après la structure de WIMS, sans
   * attendre nova.js (2026-11-11). Correction : seule la pastille ✓ / ✕ de l'énoncé est ajoutée ici. */
  function associations() {
    if (standard('dominos')) return;
    // Correction : l'aspect est tout entier dans le CSS (structure de WIMS) ; ici, seulement la pastille de l'énoncé, que
    // le CSS colore et remplit (✓ / ✕ selon le fond de la cellule).
    Array.prototype.forEach.call(document.querySelectorAll('.oefstatement table > tbody > tr > td:nth-child(2) > img[src*="arrows/corrlr"]'), function (im) {
      var td = im.parentElement.nextElementSibling;
      if (!td || td.nextElementSibling || td.querySelector('.nova-choix-pastille')) return;
      var p = document.createElement('span');
      p.className = 'nova-choix-pastille';
      p.setAttribute('aria-hidden', 'true');
      td.appendChild(p);
    });

    var noms = [];
    Array.prototype.forEach.call(document.scripts, function (sc) {
      var re = /var (c\d+)_lefts=new Array/g, m;
      while ((m = re.exec(sc.textContent))) if (noms.indexOf(m[1]) < 0) noms.push(m[1]);
    });
    if (!noms.length) return;
    var textes = document.getElementById('nova-textes');
    var consigne = textes && textes.getAttribute('data-texte-consigne-associer');
    var marquer = function (z) {
      var L = window[z + '_lleft'], R = window[z + '_lright'], M = window[z + '_lmid'], det = window[z + '_det'], ys = window[z + '_ys'];
      if (!L || !R || !M || !det || !ys || !L[0] || !L[0].elm) return;
      var clx = window[z + '_clx'], cly = window[z + '_cly'];
      for (var k = 0; k < L.length; k++) {
        var g = L[k] && L[k].elm, d = R[ys[k]] && R[ys[k]].elm, m = M[k] && M[k].elm;
        if (!g || !d || !m) continue;
        var lie = det[k] > 0, prisG = cly === k && clx === 1, prisD = cly === k && clx === 2;
        m.classList.add('nova-assoc-lien');
        g.classList.toggle('nova-assoc-liee', lie); d.classList.toggle('nova-assoc-liee', lie);
        g.classList.toggle('nova-assoc-prise', prisG); d.classList.toggle('nova-assoc-prise', prisD);
        g.classList.toggle('nova-assoc-cible', clx === 2); d.classList.toggle('nova-assoc-cible', clx === 1);
        m.classList.toggle('nova-assoc-lie', lie && !prisG && !prisD);
        m.classList.toggle('nova-assoc-attend-d', prisG);
        m.classList.toggle('nova-assoc-attend-g', prisD);
      }
    };
    noms.forEach(function (z) {
      var ancre = document.getElementById('tarea' + z.slice(1));
      // Avant « load » : Dynapi place ses calques sur l'ancre ensuite, rien ne se décale.
      if (consigne && ancre && !document.querySelector('.nova-consigne-associer')) {
        var pc = document.createElement('p');
        pc.className = 'nova-consigne-glisser nova-consigne-associer';
        pc.textContent = consigne;
        ancre.parentNode.insertBefore(pc, ancre);
      }
      var maj = window[z + '_update'];
      if (typeof maj === 'function') window[z + '_update'] = function () { var r = maj.apply(this, arguments); marquer(z); return r; };
    });
    var tout = function () { noms.forEach(marquer); };
    if (document.readyState === 'complete') setTimeout(tout, 0);
    window.addEventListener('load', function () { setTimeout(tout, 0); setTimeout(tout, 600); });
  }
  // Case visée pendant le glissement ou quand une étiquette est choisie (dominos et tuiles).
  /* Exercices à cases (Dynapi) : cases et réserve sont placées au chargement d'après les repères a#fill<nom> et
   * a#fillobj<n> de la page, mais une tuile déposée l'est d'après la position ACTUELLE du repère. Si la page bouge
   * ensuite (police chargée tard, bandeau, image...), la réserve recouvre la consigne et les tuiles déposées tombent à
   * côté des cases ; seul un redimensionnement (zoom) faisait recalculer Dynapi (dyndocument.js _handleResize). Signalé
   * par un collègue de l'utilisateur, 2026-12-02 (décalage de 16 px, réaligné par Ctrl+molette). Nova relève la place
   * des repères et, quand elle change, relance le recalage de Dynapi (_updateAnchors), jamais pendant qu'une tuile est
   * tenue. Correction, sans réglage (l'aspect ne change pas). */
  function recalerDynapi() {
    if (!document.querySelector('a[id^="fill"]') || !window.ResizeObserver) return;
    var base = null, tenu = false, attente = false, rafId = 0;
    var places = function () {
      return Array.prototype.map.call(document.querySelectorAll('a[id^="fill"]'), function (a) {
        var r = a.getBoundingClientRect();
        return Math.round(r.left + window.scrollX) + ',' + Math.round(r.top + window.scrollY);
      }).join(' ');
    };
    var verifier = function () {
      var d = window.dynapi && window.dynapi.document;
      if (!d || typeof d._updateAnchors !== 'function') return;
      if (tenu) { attente = true; return; }
      attente = false;
      var p = places();
      // Première fois (300 ms après « load ») : recalage d'office, la page a pu bouger depuis le placement de Dynapi.
      if (p === base) return;
      base = p;
      try { d._updateAnchors(); } catch (e) { /* Dynapi garde ses places */ }
    };
    var plus = function () { if (!rafId) rafId = requestAnimationFrame(function () { rafId = 0; verifier(); }); };
    document.addEventListener('pointerdown', function (e) { if (e.target.closest && e.target.closest('.wims_grabbable')) { verifier(); tenu = true; } }, true);
    var lacher = function () { if (!tenu) return; tenu = false; setTimeout(function () { if (attente) verifier(); else base = places(); }, 50); };
    document.addEventListener('pointerup', lacher, true);
    document.addEventListener('pointercancel', lacher, true);
    window.addEventListener('load', function () {
      // Après le premier placement de Dynapi (au « load ») : place de référence, puis surveillance.
      setTimeout(function () {
        verifier();
        new ResizeObserver(plus).observe(document.body);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(plus);
      }, 300);
    });
  }

  function caseVisee() {
    var glisse = null, rafId = 0, derniere = null, remplacee = null;
    // Tuile déjà posée sur la case visée (glisser-déposer : elle la recouvre) : allumée aussi, WIMS la renverra dans la
    // réserve (demande de l'utilisateur, 2026-11-12). Reconnue par sa position : coin à 2 px de celui de la case.
    var posee = function (z) {
      if (!z) return null;
      var r = z.getBoundingClientRect(), tenue = glisse || choisi();
      return Array.prototype.filter.call(document.querySelectorAll('.wims_grabbable'), function (g) {
        if (g === tenue) return false;
        var q = g.getBoundingClientRect();
        return Math.abs(q.left - r.left) < 2 && Math.abs(q.top - r.top) < 2;
      })[0] || null;
    };
    var marquer = function (z) {
      var t = posee(z);
      if (t !== remplacee) {
        if (remplacee) remplacee.classList.remove('nova-remplacee');
        if (t) t.classList.add('nova-remplacee');
        remplacee = t;
      }
      if (z === derniere) return;
      if (derniere) derniere.classList.remove('nova-survolee');
      if (z) z.classList.add('nova-survolee');
      derniere = z;
    };
    var choisi = function () { return document.querySelector('.wims_grabbable[style*="rgb(96, 96, 255)"]'); };
    document.addEventListener('mousedown', function (e) { var g = e.target.closest && e.target.closest('.wims_grabbable'); glisse = g || null; }, true);
    document.addEventListener('mouseup', function () { glisse = null; setTimeout(function () { marquer(null); }, 0); }, true);
    document.addEventListener('mousemove', function (e) {
      if (rafId) return;
      rafId = requestAnimationFrame(function () {
        rafId = 0;
        var zones = document.querySelectorAll('.wims_droppable');
        var vise = null;
        if (glisse) {
          var g = glisse.getBoundingClientRect();
          Array.prototype.some.call(zones, function (z) {
            var r = z.getBoundingClientRect();
            if (Math.abs(g.left - r.left) <= r.width * 2 / 3 && Math.abs(g.top - r.top) <= r.height * 2 / 3) { vise = z; return true; }
            return false;
          });
        } else if (choisi()) {
          Array.prototype.some.call(zones, function (z) {
            var r = z.getBoundingClientRect();
            if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) { vise = z; return true; }
            return false;
          });
        }
        marquer(vise);
      });
    }, true);
  }

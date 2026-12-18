
  /* ===== js/src/40-feuilles-notes.js : cartes de feuille, scores, notes ===== */
  function feuilleExercices() {
    if (standard('listes')) return;   // réglage « Feuilles et examens en liste »
    if (feuilleProgression()) return;
    Array.prototype.forEach.call(document.querySelectorAll('ol.wims_sheet_list .wims_sheet_score'), function (bloc) {
      if (bloc.querySelector('.nova-scores')) return;
      var texte = bloc.textContent.replace(/\s+/g, ' ').trim(), re = /([^:\d][^:]*?)\s*:\s*([\d.,]+(?:\s*\/\s*[\d.,]+)?\s*%?)/g, m, puces = [], pourcent = null;
      while ((m = re.exec(texte))) {
        puces.push([m[1].trim(), m[2].replace(/\s+/g, '')]);
        if (/%$/.test(m[2].trim()) && pourcent === null) pourcent = parseFloat(m[2].replace(',', '.'));
      }
      if (!puces.length) return;
      var liste = document.createElement('span');
      liste.className = 'nova-scores';
      puces.forEach(function (p) {
        var e = document.createElement('span'), v = document.createElement('strong');
        e.className = 'nova-score';
        e.appendChild(document.createTextNode(p[0]));
        v.textContent = p[1];
        e.appendChild(v);
        liste.appendChild(e);
      });
      bloc.textContent = '';
      bloc.appendChild(liste);
      if (pourcent !== null && !isNaN(pourcent)) {
        var barre = document.createElement('div'), plein = document.createElement('span');
        barre.className = 'nova-barre-reussite';
        barre.setAttribute('aria-hidden', 'true');
        plein.style.width = Math.max(0, Math.min(100, pourcent)) + '%';
        barre.setAttribute('data-etat', pourcent > seuilReussi() ? 'reussi' : 'cours');
        barre.appendChild(plein);
        bloc.appendChild(barre);
      }
    });
  }

  /* Etat d'un exercice de feuille, le meme partout (2026-11-23, utilisateur) : accueil, sequences, page de la feuille.
   * Reussi = indicateur du bareme AU-DELA de --nova-seuil-reussi % des points demandes (90 par defaut = regle de WIMS,
   * themes/_widgets/userbar.phtml) ; brillamment reussi = reussi et qualite > 9 (WIMS) ; en cours = au moins un essai. */
  function seuilReussi() {
    var v = parseFloat(String(racineStyle().getPropertyValue('--nova-seuil-reussi')).replace(/["']/g, '').replace(',', '.'));
    return isNaN(v) ? 90 : Math.max(0, Math.min(99, v));
  }
  function etatExercice(pourcent, qualite, essai) {
    if (pourcent > seuilReussi()) return qualite > 9 ? 'brillant' : 'reussi';
    return essai ? 'cours' : 'faire';
  }

  /* Barre d'une feuille de l'accueil (ecrite par WIMS avec son seuil fixe) reclassee d'apres les valeurs de
   * _widgets/feuilles-valeurs.phtml (#nova-feuilles-valeurs, data-f<feuille> = « indicateurs;qualites;points demandes;
   * essais;rangs montres » ). Sans valeurs (autre page, feuille absente) : classes de WIMS gardees. */
  function reclasserBarre(barre, cases) {
    var source = document.getElementById('nova-feuilles-valeurs');
    if (!source) return;
    var a = barre.querySelector('a[href*="worksheet="]');
    var m = a && /[?&+]worksheet=(\d+)/.exec(a.getAttribute('href'));
    if (!m) {
      var carte = barre.closest('li.wims_sheet_item'), l = carte && carte.querySelector('a[href*="sh="]');
      m = l && /[?&+]sh=(\d+)/.exec(l.getAttribute('href'));
    }
    var brut = m && source.getAttribute('data-f' + m[1]);
    if (!brut) return;
    var champs = brut.split(';'), mots = function (i) { return (champs[i] || '').trim().split(/\s+/).filter(Boolean); };
    var d = mots(0), q = mots(1), r = mots(2), t = mots(3), rangs = (champs[4] || '').trim() ? mots(4).filter(function (x) { return x !== '-'; }) : null;
    // Info-bulle : « Exercice n : <etat de Nova> » (#nova-etats-textes ; sans textes, celle de WIMS reste).
    var tx = document.getElementById('nova-etats-textes');
    var classes = { faire: 'wims_exo_untry', cours: 'wims_exo_undone', reussi: 'wims_exo_done', brillant: 'wims_exo_done wims_congratulation' };
    Array.prototype.forEach.call(cases, function (li, k) {
      var i = rangs ? parseInt(rangs[k], 10) - 1 : k;
      var di = parseFloat(d[i]), ri = parseFloat(r[i]);
      if (isNaN(di) || !(ri > 0)) return;
      var e = etatExercice(100 * di / ri, parseFloat(q[i]) || 0, parseFloat(t[i]) >= 1);
      li.classList.remove('wims_exo_untry', 'wims_exo_undone', 'wims_exo_done', 'wims_congratulation', 'wims_exo_unwork');
      classes[e].split(' ').forEach(function (x) { li.classList.add(x); });
      if (!tx || !tx.getAttribute('data-' + e)) return;
      var titre = (tx.getAttribute('data-exercice') || '%1: %2').replace('%1', i + 1).replace('%2', tx.getAttribute('data-' + e));
      var lien = li.querySelector('a');
      if (lien) { lien.setAttribute('title', titre); lien.textContent = titre; }
      else li.setAttribute('title', titre);
    });
  }

  /* Barres de score (themes/_widgets/userbar.phtml) : charte Nova (cadre.css / contenu.css).
   *  - feuille : segments par exercice, état lu dans la classe WIMS (untry, undone, done,
   *    congratulation, unwork), reclassé d'après le seuil de Nova (reclasserBarre) + compteur « réussis/total » ;
   *  - examen : une case colorée en ligne par WIMS, note dans le titre (« Note:4/20 ») → pastille
   *    « 4/20 », niveau faible / moyen / bon.
   * Et, dans une carte d'activité, les blocs que WIMS laisse vides (espaces seuls) sont masqués. */
  /* Examen : la barre est l'HISTORIQUE des sessions passées (themes/_widgets/userexambar.phtml,
   * de la plus ancienne à la plus récente, nombre illimité — jusqu'à 99 pour certains DM). On en
   * montre autant que la largeur de la carte le permet : la plus récente en grand, avec sa note ;
   * les plus anciennes qui ne tiennent pas se résument en « +k » (notes en infobulle). Recalculé
   * quand la carte change de largeur (rotation, fenêtre). */
  /* Mesure groupée (audit B2, 2026-11-13) : l'ancienne boucle masquait une case puis relisait scrollWidth, une mise en
   * page complète par case et par barre (226 ms sur l'accueil de l'élève, processeur ralenti six fois). Ici, pour
   * toutes les barres à la fois : tout remettre, lire les largeurs (1 mise en page), poser les « +k » d'essai, les lire
   * (1 mise en page), écrire, puis vérifier si une case de moins tient (1 mise en page). Même résultat que la boucle : le moins de cases masquées pour que la ligne tienne. */
  function ajusterHistoriques(liste) {
    var largeur = function (e) { var r = e.getBoundingClientRect(); return r.width; };
    liste.forEach(function (h) {
      Array.prototype.forEach.call(h.cases, function (li) { li.classList.remove('nova-ancienne'); });
      if (h.plus.parentNode) h.plus.remove();
      if (h.plus2 && h.plus2.parentNode) h.plus2.remove();
    });
    var aReduire = liste.filter(function (h) {
      h.dispo = h.barre.clientWidth;
      h.trop = h.ol.scrollWidth - h.dispo;
      if (!h.dispo || h.trop <= 0) return false;
      var cs = getComputedStyle(h.ol);
      h.gap = parseFloat(cs.columnGap) || 0;
      h.w = Array.prototype.map.call(h.cases, function (li) {
        var c = getComputedStyle(li);
        return largeur(li) + (parseFloat(c.marginLeft) || 0) + (parseFloat(c.marginRight) || 0);
      });
      return true;
    });
    if (!aReduire.length) return;
    // « +k » d'essai : un chiffre, et deux si plus de dix cases peuvent être masquées.
    aReduire.forEach(function (h) {
      h.plus.textContent = '+8';
      h.ol.insertBefore(h.plus, h.cases[0]);
      if (h.n > 10) {
        h.plus2 = h.plus2 || h.plus.cloneNode(false);
        h.plus2.textContent = '+88';
        h.ol.insertBefore(h.plus2, h.cases[0]);
      }
    });
    aReduire.forEach(function (h) {
      h.wPlus1 = largeur(h.plus) + h.gap;
      h.wPlus2 = h.plus2 && h.plus2.parentNode ? largeur(h.plus2) + h.gap : h.wPlus1;
    });
    aReduire.forEach(function (h) {
      if (h.plus2 && h.plus2.parentNode) h.plus2.remove();
      var reste = h.trop, k;
      for (k = 1; k < h.n; k++) {
        reste -= h.w[k - 1] + h.gap;
        if (reste + (k < 10 ? h.wPlus1 : h.wPlus2) <= 0) break;
      }
      if (k >= h.n) k = h.n - 1;
      for (var i = 0; i < k; i++) h.cases[i].classList.add('nova-ancienne');
      h.k = k;
      // Les chiffres d'essai (« +8 », « +88 ») peuvent être plus larges que le vrai « +k » : essayer une case de moins.
      if (k > 1) { h.cases[k - 1].classList.remove('nova-ancienne'); h.plus.textContent = '+' + (k - 1); }
    });
    aReduire.forEach(function (h) {
      if (h.k > 1 && h.ol.scrollWidth <= h.dispo) h.k--;
    });
    aReduire.forEach(function (h) {
      var k = h.k;
      if (k > 1) h.cases[k - 1].classList.add('nova-ancienne');
      h.plus.textContent = '+' + k;
      h.plus.title = Array.prototype.slice.call(h.cases, 0, k).map(function (li) {
        var a = li.querySelector('a'); return a ? a.textContent.trim() : '';
      }).join(' \u00B7 ');
    });
  }

  function historique(barre, cases) {
    barre.classList.add('nova-score-examen');
    var n = cases.length;
    cases[n - 1].classList.add('nova-derniere');
    var plus = document.createElement('li');
    plus.className = 'nova-plus-anciennes';
    var h = { barre: barre, cases: cases, n: n, ol: cases[0].parentNode, plus: plus };
    var ajuster = function () { ajusterHistoriques([h]); };
    if (window.ResizeObserver) {
      var largeur = -1, attente = 0;
      new ResizeObserver(function () {
        if (largeur < 0) { largeur = barre.clientWidth; return; }   // premier appel : déjà ajusté par scores()
        if (barre.clientWidth === largeur) return;
        largeur = barre.clientWidth;
        cancelAnimationFrame(attente);
        attente = requestAnimationFrame(ajuster);
      }).observe(barre);
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajuster);
    return h;
  }

  function scores() {
    if (standard('listes')) return;   // réglage « Feuilles et examens en liste »
    var historiques = [];
    Array.prototype.forEach.call(document.querySelectorAll('.wims_score_bar'), function (barre) {
      if (barre.classList.contains('nova-score')) return;
      var cases = barre.querySelectorAll('ol > li');
      if (!cases.length) return;
      barre.classList.add('nova-score');
      var notes = 0;
      Array.prototype.forEach.call(cases, function (li) {
        var a = li.querySelector('a');
        var titre = (a && a.getAttribute('title')) || li.getAttribute('title') || '';
        // Une session d'examen sans note donne « NaN/20 » (userexambar.phtml) ; WIMS y affiche 0.
        var m = /(\d+(?:[.,]\d+)?|NaN)\s*\/\s*(\d+(?:[.,]\d+)?)/.exec(titre);
        if (m && m[1] === 'NaN') m[1] = '0';
        if (li.style.backgroundColor && m) {
          var r = parseFloat(m[1].replace(',', '.')) / parseFloat(m[2].replace(',', '.'));
          var n = Math.round(10 * r);   // note /10 arrondie, comme les couleurs de WIMS (scripts/adm/class/colors)
          li.setAttribute('data-niveau', n <= 0 ? 'zero' : n <= 3 ? 'rouge' : n <= 6 ? 'orange' : n <= 8 ? 'jaune' : 'vert');
          li.classList.add('nova-note');
          noteMarquee(li, n);
          if (a) a.textContent = m[1] + '/' + m[2];
          notes++;
        }
      });
      if (notes) { historiques.push(historique(barre, cases)); return; }
      if (barre.closest('li.wims_exam_item')) return;   // examen : pas de compteur de feuille
      reclasserBarre(barre, cases);
      var reussis = barre.querySelectorAll('ol > li.wims_exo_done').length;
      var compte = document.createElement('span');
      compte.className = 'nova-score-compte';
      compte.textContent = reussis + '/' + cases.length;
      barre.appendChild(compte);
    });
    ajusterHistoriques(historiques);
    Array.prototype.forEach.call(document.querySelectorAll('.wimsbody li[class$="_item"] > :is(ul, div, span):not(.wims_score_bar, .wims_seq_item_n)'), function (bloc) {
      if (!bloc.textContent.trim() && !bloc.querySelector('img, svg, input, a, canvas')) bloc.classList.add('nova-vide');
    });
  }

  /* Note retenue d'un examen sur sa carte (accueil de la classe), comme la note d'une feuille : WIMS
   * ne l'y met pas. Valeurs calculées par user.phtml (!examscore) dans #nova-notes-examens ; seulement
   * pour un examen déjà commencé (relevé score/<élève>.exam, pas l'historique : WIMS en efface les vieilles
   * sessions, la pastille disparaissait ; 2026-11-04). */
  function notesExamens() {
    if (standard('listes')) return;   // réglage « Feuilles et examens en liste »
    var source = document.getElementById('nova-notes-examens');
    if (!source) return;
    var notes = {}, max = source.getAttribute('data-max') || '10', libelle = source.getAttribute('data-libelle') || 'Score';
    (source.getAttribute('data-notes') || '').trim().split(/\s+/).forEach(function (paire) {
      var m = /^(\d+):(.+)$/.exec(paire);
      if (m) notes[m[1]] = m[2];
    });
    Array.prototype.forEach.call(document.querySelectorAll('li.wims_exam_item'), function (li) {
      if (li.querySelector('.nova-note-examen')) return;
      var lien = li.querySelector('a[href*="exam="]');
      var m = lien && /[?&+]exam=(\d+)/.exec(lien.getAttribute('href'));
      if (!m || notes[m[1]] === undefined) return;
      var bloc = document.createElement('div'), note = document.createElement('span');
      bloc.className = 'wims_user_info nova-note-examen';
      note.className = 'wims_sheet_score';
      note.textContent = libelle + ': ' + notes[m[1]] + '/' + max;
      bloc.appendChild(note);
      li.appendChild(bloc);
    });
  }

  /* Pastille de note d'une carte (« Note: 6.5/10 ») : le libellé isolé dans un span, que le CSS cache
   * au téléphone (seule la valeur reste visible ; le libellé reste lu par les lecteurs d'écran). */
  function libellesNotes() {
    if (standard('listes')) return;   // réglage « Feuilles et examens en liste »
    Array.prototype.forEach.call(document.querySelectorAll('li.wims_sheet_item > div.wims_user_info .wims_sheet_score, li.wims_exam_item > div.nova-note-examen .wims_sheet_score'), function (note) {
      if (note.querySelector('.nova-note-libelle')) return;
      var m = /^([^:]+:)\s*(\S.*)$/.exec(note.textContent.replace(/\s+/g, ' ').trim());
      if (!m) return;
      var libelle = document.createElement('span'), valeur = document.createElement('span');
      libelle.className = 'nova-note-libelle';
      libelle.textContent = m[1];
      valeur.textContent = m[2];
      note.textContent = '';
      note.appendChild(libelle);
      note.appendChild(valeur);
    });
  }

  /* « NaN » que WIMS écrit dans une case de note qu'il ne peut pas calculer (session d'examen sans réponse :
   * adm/class/userscore, examcheck.phtml, « Détail des examens ») : un « - » sobre (choix de l'utilisateur,
   * 2026-10-03). Seul le texte « NaN » change ; ce qui suit (astérisque et info-bulle de WIMS) reste. */
  function notesNaN() {
    Array.prototype.forEach.call(document.querySelectorAll('.wimsbody td'), function (td) {
      var n = td.firstChild;
      while (n && n.nodeType === 3 && !n.textContent.trim()) n = n.nextSibling;
      if (n && n.nodeType === 3 && n.textContent.trim() === 'NaN') n.textContent = n.textContent.replace('NaN', '-');
    });
  }

  /* Page Notes, liste des feuilles (2026-12-01, utilisateur) : WIMS (adm/class/userscore, var.proc) ajoute une feuille
   * une fois par séquence qui la contient (« 4/18: Titre », « 8/18: Titre », même valeur 18). Correction de WIMS, sans
   * réglage : une seule entrée, « 4, 8/18: Titre », cochée si l'une l'était. Avant choixMultiples et notesPanneau. */
  function notesDoublons() {
    var mm = document.querySelector('meta[name="nova-module"]');
    var sel = document.querySelector('select[name="showsheet"]');
    if (!mm || mm.content !== 'adm/class/userscore' || !sel) return;
    var vus = {};
    Array.prototype.slice.call(sel.options).forEach(function (o) {
      var p = vus[o.value];
      if (!p) { vus[o.value] = o; return; }
      var a = /^\s*([\d, ]+)\/(\d+):/.exec(p.textContent), b = /^\s*(\d+)\/\d+:/.exec(o.textContent);
      if (a && b && a[1].split(/\s*,\s*/).indexOf(b[1]) < 0) {
        p.textContent = p.textContent.replace(/^\s*[\d, ]+\//, a[1].trim() + ', ' + b[1] + '/');
      }
      if (o.selected) p.selected = true;
      o.remove();
    });
  }

  /* Mes notes / détail d'un élève (getuser.phtml), même cause (2026-12-01, utilisateur : « le problème persiste côté
   * élève ») : un tableau par séquence qui contient la feuille, tous avec thead#sheetN. On garde le premier, dont le titre
   * de WIMS « Chapitre 4 : Titre » devient « Chapitre 4, 8 : Titre » ; les suivants sont retirés. Correction, sans
   * réglage ; avant notesDetail. */
  function notesDetailDoublons() {
    var mm = document.querySelector('meta[name="nova-module"]');
    if (!mm || mm.content !== 'adm/class/userscore') return;
    var vus = {};
    Array.prototype.forEach.call(document.querySelectorAll('.wimsbody table[id^="TABLE_sheet"]:not([data-nova-detail])'), function (t) {
      var th = t.querySelector('thead[id^="sheet"]');
      if (!th) return;
      var p = vus[th.id];
      if (!p) { vus[th.id] = t; return; }
      var numero = function (tb) {
        var g = tb.querySelector('thead th .float_left') || tb.querySelector('thead th');
        var w = g && document.createTreeWalker(g, NodeFilter.SHOW_TEXT);
        for (var n = w && w.nextNode(); n; n = w.nextNode()) {
          if (n.parentNode.closest('ul')) continue;
          var m = /^(\s*\S[^:]*?\s)([\d, ]*\d)(\s*:)/.exec(n.textContent);
          if (m) return { n: n, m: m };
          if (n.textContent.trim()) return null;
        }
        return null;
      };
      var a = numero(p), b = numero(t);
      if (a && b && a.m[2].split(/\s*,\s*/).indexOf(b.m[2]) < 0) {
        a.n.textContent = a.m[1] + a.m[2] + ', ' + b.m[2] + a.n.textContent.slice(a.m[1].length + a.m[2].length);
      }
      // Tableau dans div.table-scroll (tabletheme de WIMS), précédé de br.spacer.
      var bloc = t.parentElement && t.parentElement.matches('.table-scroll') && t.parentElement.children.length === 1 ? t.parentElement : t;
      var avant = bloc.previousElementSibling;
      if (avant && avant.matches('br.spacer')) avant.remove();
      bloc.remove();
    });
  }

  /* Page « Notes » de l'enseignant (adm/class/userscore, main.phtml, tableau #TABLE_userlist ; demande de
   * l'utilisateur, 2026-11-08).
   * (a) Case « Masquer la moyenne », décochée par défaut, dans le cadre du choix des colonnes ; choix gardé par le
   *     navigateur (localStorage nova-notes-sans-moyenne). Colonne repérée par th.average (affichage « notes », sans
   *     notes manuelles) : la cellule de même rang de chaque ligne, pied du tableau compris, est cachée.
   * (b) En-têtes « Examen k » et « Feuille k » : titre, lu dans la liste de choix de la page ; « Examen k : titre » en
   *     info-bulle. Une case par type (« Afficher le titre au lieu du numéro », 2026-11-09, utilisateur), cochée par
   *     défaut (décochée avec le réglage « Textes du thème standard »), gardée par le navigateur
   *     (localStorage nova-titres-examens, nova-titres-feuilles : 1 ou 0). */
  function notesColonnes() {
    var mm = document.querySelector('meta[name="nova-module"]');
    var table = document.getElementById('TABLE_userlist');
    if (!mm || mm.content !== 'adm/class/userscore' || !table || table.hasAttribute('data-nova-notes')) return;
    table.setAttribute('data-nova-notes', '');
    var textes = document.getElementById('nova-textes');
    var texte = function (n, defaut) { return (textes && textes.getAttribute('data-texte-' + n)) || defaut; };
    var choix = document.querySelector('select[name="showsheet"]');
    var cadre = choix && choix.closest('fieldset');
    // Cadre « Choix des données » allégé (2026-11-28, utilisateur : « faciliter la vision des notes ») : titre « Quelles
    // notes ? », consigne de WIMS cachée (gardée pour les lecteurs d'écran), liste des feuilles et examens repliable
    // (repliée dès qu'une feuille ou un examen est choisi), ligne des pilules sans « Afficher », ligne « Affichage » (Moyenne, Feuilles et
    // Examens : Numéro | Titre) au lieu de trois cases. Champs du cadre l'un sous l'autre (CSS .nova-notes-cadre).
    var txChoix = document.getElementById('nova-choix-textes');
    var tc = function (n, defaut) { return (txChoix && txChoix.getAttribute('data-' + n)) || defaut; };
    if (cadre) {
      cadre.classList.add('nova-notes-cadre');
      if (!standard('textes')) {
        var leg = cadre.querySelector(':scope > legend');
        if (leg) leg.textContent = tc('quelles-notes', 'Which scores?');
      }
      var champListe = choix.closest('.field');
      var boite = champListe && champListe.querySelector('.nova-choix');
      if (boite) {
        var consigne = champListe.querySelector(':scope > label');
        if (consigne && !standard('textes')) consigne.classList.add('show-for-sr');
        var repli = document.createElement('details');
        repli.className = 'nova-choix-repli';
        // Ouverte tant que rien n'est choisi (premiere visite), repliee ensuite : les notes d'abord.
        repli.open = !Array.prototype.some.call(choix.options, function (o) { return o.selected; });
        var resume = document.createElement('summary');
        repli.appendChild(resume);
        boite.parentNode.insertBefore(repli, boite);
        repli.appendChild(boite);
        var compter = function () {
          var n = Array.prototype.filter.call(choix.options, function (o) { return o.selected; }).length;
          resume.textContent = tc('liste-resume', 'Worksheets and exams: %1 of %2').replace('%1', n).replace('%2', choix.options.length);
        };
        choix.addEventListener('change', compter);
        compter();
      }
    }
    // Ligne des pilules : libelles courts avec majuscule, sans « Afficher » ; Notes, Reussite, Qualite, puis le reste
    // (2026-11-28, utilisateur). WIMS ecrit toujours les cinq dans l'ordre quality, points, notes, best, level
    // (userscore/main.phtml, name_affi), le choix en cours en span. Reglage « Textes du thème standard » : ceux de WIMS.
    var ligneAffi = document.querySelector('.wimsbody .field.box:has(> a.wims_button[href*="job_affi="])');
    if (ligneAffi && txChoix && !standard('textes')) {
      var boutons = ligneAffi.querySelectorAll(':scope > :is(a, span).wims_button');
      if (boutons.length === 5) {
        var cles = ['quality', 'points', 'notes', 'best', 'level'];
        cles.forEach(function (k, i) {
          var court = txChoix.getAttribute('data-affi-' + k) || boutons[i].textContent.trim();
          if (!boutons[i].title) boutons[i].title = boutons[i].textContent.trim();
          boutons[i].textContent = court.charAt(0).toUpperCase() + court.slice(1);
        });
        Array.prototype.slice.call(ligneAffi.childNodes).forEach(function (n) { if (n.nodeType === 3) n.parentNode.removeChild(n); });
        [2, 3, 0, 1, 4].forEach(function (i) { ligneAffi.appendChild(boutons[i]); });
      }
      ligneAffi.classList.add('nova-affi');
    }
    // Ligne « Affichage » (2026-11-28, utilisateur) : memes cles localStorage qu'avant (nova-titres-feuilles,
    // nova-titres-examens : 1 = titre ; nova-notes-sans-moyenne : 1 = masquee). Dans le cadre, sinon au-dessus du tableau.
    var ligne = document.createElement('div');
    ligne.className = 'field box nova-notes-affichage';
    ligne.setAttribute('role', 'group');
    var lig = document.createElement('span');
    lig.className = 'nova-notes-affichage-titre';
    lig.id = 'nova-notes-affichage-titre';
    lig.textContent = tc('affichage', 'Display');
    ligne.setAttribute('aria-labelledby', lig.id);
    ligne.appendChild(lig);
    var lire = function (cle, defaut) {
      try { var v = localStorage.getItem(cle); if (v !== null) return v === '1'; } catch (e) { /* sans stockage : défaut */ }
      return defaut;
    };
    var ecrire = function (cle, oui) { try { localStorage.setItem(cle, oui ? '1' : '0'); } catch (e) { /* cette page seulement */ } };
    var bouton = function (classe, texteB) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = classe;
      if (texteB) b.textContent = texteB;
      return b;
    };
    var nbControles = 0;
    // (a) Moyenne : bouton à oeil (ouvert = affichée, barré = masquée).
    var moy = table.querySelector('thead th.average');
    if (moy) {
      var rangM = Array.prototype.indexOf.call(moy.parentNode.children, moy);
      var bm = bouton('nova-notes-moyenne');
      var ico = document.createElement('span');
      ico.className = 'nova-etat-ico';
      ico.setAttribute('aria-hidden', 'true');
      bm.appendChild(ico);
      bm.appendChild(document.createTextNode(tc('moyenne', 'Average')));
      var appliquerM = function (masquee) {
        Array.prototype.forEach.call(table.rows, function (tr) { var c = tr.cells[rangM]; if (c) c.classList.toggle('nova-col-masquee', masquee); });
        bm.setAttribute('aria-pressed', masquee ? 'false' : 'true');
        bm.title = tc(masquee ? 'moyenne-montrer' : 'moyenne-masquer', masquee ? 'Show the average' : 'Hide the average');
        ico.setAttribute('data-icone', masquee ? 'oeil-barre' : 'oeil');
      };
      bm.addEventListener('click', function () {
        var masquee = bm.getAttribute('aria-pressed') === 'true';
        appliquerM(masquee);
        ecrire('nova-notes-sans-moyenne', masquee);
      });
      appliquerM(lire('nova-notes-sans-moyenne', false));
      ligne.appendChild(bm);
      nbControles++;
    }
    // (b) Titre au lieu du numéro (examens : 2026-11-08 ; feuilles : 2026-11-09, utilisateur). Titres lus dans la liste
    // de choix (option « 3 » = « 3: titre » pour la feuille 3, « E4 » = « Examen 4: titre »). Titre par défaut, sauf
    // réglage « Textes du thème standard ».
    var titres = { feuille: {}, examen: {} };
    if (choix) Array.prototype.forEach.call(choix.options, function (o) {
      var m = /^(E?)(\d+)$/.exec(o.value);
      var i = o.textContent.indexOf(':');
      if (m && i >= 0 && o.textContent.slice(i + 1).trim()) titres[m[1] ? 'examen' : 'feuille'][m[2]] = o.textContent.slice(i + 1).trim();
    });
    // Préfixe commun à tous les titres d'un groupe (« Evalwims-seconde : », « Test : ») retiré des en-têtes
    // (2026-11-28, utilisateur ; titre entier en info-bulle), comme dans le panneau « Quelles notes ? ».
    ['feuille', 'examen'].forEach(function (g) {
      var cles = Object.keys(titres[g]);
      if (cles.length < 2) return;
      var m = /^([^:]{1,60}:\s*)/.exec(titres[g][cles[0]]);
      if (!m || !cles.every(function (k) { return titres[g][k].indexOf(m[1]) === 0 && titres[g][k].length > m[1].length; })) return;
      cles.forEach(function (k) { titres[g][k] = titres[g][k].slice(m[1].length); });
    });
    var types = [
      ['feuille', 'nova-titres-feuilles', tc('feuilles-mot', 'Worksheets'), function () {
        return Array.prototype.map.call(table.querySelectorAll('thead th a[href*="numshowsheet"]'), function (a) { return [a.closest('th'), a]; });
      }],
      ['examen', 'nova-titres-examens', tc('examens-mot', 'Exams'), function () {
        return Array.prototype.map.call(table.querySelectorAll('thead th.name_exam'), function (th) { return [th, th]; });
      }]
    ];
    types.forEach(function (t) {
      if (!Object.keys(titres[t[0]]).length) return;
      var cellules = t[3]().map(function (x) {
        var origine = x[1].textContent.trim();
        var m = /(\d+)$/.exec(origine);
        return { th: x[0], el: x[1], origine: origine, titre: m && titres[t[0]][m[1]] };
      }).filter(function (c) { return c.titre; });
      if (!cellules.length) return;
      var g = document.createElement('span');
      g.className = 'nova-notes-segment';
      var nom = document.createElement('span');
      nom.className = 'nova-notes-segment-nom';
      nom.textContent = t[2];
      g.appendChild(nom);
      var seg = document.createElement('span');
      seg.className = 'nova-segment';
      seg.setAttribute('role', 'group');
      seg.setAttribute('aria-label', t[2]);
      var bNum = bouton('', tc('numero', 'Number')), bTit = bouton('', tc('titre', 'Title'));
      seg.appendChild(bNum);
      seg.appendChild(bTit);
      g.appendChild(seg);
      var appliquerT = function (oui) {
        bNum.setAttribute('aria-pressed', oui ? 'false' : 'true');
        bTit.setAttribute('aria-pressed', oui ? 'true' : 'false');
        cellules.forEach(function (c) {
          c.el.textContent = '';
          if (oui) {
            var sp = document.createElement('span');
            sp.className = 'nova-titre-examen';
            sp.textContent = c.titre;
            c.el.appendChild(sp);
            c.th.title = c.origine + ' : ' + c.titre;
          } else {
            c.el.textContent = c.origine;
            c.th.removeAttribute('title');
          }
        });
      };
      bNum.addEventListener('click', function () { appliquerT(false); ecrire(t[1], false); });
      bTit.addEventListener('click', function () { appliquerT(true); ecrire(t[1], true); });
      appliquerT(lire(t[1], !standard('textes')));
      ligne.appendChild(g);
      nbControles++;
    });
    if (!nbControles) return;
    if (cadre) cadre.insertBefore(ligne, cadre.querySelector(':scope > .wimsform') || null);
    else {
      var avant = table.closest('.wims_scrollable, .table-scroll') || table;
      avant.parentNode.insertBefore(ligne, avant);
    }
  }

  /* Page Notes : choix des feuilles et examens dans un panneau à droite (2026-11-28, utilisateur, maquette
   * maquettes/notes-panneau-2026-11-28 ; un seul « N° | Titre » pour feuilles et examens ; préfixes communs des titres
   * retirés). Le cadre de WIMS reste dans le formulaire, caché : le panneau pilote sa liste (select showsheet) et les
   * commandes déjà posées par notesColonnes (bouton Moyenne, segments Numéro | Titre), « Rafraîchir » l'envoie. Pilules
   * Notes, Réussite... sorties du cadre, tout en haut et centrées (titre de la page réservé aux lecteurs d'écran), entre
   * « Menu » (menu de gauche masqué) et « Quelles notes ? » (panneau masqué) ; « Masquer le menu » en tête du menu de
   * gauche, sur cette page seulement (ordinateur). localStorage nova_notes_panneau,
   * nova_notes_menu (1 = ouvert / montré). Téléphone et tablette : panneau par-dessus la page, fermé au chargement.
   * Réglage « Feuilles et examens en liste » : cadre au-dessus du tableau. */
  function notesPanneau() {
    var mm = document.querySelector('meta[name="nova-module"]');
    var table = document.getElementById('TABLE_userlist');
    var choix = document.querySelector('select[name="showsheet"]');
    var cadre = choix && choix.closest('fieldset.nova-notes-cadre');
    var tx = document.getElementById('nova-choix-textes');
    if (!mm || mm.content !== 'adm/class/userscore' || !table || !cadre || !tx || standard('listes') || document.querySelector('.nova-qn')) return;
    var form = cadre.closest('form');
    var envoi = form && form.querySelector('input[type="submit"]');
    if (!envoi) return;
    var t = function (n, defaut) { return tx.getAttribute('data-' + n) || defaut; };
    var el = function (tag, classe, texte) { var e = document.createElement(tag); if (classe) e.className = classe; if (texte) e.textContent = texte; return e; };
    var ico = function (nom) { var s = el('span', 'nova-etat-ico'); s.setAttribute('data-icone', nom); s.setAttribute('aria-hidden', 'true'); return s; };
    var lire = function (cle) { try { return localStorage.getItem(cle); } catch (e) { return null; } };
    var ecrire = function (cle, v) { try { localStorage.setItem(cle, v); } catch (e) { /* cette page seulement */ } };
    var racine = document.documentElement;
    racine.classList.add('nova-qn-page');
    var large = window.matchMedia('(min-width: 1024px)');

    var pan = el('aside', 'nova-qn');
    pan.id = 'nova-qn';
    // Pas de titre (2026-11-28, utilisateur) : nom pour les lecteurs d'écran, bouton de fermeture au bout de la rangée 2.
    pan.setAttribute('aria-label', t('choix-donnees', 'Data selection'));
    var fermer = el('button', 'nova-qn-icone');
    fermer.type = 'button';
    fermer.title = t('panneau-masquer', 'Hide the panel');
    fermer.setAttribute('aria-label', fermer.title);
    fermer.appendChild(ico('panneau-fermer'));

    // Rangée 1 : Feuilles, Examens (2026-12-18, utilisateur : plus de « Tout ») : un clic masque ou montre le groupe dans la
    // liste, sans toucher au choix (localStorage nova_notes_masques : « feuilles », « examens », séparés par une virgule).
    var opts = Array.prototype.slice.call(choix.options);
    var estEx = function (o) { return /^E\d+$/.test(o.value); };
    var cases = [], groupesCases = [];
    var r1 = el('div', 'nova-qn-rang');
    r1.setAttribute('role', 'group');
    var masques = (lire('nova_notes_masques') || '').split(',');
    var groupes = [];
    if (opts.some(estEx) && opts.some(function (o) { return !estEx(o); })) {
      groupes.push(['feuilles', t('feuilles-mot', 'Worksheets')]);
      groupes.push(['examens', t('examens-mot', 'Exams')]);
    }
    var puces = groupes.map(function (g) {
      var b = el('button', 'nova-qn-puce');
      b.type = 'button';
      var i = ico('oeil');
      b.appendChild(i);
      b.appendChild(document.createTextNode(g[1]));
      var p = { b: b, i: i, nom: g[0], libelle: g[1] };
      b.addEventListener('click', function () {
        var k = masques.indexOf(g[0]);
        if (k >= 0) masques.splice(k, 1); else masques.push(g[0]);
        ecrire('nova_notes_masques', masques.filter(Boolean).join(','));
        groupesVus();
      });
      r1.appendChild(b);
      return p;
    });
    pan.appendChild(r1);

    // Rangée 2 : Moyenne (oeil) et N° | Titre, qui pilotent les commandes de notesColonnes.
    var r2 = el('div', 'nova-qn-rang');
    var bm = cadre.querySelector('button.nova-notes-moyenne');
    if (bm) {
      var pm = el('button', 'nova-qn-puce nova-qn-moy');
      pm.type = 'button';
      var im = ico('oeil');
      pm.appendChild(im);
      pm.appendChild(document.createTextNode(t('moyenne', 'Average')));
      var majM = function () {
        var vue = bm.getAttribute('aria-pressed') === 'true';
        pm.setAttribute('aria-pressed', vue ? 'true' : 'false');
        im.setAttribute('data-icone', vue ? 'oeil' : 'oeil-barre');
        pm.title = bm.title;
      };
      pm.addEventListener('click', function () { bm.click(); majM(); });
      majM();
      r2.appendChild(pm);
    }
    var segs = cadre.querySelectorAll('.nova-notes-segment .nova-segment');
    if (segs.length) {
      var seg = el('span', 'nova-segment nova-qn-seg');
      seg.setAttribute('role', 'group');
      seg.title = t('num-titre-aide', 'Column headers: number or title');
      seg.setAttribute('aria-label', seg.title);
      var bN = el('button', '', t('num-court', 'No.')), bT = el('button', '', t('titre', 'Title'));
      bN.type = bT.type = 'button';
      seg.appendChild(bN);
      seg.appendChild(bT);
      var majT = function () {
        var titre = segs[0].children[1].getAttribute('aria-pressed') === 'true';
        bN.setAttribute('aria-pressed', titre ? 'false' : 'true');
        bT.setAttribute('aria-pressed', titre ? 'true' : 'false');
      };
      var poser = function (k) { Array.prototype.forEach.call(segs, function (s) { s.children[k].click(); }); majT(); };
      bN.addEventListener('click', function () { poser(0); });
      bT.addEventListener('click', function () { poser(1); });
      // Un seul choix pour les deux : celui des feuilles s'impose aux examens au chargement.
      poser(segs[0].children[1].getAttribute('aria-pressed') === 'true' ? 1 : 0);
      r2.appendChild(seg);
    }
    r2.appendChild(fermer);
    pan.appendChild(r2);

    // Liste : « F3 » / « E2 », titre sans le préfixe commun du groupe (« Evalwims-seconde : », « Test : »).
    var liste = el('div', 'nova-qn-liste');
    liste.setAttribute('role', 'group');
    liste.setAttribute('aria-label', t('choix-donnees', 'Data selection'));
    var titreDe = function (o) { var i = o.textContent.indexOf(':'); return i >= 0 ? o.textContent.slice(i + 1).trim() : o.textContent.trim(); };
    var prefixe = function (titres) {
      if (titres.length < 2) return '';
      var m = /^([^:]{1,60}:\s*)/.exec(titres[0]);
      if (!m) return '';
      return titres.every(function (x) { return x.indexOf(m[1]) === 0 && x.length > m[1].length; }) ? m[1] : '';
    };
    [[t('feuilles-mot', 'Worksheets'), t('lettre-feuille', 'W'), function (o) { return !estEx(o); }], [t('examens-mot', 'Exams'), t('lettre-examen', 'E'), estEx]].forEach(function (g) {
      var dans = opts.filter(g[2]);
      if (!dans.length) return;
      var nomG = g[2] === estEx ? 'examens' : 'feuilles';
      // Intitule du groupe = case « tout cocher » du groupe (2026-12-18, utilisateur) ; partielle si une partie seulement.
      var tg = el('label', 'nova-qn-groupe');
      tg.setAttribute('data-groupe', nomG);
      var cg = el('input');
      cg.type = 'checkbox';
      cg.addEventListener('change', function () { dans.forEach(function (o) { o.selected = cg.checked; }); maj(); });
      tg.appendChild(cg);
      tg.appendChild(document.createTextNode(g[0]));
      liste.appendChild(tg);
      groupesCases.push([cg, dans]);
      var titres = dans.map(titreDe), p = prefixe(titres);
      dans.forEach(function (o, k) {
        var l = el('label', 'nova-qn-option');
        l.setAttribute('data-groupe', nomG);
        l.title = o.textContent.trim();
        var c = el('input');
        c.type = 'checkbox';
        c.addEventListener('change', function () { o.selected = c.checked; maj(); });
        l.appendChild(c);
        l.appendChild(el('span', 'nova-qn-num', g[1] + o.value.replace(/^E/, '')));
        l.appendChild(el('span', 'nova-qn-nom', titres[k].slice(p.length)));
        liste.appendChild(l);
        cases.push([c, o]);
      });
    });
    pan.appendChild(liste);
    var pied = el('div', 'nova-qn-pied');
    var raf = el('button', 'nova-qn-rafraichir');
    raf.type = 'button';
    raf.appendChild(ico('rafraichir'));
    raf.appendChild(document.createTextNode(t('rafraichir', 'Refresh')));
    raf.addEventListener('click', function () { envoi.click(); });
    pied.appendChild(raf);
    pan.appendChild(pied);

    function maj() {
      cases.forEach(function (x) { x[0].checked = x[1].selected; });
      groupesCases.forEach(function (x) {
        var n = x[1].filter(function (o) { return o.selected; }).length;
        x[0].checked = n === x[1].length;
        x[0].indeterminate = n > 0 && n < x[1].length;
      });
      choix.dispatchEvent(new Event('change', { bubbles: true }));
    }
    // Groupes masques de la liste (rangee 1) : bouton enfonce = groupe montre.
    function groupesVus() {
      puces.forEach(function (p) {
        var vu = masques.indexOf(p.nom) < 0;
        p.b.setAttribute('aria-pressed', vu ? 'true' : 'false');
        p.i.setAttribute('data-icone', vu ? 'oeil' : 'oeil-barre');
        p.b.title = t(vu ? 'qn-masquer' : 'qn-montrer', vu ? 'Hide from the list: %1' : 'Show in the list: %1').replace('%1', p.libelle);
        Array.prototype.forEach.call(liste.querySelectorAll('[data-groupe="' + p.nom + '"]'), function (e) { e.style.display = vu ? '' : 'none'; });
      });
    }
    maj();
    groupesVus();

    // Pilules au-dessus du tableau, avec les deux boutons de panneau ; cadre de WIMS caché (reste dans le formulaire).
    // Haut de page allégé (2026-11-28, utilisateur : « gagner de l'espace vertical ») : titre et ligne de la classe
    // réservés aux lecteurs d'écran, pilules tout en haut et centrées, deux phrases d'aide de WIMS en une.
    var titreBox = document.getElementById('wims_modu_title1');
    if (titreBox) titreBox.classList.add('show-for-sr');
    var barre = el('div', 'nova-qn-barre');
    var gauche = el('span', 'nova-qn-gauche');
    barre.appendChild(gauche);
    var affi = cadre.querySelector('.nova-affi');
    if (affi) barre.appendChild(affi);
    var boutons = el('span', 'nova-qn-boutons');
    var menu = document.querySelector('#wimsbodybox > #wimsmenumodubox');
    var bMenu = null, bMenuVoir = null;
    if (menu) {
      // Masquer : en tête du menu de gauche ; afficher : à gauche de la barre des pilules, là où était le menu.
      bMenu = el('button', 'nova-qn-menu-masquer');
      bMenu.type = 'button';
      bMenu.appendChild(ico('panneau-gauche-fermer'));
      bMenu.appendChild(document.createTextNode(t('menu-masquer', 'Hide the menu')));
      menu.insertBefore(bMenu, menu.firstChild);
      bMenuVoir = el('button', 'nova-qn-bouton nova-qn-menu-voir');
      bMenuVoir.type = 'button';
      bMenuVoir.appendChild(ico('panneau-gauche-ouvrir'));
      bMenuVoir.appendChild(document.createTextNode(t('menu-court', 'Menu')));
      bMenuVoir.title = t('menu-montrer', 'Show the menu');
      gauche.appendChild(bMenuVoir);
    }
    var phrases = [], n = form.nextElementSibling;
    while (n && n.tagName === 'P') { phrases.push(n); n = n.nextElementSibling; }
    if (phrases.length === 2 && !standard('textes') && t('aide-notes', '')) {
      var une = el('p', 'nova-qn-aide', t('aide-notes', ''));
      une.title = phrases.map(function (p) { return p.textContent.trim(); }).join(' ');
      phrases[0].parentNode.insertBefore(une, phrases[0]);
      phrases.forEach(function (p) { p.hidden = true; });
    }
    var ouvrir = el('button', 'nova-qn-bouton nova-qn-ouvrir');
    ouvrir.type = 'button';
    ouvrir.setAttribute('aria-controls', 'nova-qn');
    ouvrir.appendChild(ico('panneau-droit'));
    ouvrir.appendChild(document.createTextNode(t('choix-donnees', 'Data selection')));
    boutons.appendChild(ouvrir);
    barre.appendChild(boutons);
    form.parentNode.insertBefore(barre, form);
    cadre.classList.add('nova-qn-cache');
    var voile = el('div', 'nova-qn-voile');
    document.body.appendChild(voile);
    document.body.appendChild(pan);

    var placer = function () {
      var b = document.getElementById('wimstopbox'), n = document.querySelector('body > nav:has(> .breadcrumbs)');
      var haut = (b ? b.getBoundingClientRect().height : 64) + (n && getComputedStyle(n).position === 'sticky' ? n.getBoundingClientRect().height : 0);
      racine.style.setProperty('--nova-qn-haut', Math.round(haut) + 'px');
    };
    var montrer = function (oui, garder) {
      racine.classList.toggle('nova-qn-ouvert', oui);
      ouvrir.setAttribute('aria-expanded', oui ? 'true' : 'false');
      pan.hidden = !oui;
      if (garder && large.matches) ecrire('nova_notes_panneau', oui ? '1' : '0');
    };
    ouvrir.addEventListener('click', function () { montrer(true, true); });
    fermer.addEventListener('click', function () { montrer(false, true); ouvrir.focus(); });
    voile.addEventListener('click', function () { montrer(false, true); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !large.matches && !pan.hidden) { montrer(false, true); ouvrir.focus(); } });
    if (bMenu) {
      var menuVu = function (oui, garder) {
        racine.classList.toggle('nova-qn-sans-menu', !oui);
        if (garder) ecrire('nova_notes_menu', oui ? '1' : '0');
      };
      bMenu.addEventListener('click', function () { menuVu(false, true); bMenuVoir.focus(); });
      bMenuVoir.addEventListener('click', function () { menuVu(true, true); bMenu.focus(); });
      menuVu(lire('nova_notes_menu') !== '0', false);
    }
    placer();
    window.addEventListener('resize', placer);
    montrer(large.matches && lire('nova_notes_panneau') !== '0', false);
    if (large.addEventListener) large.addEventListener('change', function () { montrer(large.matches && lire('nova_notes_panneau') !== '0', false); });
  }

  /* Légende des types (adm/class/seq_legend.phtml : ul.inline de li.wims_*_item sans lien) : seulement les types
   * présents à l'écran, c'est-à-dire dans l'onglet de séquence affiché (ou toute la page s'il n'y a pas
   * d'onglets) ; recalculée à chaque changement d'onglet (demande de l'utilisateur, 2026-10-03). */
  function legendeTypes() {
    if (standard('listes')) return;   // réglage « Feuilles et examens en liste »
    var corps = document.querySelector('.wimsbody');
    if (!corps) return;
    var legendes = Array.prototype.filter.call(corps.querySelectorAll('ul.inline'), function (ul) {
      var lis = ul.querySelectorAll(':scope > li');
      return lis.length > 1 && Array.prototype.every.call(lis, function (li) { return /_item\b/.test(li.className) && !li.querySelector('a'); });
    });
    if (!legendes.length) return;
    var type = function (el) { return (el.className.match(/\bwims_[a-z]+_item\b/) || [])[0]; };
    var majour = function () {
      var panneaux = Array.prototype.filter.call(corps.querySelectorAll('[id^="wims_seq_"]:not(#wims_seq_summary)'), function (p) { return p.getClientRects().length; });
      var zones = panneaux.length ? panneaux : [corps];
      var presents = {};
      zones.forEach(function (z) {
        Array.prototype.forEach.call(z.querySelectorAll('li[class*="_item"]'), function (li) {
          if (li.querySelector(':scope > a') && !legendes.some(function (l) { return l.contains(li); })) presents[type(li)] = true;
        });
      });
      legendes.forEach(function (ul) {
        var visibles = 0;
        Array.prototype.forEach.call(ul.querySelectorAll(':scope > li'), function (li) {
          var garde = !!presents[type(li)];
          li.classList.toggle('nova-legende-absente', !garde);
          if (garde) visibles++;
        });
        ul.classList.toggle('nova-legende-absente', !visibles);
        var bloc = ul.closest('.wims_seq_legend, .legend, fieldset');
        if (bloc && bloc.querySelectorAll('ul.inline').length === 1) bloc.classList.toggle('nova-legende-absente', !visibles);
      });
    };
    majour();
    var attente = 0;
    var relancer = function () { cancelAnimationFrame(attente); attente = requestAnimationFrame(majour); };
    corps.addEventListener('click', relancer);
    corps.addEventListener('change', relancer);
    if (window.MutationObserver) {
      new MutationObserver(relancer).observe(corps, { subtree: true, attributes: true, attributeFilter: ['style', 'aria-hidden', 'hidden'] });
    }
  }

  /* « Mes notes » de l'élève et détail du travail d'un élève vu par l'enseignant (adm/class/userscore, getuser.phtml ;
   * audit A3, maquette A choisie par l'utilisateur le 2026-11-13). Les tableaux de WIMS deviennent des cartes :
   * - moyenne globale (div.wimscenter > b) : grand chiffre, phrase « min/moy/max » de WIMS, barre 0..max avec la plage de
   *   la classe, sa moyenne et l'élève ;
   * - examens (#TABLE_exam) : examens notés en pastille, les autres repliés (« N examens pas encore passés ») ;
   * - une carte repliée (<details>) par feuille (table[id^=TABLE_sheet]) : étiquette (« Chapitre 1 », « Feuille 1 »), titre,
   *   note en pastille, barre à segments (qualité de chaque exercice), indicateurs de WIMS ; ouverte : une ligne par
   *   exercice (qualité en pastille de couleur, autres colonnes en petit, essais en petits carrés lus dans l'info-bulle
   *   de WIMS), points requis et poids dits une fois s'ils sont communs, puis les infos de gauche de WIMS et le lien.
   * Colonnes lues par leur en-tête : un exercice pas fait a toujours nb_indic+1 cases « -- » (WIMS), même si l'en-tête en
   * a moins (en-tête sans « Réussite » au chapitre 2 du banc). Tableaux d'origine gardés, cachés (hidden).
   * Maquette D (2026-11-16, utilisateur) : moyenne en carte compacte (titre, phrase de WIMS, note en pastille), retiree
   * par le reglage --nova-notes-moyenne: non ; ligne d'examen note et ligne d'exercice fait = <details> : la ligne ne
   * garde que numero, titre et note, le reste s'ouvre au toucher (examen : note retenue, sessions commencees et restantes,
   * lues dans #nova-notes-sessions de _widgets/notes-detail.phtml ; exercice : indicateurs, essais, points requis, poids).
   * Un exercice pas fait ne s'ouvre pas. Plusieurs lignes peuvent rester ouvertes.
   * Réglages « Mes notes de l'élève » / « Détail d'un élève (enseignant) » du thème standard : notes-eleve,
   * notes-enseignant (tableaux de WIMS). Avant nova.js, les tableaux sont cachés par le CSS (secours 3 s). */
  function notesDetail() {
    // Titre « Mes notes » de l'élève (2026-11-13, utilisateur) : page marquée par le gabarit (#nova-notes-titre, élève,
    // job=getuser), qui cache le titre de WIMS jusqu'ici. Réglage notes-eleve : titre de WIMS.
    var h1 = document.getElementById('nova-notes-titre') && document.querySelector('#wims_modu_title1 > h1.wims_title');
    if (h1 && !h1.hasAttribute('data-nova-titre')) {
      var txT = document.getElementById('nova-notes-textes');
      if (!standard('notes-eleve') && txT && txT.getAttribute('data-titre')) h1.textContent = txT.getAttribute('data-titre');
      h1.setAttribute('data-nova-titre', '');
    }
    // Nom de l'élève dans le titre, lien vers sa fiche (2026-11-28, utilisateur) : le bloc nom + identifiant de WIMS est
    // masqué par le CSS (html.nova-nd-page) ; on y reprend le lien (et la pastille « en ligne ») pour le titre.
    var ndPage = document.documentElement.classList.contains('nova-nd-page');
    var muP = document.querySelector('meta[name="nova-utilisateur"]');
    var h1P = document.querySelector('#wims_modu_title1 > h1.wims_title');
    var nomBloc = document.querySelector('.wimsbody > div.center > span.wims_emph');
    var nomLien = nomBloc && nomBloc.querySelector('a[href*="job=userprop"]');
    if (ndPage && h1P && nomLien && muP && muP.content === 'supervisor' && !standard('notes-enseignant') && !h1P.querySelector('.nova-nd-nom')) {
      var nomTxt = nomLien.textContent.trim();
      var bloc = document.createElement('span');
      bloc.className = 'nova-nd-nom-bloc';
      var lienT = nomLien.cloneNode(true);
      lienT.className = 'nova-nd-nom';
      lienT.removeAttribute('title');
      bloc.appendChild(lienT);
      var pastille = nomBloc.querySelector('.nova-en-ligne');
      if (pastille) bloc.appendChild(pastille.cloneNode(true));
      var place = false;
      Array.prototype.slice.call(h1P.childNodes).forEach(function (n) {
        if (place || n.nodeType !== 3) return;
        var i = n.nodeValue.lastIndexOf(nomTxt);
        if (i < 0) return;
        var apres = n.splitText(i);
        apres.nodeValue = apres.nodeValue.slice(nomTxt.length);
        h1P.insertBefore(bloc, apres);
        place = true;
      });
      if (!place) { h1P.appendChild(document.createTextNode(' ')); h1P.appendChild(bloc); }
    }
    var examens = document.getElementById('TABLE_exam');
    var feuilles = document.querySelectorAll('.wimsbody table.wimstable[id^="TABLE_sheet"]:not([data-nova-detail])');
    if (!examens && !feuilles.length) return;
    var mu = document.querySelector('meta[name="nova-utilisateur"]');
    var prof = !!(mu && mu.content === 'supervisor');
    var tous = Array.prototype.slice.call(feuilles);
    if (examens && !examens.hasAttribute('data-nova-detail')) tous.push(examens);
    if (standard(prof ? 'notes-enseignant' : 'notes-eleve')) {
      tous.forEach(function (t) { t.setAttribute('data-nova-detail', 'std'); });
      return;
    }
    var tx = document.getElementById('nova-notes-textes');
    var texte = function (n, defaut) { return (tx && tx.getAttribute('data-' + n)) || defaut; };
    var POINT = ' ' + String.fromCharCode(183) + ' ', TIRET = String.fromCharCode(8211);
    var propre = function (s) { return (s || '').replace(/\s+/g, ' ').trim(); };
    var nombre = function (s) { var m = /-?\d+(?:[.,]\d+)?/.exec(s || ''); return m ? parseFloat(m[0].replace(',', '.')) : NaN; };
    // Niveau Nova d'une note sur 10 (palette A, decisions/eleve.md) : arrondi comme WIMS (adm/class/colors).
    var niveau = function (v) {
      if (isNaN(v)) return 'np';
      if (v <= 0) return 'zero';
      if (v <= 3) return 'rouge';
      if (v <= 6) return 'orange';
      if (v <= 8) return 'jaune';
      return 'vert';
    };
    var el = function (tag, classe, contenu) {
      var e = document.createElement(tag);
      if (classe) e.className = classe;
      if (contenu !== undefined && contenu !== null) e.textContent = contenu;
      return e;
    };
    var pluriel = function (n, un, plusieurs, m) { return (n > 1 ? plusieurs : un).replace('%1', n).replace('%2', m === undefined ? '' : m); };
    // Sauts de ligne « spacer » de WIMS avant un tableau remplacé (scripts de tri sautés) : retirés, la carte a sa marge.
    var sansSauts = function (e) {
      var p = e.previousElementSibling;
      while (p && (p.tagName === 'SCRIPT' || (p.tagName === 'BR' && p.classList.contains('spacer')))) {
        var q = p.previousElementSibling;
        if (p.tagName === 'BR') p.parentNode.removeChild(p);
        p = q;
      }
    };
    var cacher = function (t, carte) {
      var bloc = t.closest('.table-scroll, .wims_scrollable') || t;
      bloc.parentNode.insertBefore(carte, bloc);
      bloc.hidden = true;
      t.setAttribute('data-nova-detail', '');
      sansSauts(carte);
    };
    var pastille = function (valeur, max, classe) {
      var v = propre(valeur);
      var p = el('span', 'nova-nd-pastille' + (classe ? ' ' + classe : ''), isNaN(nombre(v)) ? TIRET + (max ? '/' + max : '') : v.replace(/\s+/g, '') + (max && v.indexOf('/') < 0 ? '/' + max : ''));
      if (isNaN(nombre(v))) p.classList.add('nova-nd-vide');
      return p;
    };

    // Moyenne globale (sans notes manuelles ; masquée par la classe : rien).
    var moy = null;
    Array.prototype.some.call(document.querySelectorAll('.wimsbody div.wimscenter'), function (d) {
      if (d.querySelector(':scope > b') && /\/\s*\d/.test(d.textContent) && !d.closest('table')) { moy = d; return true; }
      return false;
    });
    if (moy && !moy.hasAttribute('data-nova-detail')) {
      moy.setAttribute('data-nova-detail', '');
      var b = moy.querySelector(':scope > b'), petit = moy.querySelector('.small');
      var avant = '', apres = '';
      for (var n = moy.firstChild; n && n !== b; n = n.nextSibling) avant += n.textContent;
      for (n = b.nextSibling; n && n !== petit; n = n.nextSibling) apres += n.textContent;
      var max = nombre(apres) || 20;
      var carteM = el('div', 'nova-nd-carte nova-nd-moyenne');
      var lib = el('div', 'nova-nd-moy-texte');
      lib.appendChild(el('div', 'nova-nd-moy-titre', propre(avant).replace(/\s*:\s*$/, '')));
      if (petit) lib.appendChild(el('div', 'nova-nd-petit', propre(petit.textContent)));
      carteM.appendChild(lib);
      carteM.appendChild(pastille(b.textContent, max, 'nova-nd-pastille-grande'));
      // Reglage --nova-notes-moyenne (classe, structure ou site ; non par defaut depuis le 2026-12-18, utilisateur : la moyenne
      // compte aussi des feuilles et examens que l'eleve ne voit pas) : sans oui, ni carte, ni phrase de WIMS.
      if (racineStyle().getPropertyValue('--nova-notes-moyenne').replace(/["']/g, '').trim() === 'oui') moy.parentNode.insertBefore(carteM, moy);
      moy.hidden = true;
    }

    // Examens.
    if (examens && !examens.hasAttribute('data-nova-detail')) {
      var cap = examens.querySelector('caption');
      var thNote = examens.querySelectorAll('thead th');
      var maxE = thNote.length ? (/\/\s*(\d+)/.exec(thNote[thNote.length - 1].textContent) || [])[1] : '';
      var bloc = el('section', 'nova-nd');
      // Detail des examens (2026-11-28, utilisateur, maquette C) : la page de WIMS (job=examcheck) n'etait que dans le menu
      // lateral (tiroir de l'eleve). Bouton a droite du titre (acces rapide) et lien dans chaque examen passe ouvert (l'eleve
      // le decouvre en regardant sa note). Seulement si WIMS offre le lien (getuser.phtml : enseignant, ou class_examshow et
      // un examen actif) ; l'entree du menu reste.
      var lienDetail = document.querySelector('a.examdetail[href*="job=examcheck"]');
      var titreE = el('h2', 'nova-nd-titre-sec', propre(cap ? cap.textContent : ''));
      if (lienDetail) {
        var teteE = el('div', 'nova-nd-tete');
        teteE.appendChild(titreE);
        var btnD = el('a', 'nova-nd-detail-btn');
        btnD.href = lienDetail.href;
        btnD.appendChild(el('span', 'nova-nd-detail-long', texte('detail-examens', 'Exam details')));
        btnD.appendChild(el('span', 'nova-nd-detail-court', texte('detail-court', 'Details')));
        teteE.appendChild(btnD);
        bloc.appendChild(teteE);
      } else bloc.appendChild(titreE);
      var carteE = el('div', 'nova-nd-carte'), restants = [];
      // Sessions de chaque examen : mots "examen:commencees:permises:derniere date" (_widgets/notes-detail.phtml ; date en
      // secondes, absente d'une page plus ancienne).
      var sessions = {}, srcS = document.getElementById('nova-notes-sessions'), passes = [];
      ((srcS && srcS.getAttribute('data-sessions')) || '').trim().split(/\s+/).forEach(function (mot) {
        var ms = /^(\d+):(\d+):(\d+)(?::(\d+))?$/.exec(mot);
        if (ms) sessions[ms[1]] = { faites: +ms[2], permises: +ms[3], quand: ms[4] ? +ms[4] : 0 };
      });
      Array.prototype.forEach.call(examens.querySelectorAll('tbody > tr'), function (tr) {
        var td = tr.cells;
        if (td.length < 3 || tr.querySelector('th')) return;   // en-tête rangé dans tbody (<caption> dans <thead> chez WIMS)
        var note = !isNaN(nombre(td[2].textContent));
        var ligne = el(note ? 'summary' : 'div', 'nova-nd-ligne');
        ligne.appendChild(el('span', 'nova-nd-num', propre(td[0].textContent)));
        ligne.appendChild(el('span', 'nova-nd-nom', propre(td[1].textContent)));
        var pe = pastille(td[2].textContent, maxE);
        ligne.appendChild(pe);
        if (!note) { restants.push(ligne); return; }
        var rang = el('details', 'nova-nd-rang');
        rang.appendChild(ligne);
        var det = el('div', 'nova-nd-rang-detail');
        det.appendChild(el('div', '', texte(prof ? 'retenue-prof' : 'retenue', 'Score kept: %1').replace('%1', pe.textContent)));
        var se = sessions[propre(td[0].textContent)];
        if (se) {
          var reste = se.permises - se.faites;
          var phrase = pluriel(se.faites, texte('session', '%1 session started'), texte('sessions', '%1 sessions started'));
          if (se.permises > 0) phrase += POINT + (reste > 0 ? texte('reste', '%1 left').replace('%1', reste) : texte('reste-zero', 'none left'));
          det.appendChild(el('div', '', phrase));
        }
        if (lienDetail) {
          var rev = el('a', 'nova-nd-revoir', texte(prof ? 'revoir-prof' : 'revoir', prof ? 'See their sessions and answers' : 'Review my answers'));
          rev.href = lienDetail.href;
          det.appendChild(rev);
        }
        rang.appendChild(det);
        passes.push({ rang: rang, quand: se ? se.quand : 0, i: passes.length });
      });
      // Examens passes du plus recent au plus ancien (2026-12-18, utilisateur) ; date inconnue : a la fin, ordre de WIMS.
      passes.sort(function (a, b) { return (b.quand - a.quand) || (a.i - b.i); });
      passes.forEach(function (x) { carteE.appendChild(x.rang); });
      if (restants.length) {
        var rep = el('details', 'nova-nd-restants');
        rep.appendChild(el('summary', '', pluriel(restants.length, texte('examen-restant', '%1 exam not taken yet'), texte('examens-restants', '%1 exams not taken yet'))));
        restants.forEach(function (l) { rep.appendChild(l); });
        carteE.appendChild(rep);
      }
      bloc.appendChild(carteE);
      cacher(examens, bloc);
    }

    // Feuilles. Indicateur du bareme de chaque feuille (#nova-notes-sessions : mots "feuille:indicateur", defaut).
    var srcI = document.getElementById('nova-notes-sessions');
    var indDefaut = srcI && /^[012]$/.test(srcI.getAttribute('data-indicateur-defaut') || '') ? +srcI.getAttribute('data-indicateur-defaut') : 1;
    var indFeuilles = {};
    ((srcI && srcI.getAttribute('data-indicateurs')) || '').trim().split(/\s+/).forEach(function (mot) {
      var mi = /^(\d+):([012])$/.exec(mot);
      if (mi) indFeuilles[mi[1]] = +mi[2];
    });
    var section = null;
    Array.prototype.forEach.call(feuilles, function (t, rang) {
      var ths = Array.prototype.slice.call(t.querySelectorAll('thead tr:last-child > th'));
      var noms = ths.map(function (th) { var tt = th.querySelector('.wims_tooltip'); return propre(tt ? tt.firstChild.textContent : th.textContent); });
      var tete = t.querySelector('thead tr:first-child > th');
      var gauche = tete && tete.querySelector('.float_left'), droite = tete && tete.querySelector('ul.float_right');
      var lien = tete && tete.querySelector('a[href*="adm%2Fsheet"], a[href*="adm/sheet"]');
      var chapeau = '';
      if (gauche) { for (var nn = gauche.firstChild; nn; nn = nn.nextSibling) if (nn.nodeName !== 'UL') chapeau += nn.textContent; } else if (tete) chapeau = tete.textContent;
      chapeau = propre(chapeau.replace(/\u00a0/g, ' '));
      var coupe = /^(.*?)\s+:\s+(.*)$/.exec(chapeau);
      var carte = el('details', 'nova-nd-carte nova-nd-feuille');
      var thead = t.querySelector('thead[id]');
      if (thead) carte.id = 'nova-' + thead.id;
      var resume = el('summary', 'nova-nd-entete');
      var bloc1 = el('div', 'nova-nd-entete-haut');
      var noms1 = el('div', 'nova-nd-noms');
      // Etiquette de WIMS « Séq. 7 » (séquences ouvertes) : titre de la séquence (2026-12-01, utilisateur), lu dans
      // #nova-notes-sequences (_widgets/notes-detail.phtml) ; « Séq. 4, 8 » (notesDetailDoublons) : les deux titres.
      // Numéro sans titre connu (séquence cachée à l'élève) : étiquette de WIMS. Ancienne étiquette en info-bulle.
      var etiq = el('div', 'nova-nd-etiquette', coupe ? coupe[1] : '');
      var nums = coupe && /^\D*?\s(\d+(?:\s*,\s*\d+)*)$/.exec(coupe[1]);
      if (nums && !standard(prof ? 'notes-enseignant' : 'notes-eleve')) {
        var titresSeq = nums[1].split(/\s*,\s*/).map(function (k) {
          var li = document.querySelector('#nova-notes-sequences > li[data-seq="' + k + '"]');
          return li ? propre(li.textContent) : '';
        });
        if (titresSeq.every(Boolean)) { etiq.textContent = titresSeq.join(POINT); etiq.title = coupe[1]; }
      }
      noms1.appendChild(etiq);
      noms1.appendChild(el('div', 'nova-nd-nom-feuille', coupe ? coupe[2] : chapeau));
      bloc1.appendChild(noms1);
      var aide = null, indicateurs = [];
      if (droite) Array.prototype.forEach.call(droite.querySelectorAll(':scope > li'), function (li, i) {
        var a = li.querySelector('a.wims_button_help');
        if (a) aide = a;
        var s = '';
        for (var k = li.firstChild; k; k = k.nextSibling) if (k !== a) s += k.textContent;
        s = propre(s);
        if (i === 0) {
          var mm = /:\s*(.*)$/.exec(s);
          bloc1.appendChild(pastille(mm ? mm[1] : s, ''));
        } else indicateurs.push(s.replace(/\s*:\s*/, ' : ').replace(/\s+(\/|%)/g, '$1'));
      });
      bloc1.appendChild(el('span', 'nova-nd-chevron'));
      resume.appendChild(bloc1);
      // Exercices.
      // Valeur de la ligne (2026-11-22, utilisateur) : l'indicateur du bareme de la feuille (0 cumul, 1 reussite, 2 acquis ;
      // #nova-notes-sessions, _widgets/notes-detail.phtml), pas la qualite. Colonnes de WIMS : No, Titre, Points requis,
      // Poids, Qualite, puis l'indicateur (eleve : le seul du bareme ; enseignant : les trois), Dernier resultat, Essais.
      // Eleve sans colonne d'indicateur (bareme sans 3e mot : WIMS ne la montre pas) : la qualite, comme avant.
      var numF = thead && /(\d+)$/.exec(thead.id);
      var ind = numF && indFeuilles[numF[1]] !== undefined ? indFeuilles[numF[1]] : indDefaut;
      var iInd = noms.length === 10 ? 5 + ind : (noms.length === 8 ? 5 : -1);
      var lignes = [], faits = 0;
      var iQual = noms.length > 4 ? 4 : -1;
      var iDer = noms.length - 2;
      // Valeurs sur 10 (qualite, dernier resultat, acquis) : « /10 » ajoute ; cumul et reussite : pourcentage de WIMS.
      var sur10 = function (c) { return c === iQual || c === iDer || (noms.length === 10 ? c === 7 : (c === iInd && ind === 2)); };
      var valeur = function (c, cel) { var s = propre(cel.textContent); return sur10(c) && !isNaN(nombre(s)) ? s + '/10' : s.replace(/\s*%$/, ' %'); };
      Array.prototype.forEach.call(t.querySelectorAll('tbody > tr'), function (tr) {
        var td = Array.prototype.slice.call(tr.cells);
        if (td.length < 2) return;
        var fait = td.length === noms.length && iQual >= 0 && !isNaN(nombre(td[iQual].textContent)) && propre(td[iQual].textContent) !== '--';
        var qual = fait ? nombre(td[iQual].textContent) : NaN;
        if (fait) faits++;
        // Valeur et couleur de la ligne : indicateur (pourcentage ramene sur 10 pour la couleur), sinon qualite.
        var iVal = iInd >= 0 ? iInd : iQual;
        var v = fait ? nombre(td[iVal].textContent) : NaN;
        var note10 = Math.ceil(iVal === iInd && ind !== 2 ? v / 10 : v), niv = niveau(note10);
        var infos = [];
        var essais = null, phraseEssais = '';
        if (fait) {
          // Indicateur d'abord, puis qualite, puis le reste (enseignant : les deux autres indicateurs ; dernier resultat).
          var ordre = [];
          if (iInd >= 0) ordre.push(iInd);
          ordre.push(iQual);
          for (var c0 = 5; c0 < td.length; c0++) if (c0 !== iInd) ordre.push(c0);
          ordre.forEach(function (c) {
            var cel = td[c];
            if (!noms[c] || !cel) return;
            var tt = cel.querySelector('.wims_tooltip');
            if (!tt) { infos.push(noms[c] + ' : ' + valeur(c, cel)); return; }
            // Essais : « 2 + 0 » ou « (2 + 0) | 5 » de WIMS (notes, abandonnes, plafond de l'enseignant), dits en clair.
            var brut = propre(tt.firstChild.textContent);
            var me = /(\d+)\s*\+\s*(\d+)\s*\)?\s*(?:\|\s*(\d+))?/.exec(brut);
            if (me) {
              var nN = +me[1], nA = +me[2], morceaux = [];
              morceaux.push(nN ? pluriel(nN, texte('essai-note', '%1 scored try'), texte('essais-notes', '%1 scored tries')) : texte('essai-zero', 'no scored try'));
              morceaux.push(nA ? pluriel(nA, texte('abandon', '%1 left unfinished'), texte('abandons', '%1 left unfinished')) : texte('abandon-zero', 'none left unfinished'));
              if (me[3]) morceaux.push(texte('essais-max', 'at most %1 counted').replace('%1', me[3]));
              phraseEssais = morceaux.join(POINT);
            } else phraseEssais = noms[c] + ' : ' + brut;
            var graines = tt.querySelectorAll('.wims_seed_item');
            if (graines.length) {
              essais = el('span', 'nova-nd-essais');
              essais.setAttribute('aria-hidden', 'true');
              var liste = Array.prototype.slice.call(graines);
              if (liste.length > 20) { essais.appendChild(el('span', 'nova-nd-plus', String.fromCharCode(8230))); liste = liste.slice(-20); }
              liste.forEach(function (g) {
                var v = parseFloat(g.getAttribute('title'));
                var c2 = el('i', 'nova-nd-n-' + (isNaN(v) ? 'np' : niveau(Math.round(v))));
                c2.title = g.getAttribute('title') || '';
                noteMarquee(c2, isNaN(v) ? NaN : Math.round(v));
                essais.appendChild(c2);
              });
            }
          });
        }
        lignes.push({ td: td, fait: fait, qual: qual, iVal: iVal, niv: niv, note10: note10, infos: infos, essais: essais, phraseEssais: phraseEssais });
      });
      var pNote = bloc1.querySelector('.nova-nd-pastille');
      if (pNote && lignes.length && !faits) pNote.classList.add('nova-nd-vide');   // rien de commencé : grise (maquette A)
      var seg = el('div', 'nova-nd-segments');
      seg.setAttribute('aria-hidden', 'true');
      lignes.forEach(function (l) { seg.appendChild(noteMarquee(el('i', 'nova-nd-n-' + l.niv), l.note10)); });
      if (lignes.length) resume.appendChild(seg);
      var bas = indicateurs.slice();
      if (lignes.length) bas.push(faits ? pluriel(faits, texte('commence', '%1 of %2 exercises started'), texte('commences', '%1 of %2 exercises started'), lignes.length) : texte('pas-commence', 'Not started yet'));
      resume.appendChild(el('div', 'nova-nd-petit', bas.join(POINT)));
      carte.appendChild(resume);
      lignes.forEach(function (l) {
        var tete = el(l.fait ? 'summary' : 'div', 'nova-nd-ligne' + (l.fait ? '' : ' nova-nd-pas-fait'));
        tete.appendChild(el('span', 'nova-nd-num', propre(l.td[0].textContent)));
        tete.appendChild(el('span', 'nova-nd-nom', propre(l.td[1].textContent)));
        var q = noteMarquee(el('span', 'nova-nd-qualite nova-nd-n-' + l.niv, l.fait ? valeur(l.iVal, l.td[l.iVal]) : TIRET), l.note10);
        if (noms[l.iVal]) q.title = l.fait ? noms[l.iVal] : texte('pas-fait', 'Not done yet');
        tete.appendChild(q);
        if (!l.fait) { carte.appendChild(tete); return; }
        var ex = el('details', 'nova-nd-rang');
        ex.appendChild(tete);
        var d = el('div', 'nova-nd-rang-detail');
        d.appendChild(el('div', '', l.infos.join(POINT)));
        if (l.phraseEssais || l.essais) {
          var l2 = el('div', '', l.phraseEssais);
          if (l.essais) l2.appendChild(l.essais);
          d.appendChild(l2);
        }
        var fixes = [];
        [2, 3].forEach(function (c) { if (l.td[c] && noms[c]) fixes.push(noms[c] + ' : ' + propre(l.td[c].textContent)); });
        if (fixes.length) d.appendChild(el('div', '', fixes.join(POINT)));
        ex.appendChild(d);
        carte.appendChild(ex);
      });
      // Pied : infos de gauche de WIMS (état, poids, formule, min/moy/max), aide, lien.
      var pied = el('div', 'nova-nd-pied');
      var piedTexte = el('span', 'nova-nd-pied-texte');
      // Infos de la feuille (état, poids de la feuille, formule, min/moy/max), précédées de « Chapitre 1 : » : le poids
      // de la feuille ne se confond pas avec celui des exercices.
      var infosF = [];
      if (gauche) Array.prototype.forEach.call(gauche.querySelectorAll('li'), function (li) { var s2 = propre(li.textContent); if (s2) infosF.push(s2.replace(/\s*:\s*/, ' : ')); });
      if (infosF.length) piedTexte.appendChild(el('span', '', (coupe ? coupe[1] + ' : ' : '') + infosF.join(POINT)));
      if (piedTexte.firstChild) pied.appendChild(piedTexte);
      var actions = el('span', 'nova-nd-actions');
      if (aide) actions.appendChild(aide);
      if (lien) { lien.className = (lien.className + ' nova-nd-lien').trim(); lien.textContent = texte('ouvrir', 'Open the worksheet'); actions.appendChild(lien); }
      if (actions.firstChild) pied.appendChild(actions);
      if (pied.firstChild) carte.appendChild(pied);
      if (!section) {
        section = el('section', 'nova-nd');
        section.appendChild(el('h2', 'nova-nd-titre-sec', texte('feuilles', 'Worksheets')));
        cacher(t, section);
      } else {
        var blocT = t.closest('.table-scroll, .wims_scrollable') || t;
        blocT.hidden = true;
        t.setAttribute('data-nova-detail', '');
        sansSauts(blocT);
      }
      section.appendChild(carte);
    });
    // Feuille visée par l'adresse (#sheetN) : ouverte.
    var h = /^#sheet(\d+)$/.exec(location.hash);
    var cible = h && document.getElementById('nova-sheet' + h[1]);
    if (cible) { cible.open = true; cible.scrollIntoView(); }
  }

  /* Feuille vue par l'élève, progression d'abord (audit D2, 2026-11-14, utilisateur, maquette B) : en tête, une carte
   * « n exercices réussis sur N » (segments colorés par l'état, etatExercice), la validité de la feuille (texte de WIMS) et
   * « Mode entraînement », interrupteur à la place de « Suspendre l'enregistrement » / « Réactiver » (mêmes liens) ;
   * par exercice, un état (Réussi, avec étoile si brillant ; En cours, À faire), une barre de points de la couleur de
   * l'état et « x / R points », la qualité en petit.
   * Scores de WIMS (adm/sheet/class.phtml) : « Qualité: m/10 », puis « Réussite: p% » (ou meilleure réussite, ou
   * niveau /10 selon la sévérité de la feuille), « Points requis:R », éventuellement « Essais: a/b » ; lus par la forme
   * des valeurs, pas par les libellés (toutes langues). Réglage « Feuilles et examens en liste » (feuilleExercices) ;
   * sous-titre « Feuille n » : réglage « textes ». Sans textes (#nova-feuille-textes, élève seulement) : étiquettes. */
  function feuilleProgression() {
    var tx = document.getElementById('nova-feuille-textes');
    var liste = document.querySelector('.wimsbody ol.wims_sheet_list');
    var racine = document.documentElement;
    if (!tx || !liste) { racine.classList.add('nova-feuille-prete'); return false; }
    var t = function (k, a, b) { return (tx.getAttribute('data-' + k) || '').replace('%1', a == null ? '' : a).replace('%2', b == null ? '' : b); };
    var el = function (tag, classe, texte) { var e = document.createElement(tag); if (classe) e.className = classe; if (texte != null) e.textContent = texte; return e; };
    var num = function (v) { return parseFloat(String(v).replace(',', '.')); };
    try {
      // Sous-titre « Feuille d'exercices No1 » : « Feuille 1 ».
      var st = document.querySelector('#wims_modu_title1 > h2.wims_subtitle');
      var mn = st && /(\d+)\D*$/.exec(st.textContent);
      if (mn && !standard('textes') && t('feuille', mn[1])) st.textContent = t('feuille', mn[1]);

      var exos = [];
      Array.prototype.forEach.call(liste.querySelectorAll(':scope > li.wims_exo_item'), function (li) {
        var bloc = li.querySelector('.wims_sheet_score');
        if (!bloc || li.classList.contains('nova-exo-b')) return;
        var texte = bloc.textContent.replace(/\s+/g, ' ').trim(), re = /([^:\d][^:]*?)\s*:\s*([\d.,]+(?:\s*\/\s*[\d.,]+)?\s*%?)/g, m, jetons = [];
        while ((m = re.exec(texte))) jetons.push({ lib: m[1].trim(), val: m[2].replace(/\s+/g, '') });
        if (!jetons.length || !/\//.test(jetons[0].val)) return;
        var e = { li: li, qualite: num(jetons[0].val), libQualite: jetons[0].lib, valQualite: jetons[0].val, p: null, pourcent: false, requis: null, autres: [] };
        jetons.slice(1).forEach(function (j) {
          if (e.p === null && /%$/.test(j.val)) { e.p = num(j.val); e.pourcent = true; }
          else if (e.p === null && /\/10$/.test(j.val) && e.requis === null) { e.p = num(j.val) * 10; e.prog = j; }
          else if (e.requis === null && /^[\d.,]+$/.test(j.val)) e.requis = num(j.val);
          else e.autres.push(j);
        });
        if (e.p === null || isNaN(e.p)) return;
        var essais = Array.prototype.some.call(li.querySelectorAll('.wims_seed_item'), function (x) { return /^\d/.test(x.getAttribute('title') || ''); });
        e.etat = etatExercice(e.p, e.qualite, e.p > 0 || e.qualite > 0 || essais);
        exos.push(e);
      });
      if (!exos.length) return false;

      exos.forEach(function (e) {
        var li = e.li, bloc = li.querySelector('.wims_sheet_score');
        li.classList.add('nova-exo-b');
        // Brillamment reussi : etiquette « Reussi » precedee d'une etoile (CSS), nom complet en info-bulle.
        var etat = el('span', 'nova-etat-exo nova-etat-' + (e.etat === 'brillant' ? 'reussi nova-etat-brillant' : e.etat), t('etat-' + (e.etat === 'brillant' ? 'reussi' : e.etat)));
        if (e.etat === 'brillant' && t('etat-brillant')) etat.title = t('etat-brillant');
        li.insertBefore(etat, li.querySelector(':scope > a') ? li.querySelector(':scope > a').nextSibling : li.firstChild);
        var barre = el('div', 'nova-barre-reussite');
        barre.setAttribute('aria-hidden', 'true');
        var plein = el('span');
        plein.style.width = Math.max(0, Math.min(100, e.p)) + '%';
        if (e.etat !== 'faire') barre.setAttribute('data-etat', e.etat);
        barre.appendChild(plein);
        var ligne = el('div', 'nova-exo-chiffres');
        var gauche = e.pourcent && e.requis ? t('points', Math.round(Math.min(100, e.p) * e.requis / 100), e.requis)
          : e.prog ? e.prog.lib + ' ' + e.prog.val : Math.round(e.p) + ' %';
        ligne.appendChild(el('span', 'nova-exo-points', gauche));
        var droite = [e.libQualite.toLowerCase() + ' ' + e.valQualite].concat(e.autres.map(function (j) { return j.lib.toLowerCase() + ' ' + j.val; }));
        ligne.appendChild(el('span', 'nova-exo-qualite', droite.join(' \u00b7 ')));
        bloc.textContent = '';
        bloc.appendChild(barre);
        bloc.appendChild(ligne);
      });

      // Carte d'en-tête : résumé, validité, mode entraînement.
      var corps = document.querySelector('.wimsbody');
      var feuille = liste.closest('.wims_sheet');
      var carte = el('section', 'nova-feuille-etat');
      var n = exos.filter(function (e) { return e.etat === 'reussi' || e.etat === 'brillant'; }).length;
      var tete = el('div', 'nova-feuille-resume');
      tete.appendChild(el('strong', '', t(n > 1 ? 'reussis' : 'reussi', n, exos.length)));
      carte.appendChild(tete);
      var seg = el('div', 'nova-feuille-segments');
      seg.setAttribute('aria-hidden', 'true');
      // Segments colores par l'etat (2026-11-23, utilisateur ; avant : par la qualite), comme la barre de l'accueil.
      // Info-bulle « Exercice n : etat » (2026-11-23, utilisateur : l'etoile doit se comprendre au survol).
      exos.forEach(function (e, k) {
        var i = el('i', 'nova-seg-' + e.etat), nom = t('etat-' + e.etat);
        if (nom && t('exercice')) i.title = t('exercice', k + 1, nom);   // rang = numero de la carte (liste ol)
        seg.appendChild(i);
      });
      carte.appendChild(seg);
      var validite = corps.querySelector(':scope > p#name_student1');
      if (validite) { validite.classList.add('nova-feuille-validite'); carte.appendChild(validite); }
      var lien = corps.querySelector(':scope > a.wims_button:is([href*="job=suspend"], [href*="job=reopen"])');
      if (lien) {
        var actif = /job=reopen/.test(lien.getAttribute('href'));
        // Texte de WIMS juste avant le lien (« L'enregistrement des notes est ouvert. » ou « … suspendu ») : remplacé.
        var avant = lien.previousSibling;
        while (avant && avant.nodeType === 3 && !avant.nodeValue.trim()) avant = avant.previousSibling;
        if (avant && avant.nodeType === 3) avant.remove();
        var mode = el('a', 'nova-entrainement');
        mode.href = lien.href;
        mode.setAttribute('role', 'switch');
        mode.setAttribute('aria-checked', actif ? 'true' : 'false');
        var txt = el('span', 'nova-entrainement-texte');
        txt.appendChild(el('strong', '', t('entrainement')));
        txt.appendChild(el('span', '', t('entrainement-aide')));
        mode.appendChild(txt);
        mode.appendChild(el('span', 'nova-interrupteur'));
        mode.title = lien.textContent.trim();
        carte.appendChild(mode);
        lien.remove();
      }
      (feuille || liste).parentNode.insertBefore(carte, feuille || liste);
      return true;
    } finally {
      racine.classList.add('nova-feuille-prete');
    }
  }

  /* Travail individualisé, page de l'élève (moteur ti/moteur-ti.src version 2, maquette C « parcours », 2026-11-18,
   * utilisateur) : chaque étape est un <details> ; son action (.nova-ti-detail) est placée par ti.css dans un bandeau
   * sous le parcours, en position absolue. Ici : la place du bandeau ouvert (--nova-ti-reserve, sinon 76 px de ti.css)
   * et une seule étape ouverte par parcours, pour les navigateurs qui ignorent l'attribut name de <details>.
   * Sans JavaScript, la page reste utilisable (place fixe). */
  function tiParcours() {
    if (!TI_ACTIF) return;
    var parcours = document.querySelectorAll('.nova-ti .nova-ti-parcours');
    if (!parcours.length) return;
    var reserver = function (pc) {
      var d = pc.querySelector(':scope > .nova-ti-pas > details[open] > .nova-ti-detail');
      if (d) pc.style.setProperty('--nova-ti-reserve', (d.offsetHeight + 14) + 'px');
      else pc.style.removeProperty('--nova-ti-reserve');
    };
    Array.prototype.forEach.call(parcours, function (pc) {
      pc.addEventListener('toggle', function (ev) {
        var d = ev.target;
        if (d.open) Array.prototype.forEach.call(pc.querySelectorAll(':scope > .nova-ti-pas > details[open]'), function (x) { if (x !== d) x.open = false; });
        reserver(pc);
      }, true);
      reserver(pc);
    });
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(function () { Array.prototype.forEach.call(parcours, reserver); });
      Array.prototype.forEach.call(parcours, function (pc) { ro.observe(pc.parentNode); });
    }
  }

  /* Date limite d'une sequence (2026-11-27, utilisateur, maquette C) : fin d'affichage programmee de la sequence
   * (.S<n> de la classe, lue par user.phtml via adm/class/checkuserscorecondition, #nova-echeances data-fins
   * "n:AAAAMMJJhhmm"). Titre : « (a faire jusqu'au mardi 8 dec.) », heure ajoutee si ce n'est pas 23 h 59.
   * Pastille sur les cartes de feuille et d'examen SANS note de cette sequence : bleu d'information plus de 3 jours
   * restants, orange de 3 a 2 jours, rouge le dernier jour. Reglage « Feuilles et examens en liste » : rien. */
  function echeancesSequences() {
    if (standard('listes')) return;
    var src = document.getElementById('nova-echeances');
    if (!src) return;
    var t = function (k, d) { return src.getAttribute('data-' + k) || d; };
    var langue = racineLangue();
    var aujourdHui = new Date(); aujourdHui.setHours(0, 0, 0, 0);
    (src.getAttribute('data-fins') || '').trim().split(/\s+/).forEach(function (paire) {
      var m = /^(\d+):(\d{4})(\d\d)(\d\d)(\d\d)?(\d\d)?$/.exec(paire);
      if (!m) return;
      var bloc = document.getElementById('wims_seq_' + m[1]);
      if (!bloc || bloc.hasAttribute('data-nova-echeance')) return;
      bloc.setAttribute('data-nova-echeance', '');
      var jour = new Date(+m[2], +m[3] - 1, +m[4]);
      var h = m[5] === undefined ? 23 : +m[5], mn = m[6] === undefined ? 59 : +m[6];
      var heure = (h === 23 && mn === 59) ? '' : (mn ? t('hm', '%1:%2').replace('%2', (mn < 10 ? '0' : '') + mn) : t('h', '%1:00')).replace('%1', String(h));
      var longue, courte;
      try {
        longue = jour.toLocaleDateString(langue, { weekday: 'long', day: 'numeric', month: 'short' });
        courte = jour.toLocaleDateString(langue, { weekday: 'short', day: 'numeric', month: 'short' });
      } catch (e) { longue = courte = jour.toLocaleDateString(); }
      if (heure) { longue = t('a-heure', '%1, %2').replace('%1', longue).replace('%2', heure); courte = t('a-heure', '%1, %2').replace('%1', courte).replace('%2', heure); }
      var titre = bloc.querySelector('.wims_title_seq .wims_title_item') || bloc.querySelector('.wims_title_seq');
      if (titre && !titre.querySelector('.nova-echeance-titre')) {
        var s = document.createElement('span');
        s.className = 'nova-echeance-titre';
        s.textContent = ' (' + t('titre', 'to do until %1').replace('%1', longue) + ')';
        titre.appendChild(s);
      }
      var restants = Math.round((jour - aujourdHui) / 86400000) + 1;   // jours restants, aujourd'hui compris
      if (restants < 1) return;
      var etat = restants === 1 ? 'dernier' : restants <= 3 ? 'proche' : 'loin';
      var texte = etat === 'dernier' ? (heure ? t('dernier-heure', 'Last day, until %1').replace('%1', heure) : t('dernier', 'Last day!'))
        : etat === 'proche' ? t('reste', '%1 days left').replace('%1', String(restants))
        : t('jusqu', 'Until %1').replace('%1', courte);
      Array.prototype.forEach.call(bloc.querySelectorAll('li.wims_exam_item, li.wims_sheet_item'), function (li) {
        if (li.querySelector(':scope > .nova-echeance, :scope > div.nova-note-examen, :scope > div.wims_user_info .wims_sheet_score')) return;
        var d = document.createElement('div'), p = document.createElement('span');
        d.className = 'nova-echeance nova-echeance-' + etat;
        p.textContent = texte;
        p.title = t('titre', 'to do until %1').replace('%1', longue);
        d.appendChild(p);
        li.appendChild(d);
      });
    });
  }

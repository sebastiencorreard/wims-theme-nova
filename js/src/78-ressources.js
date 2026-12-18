
  /* ===== js/src/78-ressources.js : feuilles et examens (DM noté, « Désactiver quand même », fiche d'une ressource, éditeurs, pastilles d'état, numéros, confirmations) ===== */
  /* « Créer le DM noté » (demande de l'utilisateur, 2026-11-08 ; DM WIMS = examen d'entraînement + examen noté au même
   * contenu, cf. badge Échauffement). Accueil de l'enseignant (#TABLE_supervisor_exam) : bouton dans la colonne Action
   * d'un examen dont le titre porte un mot de --nova-echauffement-entrainement, s'il n'existe pas d'examen au même titre
   * avec un mot de --nova-echauffement-note. Le clic lit la description du dernier DM noté (dernier examen « noté » dont
   * un entraînement porte le même titre : fiche de l'examen, textarea desc), puis ouvre la duplication de WIMS
   * (adm/class/exam, job=duplicate : copie « En préparation », sa fiche ouverte). Nova y remplit titre (mot
   * d'entraînement remplacé par celui du dernier DM noté, sinon « noté »), description (celle du dernier DM noté, sinon
   * celle de l'entraînement, mot remplacé), sessions (--nova-dm-note-essais, 3), et enregistre. La copie reste en
   * préparation (choix de l'utilisateur). Plan gardé en sessionStorage (nova-dm-note) deux minutes. */
  /* « Désactiver quand même » (demande de l'utilisateur, 2026-11-08) : page où WIMS refuse de désactiver un examen ou
   * une feuille partagés avec d'autres classes, si la classe l'a permis (--nova-desactivation-forcee). header.phtml pose
   * #nova-forcer quand seuls le partage (ou, pour une feuille, son usage dans un examen) bloquent ; bouton sous
   * le message de WIMS, alerte (conséquences) dans un <dialog class="nova-dialogue">, puis l'accueil fait la
   * désactivation (nova_desactiver=exam:N ou sheet:N, _procs/desactiver.sh) et affiche le résultat (#nova-propage). */
  /* Contenu de l'avertissement « Désactiver quand même » (risques, sauvegarde de la classe cochée par défaut, étapes,
   * échec), mis dans le dialogue d. f : élément aux attributs data-… de _widgets/desactiver.phtml (#nova-forcer, de la
   * page ou d'une page lue en arrière-plan). retour : page ouverte après la désactivation (défaut : celle de la ressource).
   * Utilisé par forcerDesactivation (page de refus de WIMS) et confirmationsRessources (fenêtre, 2026-11-12). */
  function remplirForcer(f, d, n, retour) {
    var ul = document.createElement('ul');
    var points = (f.getAttribute('data-points') || '').split('|');
    // Feuille dont des exercices sont dans un examen (contourné aussi, 2026-11-08) : un point de plus, en deuxième.
    if (/examen/.test(f.getAttribute('data-examen') || '') && f.getAttribute('data-point-examen')) points.splice(1, 0, f.getAttribute('data-point-examen'));
    // Examen déjà commencé par des élèves (contourné depuis le 2026-11-12, utilisateur) : un point de plus s'il manque.
    var pointCommence = f.getAttribute('data-point-commence') || '';
    if (/commence/.test(f.getAttribute('data-examen') || '') && pointCommence && points.join('|').indexOf(pointCommence) < 0) points.splice(1, 0, pointCommence);
    points.forEach(function (t) {
      if (!t.trim()) return;
      var li = document.createElement('li');
      li.textContent = t.trim();
      ul.appendChild(li);
    });
    d.appendChild(ul);
    var actions = document.createElement('div');
    // Annuler incité (2026-11-19, utilisateur) : bouton plein à droite, choisi ; désactiver = lien rouge à gauche.
    actions.className = 'wimscenter nova-forcer-actions';
    var annuler = document.createElement('button');
    annuler.type = 'button';
    annuler.className = 'wims_button nova-forcer-annuler';
    annuler.textContent = f.getAttribute('data-annuler') || 'Cancel';
    var ok = document.createElement('a');
    ok.className = 'nova-forcer-ok';
    ok.setAttribute('role', 'button');
    ok.href = lienAccueil('&nova_desactiver=' + f.getAttribute('data-type') + ':' + n);
    // Sans passer par l'accueil (2026-11-09) : retour à la page de l'examen ou de la feuille, avec le message.
    var desactiver = function () {
      var t = f.getAttribute('data-type');
      actionAccueil('&nova_desactiver=' + t + ':' + n, retour || lienSession('&cmd=new&module=adm%2Fclass%2F' + t + '&' + t + '=' + n));
    };
    // Sauvegarde de la classe avant de désactiver (2026-11-10, utilisateur, maquette ; case cochée par défaut) : la
    // sauvegarde complète de WIMS (adm/class/config, job=arch, job2=download, selection=all), .zip, sinon .tgz (serveur
    // sans la commande « zip » : WIMS répond « l'archivage n'a pas abouti », vu sur le banc). Libellé sans extension
    // (2026-11-12, utilisateur : « annonce un .zip, c'est un .tgz qui arrive ») ; l'étape 2 donne le nom du fichier. Deux requêtes (l'entrée dans le module ignore job=…), 1,5 s d'écart,
    // puis le fichier (lien getfile de la page) récupéré et enregistré par le navigateur. Échec : rien n'est désactivé.
    // Sauvegarde OBLIGATOIRE (2026-11-19, utilisateur : « oblige à télécharger la classe dans tous les cas ») : plus de case à
    // cocher ni de « Désactiver sans sauvegarde » après un échec ; seulement « Réessayer ».
    var caseSauver = document.createElement('div');
    caseSauver.className = 'nova-forcer-sauver nova-forcer-sauver-fixe';
    var libSauver = document.createElement('span');
    var gras = document.createElement('b');
    gras.textContent = f.getAttribute('data-sauver') || 'Download a backup of the class first';
    libSauver.appendChild(gras);
    if (f.getAttribute('data-sauver-aide')) {
      var aideSauver = document.createElement('span');
      aideSauver.className = 'nova-forcer-sauver-aide';
      aideSauver.textContent = f.getAttribute('data-sauver-aide');
      libSauver.appendChild(aideSauver);
    }
    caseSauver.appendChild(libSauver);
    d.appendChild(caseSauver);
    var libelleOk = function () { ok.textContent = f.getAttribute('data-ok-sauver') || 'Back up, then deactivate'; };
    var suivi = document.createElement('ol');
    suivi.className = 'nova-forcer-etapes';
    suivi.hidden = true;
    var etapes = ['etape1', 'etape2', 'etape3'].map(function (k) {
      var li = document.createElement('li');
      li.textContent = (f.getAttribute('data-' + k) || '').replace(/\s*:?\s*%1/, '');
      suivi.appendChild(li);
      return li;
    });
    d.appendChild(suivi);
    var etape = function (i) { etapes.forEach(function (li, j) { li.className = j < i ? 'fait' : j === i ? 'encours' : ''; }); };
    var pause = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    var sauvegarder = function () {
      var essayer = function (formats) {
        if (!formats.length) return Promise.reject(new Error('archive'));
        return fetch(lienSession('&cmd=reply&job=arch&job2=download&selection=all&format=' + formats[0]), { credentials: 'same-origin' })
          .then(function (r) { return r.text(); })
          .then(function (html) {
            var a = new DOMParser().parseFromString(html, 'text/html').querySelector('.wimsbody a[href*="getfile/"]');
            if (!a) return pause(1500).then(function () { return essayer(formats.slice(1)); });
            return a.getAttribute('href');
          });
      };
      return fetch(lienSession('&cmd=new&module=adm%2Fclass%2Fconfig'), { credentials: 'same-origin' })
        .then(function () { return pause(1500); })
        .then(function () { return essayer(['zip', 'tgz']); })
        .then(function (href) {
          var nom = decodeURIComponent((/getfile\/([^?]+)/.exec(href) || [])[1] || 'classe.zip');
          etapes[1].textContent = (f.getAttribute('data-etape2') || '%1').replace('%1', nom);
          etape(1);
          return pause(1500).then(function () { return fetch(href, { credentials: 'same-origin' }); }).then(function (r) {
            if (!r.ok) throw new Error('fichier');
            return r.blob();
          }).then(function (blob) {
            if (!blob.size) throw new Error('vide');
            var lien = document.createElement('a');
            lien.href = URL.createObjectURL(blob);
            lien.download = nom.replace(/~/g, '-');
            document.body.appendChild(lien);
            lien.click();
            setTimeout(function () { URL.revokeObjectURL(lien.href); lien.remove(); }, 60000);
          });
        });
    };
    var echec = document.createElement('p');
    echec.className = 'nova-forcer-echec';
    echec.hidden = true;
    echec.setAttribute('role', 'alert');
    echec.textContent = f.getAttribute('data-echec') || 'The backup failed: nothing was deactivated.';
    d.appendChild(echec);
    ok.addEventListener('click', function (e) {
      e.preventDefault();
      if (ok.getAttribute('aria-disabled') === 'true') return;
      ok.setAttribute('aria-disabled', 'true');
      ok.classList.add('disabled');
      if (!window.fetch || !window.Promise) { echec.hidden = false; return; }
      ul.hidden = true; caseSauver.hidden = true; echec.hidden = true;
      annuler.disabled = true;
      suivi.hidden = false;
      libelleOk();
      etape(0);
      sauvegarder().then(function () { etape(2); return pause(1500); }).then(desactiver).catch(function () {
        etapes[0].className = 'echec';
        echec.hidden = false;
        ok.textContent = f.getAttribute('data-reessayer') || 'Try again';
        annuler.disabled = false;
        ok.removeAttribute('aria-disabled');
        ok.classList.remove('disabled');
      });
    });
    libelleOk();
    actions.appendChild(ok);
    actions.appendChild(annuler);
    d.appendChild(actions);
    return { annuler: annuler, ok: ok };
  }

  function forcerDesactivation() {
    var f = document.getElementById('nova-forcer');
    var corps = document.querySelector('.wimsbody');
    if (!f || !corps || document.querySelector('.nova-forcer-bouton') || typeof document.createElement('dialog').showModal !== 'function') return;
    // Seulement si la classe l'a permis (page Apparence, --nova-desactivation-forcee: oui ; 2026-11-08, utilisateur), depuis
    // moins de 24 h (--nova-desactivation-forcee-fin ; 2026-11-27, utilisateur).
    var rs = racineStyle();
    if (!desactivationForceeActive(rs.getPropertyValue('--nova-desactivation-forcee'), rs.getPropertyValue('--nova-desactivation-forcee-fin'))) return;
    var placer = function (el) {
      var msg = corps.querySelector('.wims_msg, .oef_error, .wims_warning:not(.wims_button)');
      if (msg) msg.parentNode.insertBefore(el, msg.nextSibling);
      else corps.insertBefore(el, corps.firstChild);
    };
    // Refus de Nova aussi (examen déjà commencé) : dit, plutôt que rien (2026-11-08).
    if (f.getAttribute('data-refus')) {
      var r = document.createElement('p');
      r.className = 'nova-forcer-ligne nova-forcer-refus';
      r.textContent = f.getAttribute('data-refus');
      placer(r);
      return;
    }
    var n = f.getAttribute('data-n');
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'nova-forcer-lien nova-forcer-bouton';
    b.textContent = f.getAttribute('data-bouton') || 'Deactivate anyway...';
    var d = document.createElement('dialog');
    d.className = 'nova-dialogue nova-forcer';
    var h = document.createElement('h1');
    h.id = 'nova-forcer-titre';
    h.textContent = (f.getAttribute('data-titre') || 'Deactivate %1 despite sharing?').replace('%1', n);
    d.setAttribute('aria-labelledby', h.id);
    d.appendChild(h);
    var fait = remplirForcer(f, d, n, null);
    var annuler = fait.annuler;
    document.body.appendChild(d);
    annuler.addEventListener('click', function () { d.close(); });
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    b.addEventListener('click', function () { d.showModal(); annuler.focus(); });
    var p = document.createElement('p');
    p.className = 'nova-forcer-ligne';
    p.appendChild(b);
    placer(p);
  }

  function dmNote() {
    var textes = document.getElementById('nova-textes');
    var texte = function (cle, defaut) { return (textes && textes.getAttribute('data-texte-' + cle)) || defaut; };
    var lireSS = function (k) { try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch (e) { return null; } };
    var ecrireSS = function (k, v) { try { if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
    var plat = function (t) { return (t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); };
    // Réglages lus seulement sur la page des examens (audit B2, 2026-11-13) : getComputedStyle force un recalcul de la page.
    var cs = null;
    var mots = function (v, defaut) { cs = cs || racineStyle(); return (texteCss(cs.getPropertyValue(v)) || defaut).split(',').map(plat).filter(Boolean); };
    var motsT, motsN, motsD;
    var estDM = function (titre) {
      var p = ' ' + plat(titre) + ' ';
      return motsD.some(function (d) { return new RegExp(' ' + d + '[0-9]* ').test(p); });
    };
    // Mot du titre (tel qu'écrit) qui appartient à la liste, et reste du titre (plat) sans lui.
    var role = function (titre, liste) {
      var mot = null;
      (titre.match(/[\p{L}\p{N}]+/gu) || []).some(function (m) { if (liste.indexOf(plat(m)) >= 0) { mot = m; return true; } return false; });
      if (!mot) return null;
      var reste = (' ' + plat(titre) + ' ').replace(' ' + plat(mot) + ' ', ' ').trim();
      return { mot: mot, reste: reste };
    };
    var remplacer = function (t, mot, par) {
      return t.replace(/[\p{L}\p{N}]+/gu, function (m) { return plat(m) === plat(mot) ? par : m; });
    };

    // 3. Page qui suit l'enregistrement : message.
    var fait = lireSS('nova-dm-note-fait');
    if (fait && Date.now() - fait.quand < 120000) {
      ecrireSS('nova-dm-note-fait', null);
      var corps = document.querySelector('.wimsbody');
      if (corps) {
        var msg = document.createElement('p');
        msg.className = 'wims_msg success nova-dm-note-fait';
        msg.setAttribute('role', 'status');
        msg.textContent = texte('dm-note-fait', 'Graded homework created: \u00ab %1 \u00bb. It stays in preparation: check it, then activate it.').replace('%1', fait.titre);
        var h = corps.querySelector('h1');
        if (h) h.parentNode.insertBefore(msg, h.nextSibling); else corps.insertBefore(msg, corps.firstChild);
      }
    }

    // 2. Fiche de la copie (adm/class/exam après job=duplicate) : remplir et enregistrer.
    var plan = lireSS('nova-dm-note');
    var titreChamp = document.querySelector('.wimsbody form input[name="title"]');
    if (plan && titreChamp) {
      ecrireSS('nova-dm-note', null);
      var form = titreChamp.form;
      var essais = form.querySelector('input[name="tries"]');
      var desc = form.querySelector('textarea[name="desc"]');
      var enregistrer = form.querySelector('input[type="submit"][name="save"]');
      // Garde-fous : plan récent, copie en préparation (sessions modifiables), titre encore celui de l'entraînement.
      // Titre de la copie : celui de l'entrainement, suivi de « (duplique) » depuis le 2026-12-18 (_widgets/dupliquer.phtml,
      // titre coupe a 80 caracteres) : comparer le debut.
      var tv = titreChamp.value.trim(), ts = plan.source.trim();
      var memeTitre = tv === ts || (ts && tv.indexOf(ts.slice(0, Math.min(ts.length, 60))) === 0);
      if (Date.now() - plan.quand > 120000 || !essais || essais.readOnly || !enregistrer || !memeTitre) return;
      titreChamp.value = plan.titre;
      essais.value = plan.essais;
      var description = plan.desc !== null ? plan.desc : (desc ? remplacer(desc.value, plan.motT, plan.motN) : null);
      var envoyer = function () {
        if (desc && description !== null) {
          desc.value = description;
          var ed = window.tinymce && window.tinymce.get && window.tinymce.get(desc.id);
          if (ed) ed.setContent(description);
        }
        ecrireSS('nova-dm-note-fait', { titre: plan.titre, quand: Date.now() });
        if (form.requestSubmit) form.requestSubmit(enregistrer); else enregistrer.click();
      };
      // L'éditeur de WIMS (TinyMCE) recopie son contenu dans le textarea à l'envoi : attendre qu'il soit prêt (3 s au plus).
      var n = 0;
      var attendre = function () {
        var ed = desc && window.tinymce && window.tinymce.get && window.tinymce.get(desc.id);
        if ((ed && ed.initialized) || !window.tinymce || ++n > 30) envoyer(); else setTimeout(attendre, 100);
      };
      if (document.readyState === 'complete') attendre(); else window.addEventListener('load', attendre);
      return;
    }

    // 1. Accueil de l'enseignant : boutons.
    var table = document.getElementById('TABLE_supervisor_exam');
    if (!table || table.querySelector('.nova-dm-note')) return;
    motsT = mots('--nova-echauffement-entrainement', 'entrainement');
    motsN = mots('--nova-echauffement-note', 'not\u00e9, test');
    // Mot-clé de DM WIMS obligatoire (2026-11-08, utilisateur : « DMWIMS » ou « DM », éventuellement suivi d'un numéro).
    motsD = mots('--nova-dm-mots', 'DMWIMS, DM');
    var examens = [];
    Array.prototype.forEach.call(table.querySelectorAll('tbody tr'), function (tr) {
      var a = tr.querySelector('a[href*="module=adm%2Fclass%2Fexam"][href*="exam="]:not([href*="job="])');
      var m = a && /[?&+]exam=(\d+)/.exec(a.getAttribute('href'));
      if (!m) return;
      var titre = a.textContent.replace(/\s+/g, ' ').trim();
      var dm = estDM(titre);
      examens.push({ n: +m[1], titre: titre, lien: a.href, action: tr.lastElementChild, t: dm ? role(titre, motsT) : null, note: dm ? role(titre, motsN) : null });
    });
    var restesT = {}, restesN = {};
    examens.forEach(function (e) { if (e.t) restesT[e.t.reste] = true; else if (e.note) restesN[e.note.reste] = true; });
    // Dernier DM noté : le plus grand numéro parmi les « notés » qui ont leur entraînement.
    var modele = examens.filter(function (e) { return !e.t && e.note && restesT[e.note.reste]; }).sort(function (x, y) { return y.n - x.n; })[0] || null;
    examens.forEach(function (e) {
      if (!e.t || restesN[e.t.reste] || !e.action) return;
      var b = document.createElement('a');
      // À côté de la pastille d'état (etatsRessources, colonne Action fusionnée) : même bouton que « Modifier ».
      var cellule = e.action.querySelector('.nova-etat-cellule');
      b.className = cellule ? 'nova-etat-modifier nova-dm-note' : 'wims_button nova-dm-note';
      b.setAttribute('role', 'button');
      var libelleDM = document.createElement('span');
      libelleDM.textContent = texte('dm-note', 'Graded homework');
      if (cellule) {
        var icoDM = document.createElement('span');
        icoDM.className = 'nova-etat-ico';
        icoDM.setAttribute('aria-hidden', 'true');
        icoDM.setAttribute('data-icone', 'copie');
        b.appendChild(icoDM);
      }
      b.appendChild(libelleDM);
      b.title = texte('dm-note-aide', 'Copy of this exam with the same exercises, %1 sessions, kept in preparation').replace('%1', 3);
      b.href = e.lien + '&+cmd=new&+job=duplicate';
      b.addEventListener('click', function (ev) {
        var motN = modele ? modele.note.mot : texte('dm-note-mot', 'graded');
        var essaisN = parseInt(cs.getPropertyValue('--nova-dm-note-essais').replace(/["']/g, ''), 10) || 3;
        var p = { source: e.titre, titre: remplacer(e.titre, e.t.mot, motN), motT: e.t.mot, motN: motN, essais: essaisN, desc: null, quand: Date.now() };
        if (!ecrireSS('nova-dm-note', p)) return;   // sans stockage : la duplication de WIMS seule
        ev.preventDefault();
        b.classList.add('disabled');
        b.setAttribute('aria-disabled', 'true');
        libelleDM.textContent = texte('dm-note-encours', 'Creating\u2026');
        var suite = function () { setTimeout(function () { location.href = b.href; }, 1500); };   // 2 requêtes à < 1 s : la 2e est mal servie
        if (!modele) { suite(); return; }
        fetch(modele.lien, { credentials: 'same-origin' }).then(function (r) { return r.arrayBuffer(); }).then(function (buf) {
          var html = new TextDecoder('windows-1252').decode(buf);
          var d = new DOMParser().parseFromString(html, 'text/html').querySelector('textarea[name="desc"]');
          if (d) { p.desc = d.value; ecrireSS('nova-dm-note', p); }
        }).catch(function () { /* description de l'entraînement */ }).then(suite);
      });
      if (cellule) { cellule.appendChild(b); return; }
      e.action.appendChild(document.createTextNode(' '));
      e.action.appendChild(b);
    });
  }

  /* Page de préparation d'une feuille ou d'un examen (adm/class/sheet, adm/class/exam ; demande de l'utilisateur, 2026-11-12).
   * Statut (maquette 2) : bandeau coloré, icône, nom de l'état (texte de WIMS), phrase qui dit ce que voient les élèves
   * (#nova-fiche-textes, f/e + numéro de l'état = classe wims_status_N), boutons de WIMS déplacés tels quels (liens GET).
   * Réglages (maquette 4) : chaque .field.box qui suit les zones de texte devient une tuile (icône, libellé, « ? » rond,
   * réglage) ; Oui/Non en bascule. Poids, règle de calcul et individualisation derrière « Options avancées » (utilisateur,
   * même jour), état gardé dans le navigateur. Réglage standard « listes ». */
  var FICHE_ICONES = [
    ['expdate', 'calendrier', 1], ['weight', 'balance', 1], ['formulaA', 'calcul', 1], ['indivtechvar', 'engrenage', 1],
    ['exodescshow', 'oeil'], ['prpage', 'fichier'], ['allowtype', 'cadenas'], ['duration', 'chrono'], ['tries', 'repete'],
    // Mode d'affichage d'un examen : reglage de base (2026-12-18, utilisateur), plus dans les options avancees.
    ['cutt', 'ciseaux', 1], ['exammode', 'ecran']
  ];
  function ficheRessource() {
    var tx = document.getElementById('nova-fiche-textes');
    if (!tx || standard('listes')) return;
    var etat = document.querySelector('.wimsbody fieldset.property_fields .field .wims_status');
    var cadre = etat ? etat.closest('fieldset') : document.querySelector('.wimsbody form input[name="job"][value="text"]');
    if (cadre && cadre.tagName !== 'FIELDSET') cadre = cadre.form && cadre.form.querySelector('fieldset.property_fields');
    if (!cadre || cadre.classList.contains('nova-fiche')) return;
    var mod = cadre.form && cadre.form.querySelector('input[name="module"]');
    var type = mod && /exam/.test(mod.value) ? 'e' : 'f';
    cadre.classList.add('nova-fiche');
    if (etat) ficheStatut(etat, tx, type);
    ficheTuiles(cadre, tx);
    ficheEditeurs(cadre, tx);
  }
  function ficheStatut(etat, tx, type) {
    if (document.getElementById('nova-statuts-textes')) { fichePastille(etat, tx, type); return; }
    var champ = etat.closest('.field');
    var m = /wims_status_(\d)/.exec(etat.className);
    var n = m ? m[1] : '0';
    var mot = Array.prototype.filter.call(champ.childNodes, function (c) { return c !== etat && !(c.nodeType === 1 && c.tagName === 'A'); })
      .map(function (c) { return c.textContent; }).join(' ').replace(/\s+/g, ' ').trim();
    var boutons = Array.prototype.slice.call(champ.querySelectorAll('a.wims_button'));
    var bandeau = document.createElement('div');
    bandeau.className = 'nova-statut nova-statut-' + n;
    var ico = document.createElement('span');
    ico.className = 'nova-statut-ico';
    ico.setAttribute('aria-hidden', 'true');
    var texte = document.createElement('span');
    texte.className = 'nova-statut-texte';
    if (mot) { var sr = document.createElement('span'); sr.className = 'nova-cache-visuel'; sr.textContent = mot + ' : '; texte.appendChild(sr); }
    var nom = document.createElement('strong');
    nom.textContent = etat.textContent.replace(/\s+/g, ' ').trim().replace(/\s*\+\s*/g, ' + ');
    texte.appendChild(nom);
    var phrase = tx.getAttribute('data-' + type + n);
    if (phrase) { var p = document.createElement('span'); p.className = 'nova-statut-expl'; p.textContent = phrase; texte.appendChild(p); }
    var actions = document.createElement('span');
    actions.className = 'nova-statut-actions';
    boutons.forEach(function (b) {
      var job = /job=([a-z_]+)/.exec(b.href);
      if (job) b.setAttribute('data-nova-action', job[1] === 'expire' && n !== '1' ? 'montrer' : job[1]);
      actions.appendChild(b);
    });
    etat.hidden = true;
    champ.textContent = '';
    champ.classList.add('nova-statut-champ');
    bandeau.appendChild(ico); bandeau.appendChild(texte); bandeau.appendChild(actions);
    champ.appendChild(bandeau);
    champ.appendChild(etat);
  }
  /* Statut d'un examen ou d'une feuille sur sa page de préparation (2026-11-19, utilisateur : « tranche avec les choix faits
   * ailleurs » ; feuilles alignées sur les examens le même jour) : pastille colorée et son menu, comme sur l'accueil de
   * l'enseignant (etatMenu), au lieu du bandeau ; la phrase qui dit ce que voient les élèves (#nova-fiche-textes) à côté.
   * Feuille active avec condition d'affichage : la précision de WIMS entre parenthèses passe sous la pastille. Menu marqué
   * data-nova-fiche : après une action confirmée, retour à la page de la ressource (confirmationsRessources). */
  function fichePastille(etat, tx, type) {
    var st = document.getElementById('nova-statuts-textes');
    var t = function (c) { return st.getAttribute('data-' + c) || ''; };
    var el = function (tag, classe, texte) { var e = document.createElement(tag); if (classe) e.className = classe; if (texte) e.textContent = texte; return e; };
    var icone = function (nom) { var s = el('span', 'nova-etat-ico'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('data-icone', nom); return s; };
    var champ = etat.closest('.field');
    var m = /wims_status_(\d)/.exec(etat.className), n = m ? +m[1] : 0;
    var mot = Array.prototype.filter.call(champ.childNodes, function (c) { return c !== etat && !(c.nodeType === 1 && c.tagName === 'A'); })
      .map(function (c) { return c.textContent; }).join(' ').replace(/\s+/g, ' ').trim().replace(/\s*:$/, '');
    var liens = Array.prototype.slice.call(champ.querySelectorAll('a.wims_button[href]'));
    var texte = etat.textContent.replace(/\s+/g, ' ').trim();
    if (n === 3) texte = texte.split('+')[0].trim();
    var precision = (/\(([^()]+)\)\s*$/.exec(texte) || [])[1] || '';
    if (precision) texte = texte.slice(0, texte.lastIndexOf('(')).trim();
    texte = texte.charAt(0).toUpperCase() + texte.slice(1);
    var ton = n === 0 ? 'neutre' : (n === 1 ? 'ok' : 'attention');
    var pastille = el('button', 'nova-etat nova-etat-' + ton);
    pastille.appendChild(icone(['crayon', 'coche', 'horloge', 'oeil-barre'][n] || 'crayon'));
    pastille.appendChild(el('span', 'nova-etat-nom', texte));
    var titre = document.querySelector('.wimsbody input#title');
    var menu = etatMenu(pastille, liens, type === 'e' ? 'exam' : 'sheet', n, t, titre ? titre.value : '', menusEtat());
    menu.setAttribute('data-nova-fiche', '');
    etat.hidden = true;
    champ.textContent = '';
    champ.classList.add('nova-statut-champ', 'nova-fiche-etat-champ');
    if (mot) champ.appendChild(el('span', 'nova-fiche-etat-mot', mot));
    var ligne = el('div', 'nova-fiche-etat');
    ligne.appendChild(pastille);
    var phrase = tx.getAttribute('data-' + type + n);
    if (phrase) ligne.appendChild(el('span', 'nova-fiche-etat-expl', phrase));
    champ.appendChild(ligne);
    if (precision) champ.appendChild(el('span', 'nova-fiche-etat-expl', precision.charAt(0).toUpperCase() + precision.slice(1)));
    champ.appendChild(etat);
  }
  function ficheTuiles(cadre, tx) {
    var champs = Array.prototype.filter.call(cadre.children, function (c) {
      return c.classList.contains('field') && !c.classList.contains('nova-statut-champ') && !c.querySelector('textarea, #title, .wims_status');
    });
    if (!champs.length) return;
    var cle = function (c) {
      for (var i = 0; i < FICHE_ICONES.length; i++) {
        var k = FICHE_ICONES[i][0];
        if (c.querySelector('[name="' + k + '"], a[href*="special_parm=' + k + '&"], a[href$="special_parm=' + k + '"]')) return FICHE_ICONES[i];
      }
      return null;
    };
    var grille = document.createElement('div');
    grille.className = 'nova-tuiles';
    cadre.insertBefore(grille, champs[0]);
    var avancees = [], multiples = [];
    champs.forEach(function (c) {
      var k = cle(c);
      c.classList.add('nova-tuile');
      if (k && k[0] === 'allowtype') c.classList.add('nova-tuile-large');
      var tete = document.createElement('div');
      tete.className = 'nova-tuile-tete';
      var ico = document.createElement('span');
      ico.className = 'nova-tuile-ico';
      ico.setAttribute('aria-hidden', 'true');
      if (k) ico.setAttribute('data-icone', k[1]);
      tete.appendChild(ico);
      var libelle = c.querySelector(':scope > label, :scope > strong');
      var aide = c.querySelector(':scope > a.wims_button_help');
      if (libelle) { libelle.classList.add('nova-tuile-nom'); tete.appendChild(libelle); }
      if (aide) {
        // Bouton « Aide » de WIMS garde son texte, comme sur les autres pages (2026-11-25, utilisateur : boutons homogenes).
        aide.classList.add('nova-tuile-aide');
        aide.classList.remove('float_right');
        tete.appendChild(aide);
      }
      // Valeur en texte seul (individualisation, mode d'affichage) : dans un span.
      Array.prototype.slice.call(c.childNodes).forEach(function (n) {
        if (n.nodeType === 3 && n.nodeValue.trim()) {
          var v = document.createElement('span'); v.className = 'nova-tuile-valeur'; v.textContent = n.nodeValue.trim();
          c.replaceChild(v, n);
        }
      });
      // Boutons radio de WIMS (input + label, séparés par des virgules) : bascule.
      var radios = c.querySelectorAll(':scope > input[type="radio"]');
      if (radios.length) {
        var bascule = document.createElement('span');
        bascule.className = 'nova-app-choix nova-tuile-choix';
        bascule.setAttribute('role', 'radiogroup');
        c.insertBefore(bascule, radios[0]);
        Array.prototype.forEach.call(radios, function (r) {
          var l = r.id && c.querySelector('label[for="' + r.id + '"]');
          if (!l) return;
          l.insertBefore(r, l.firstChild);
          bascule.appendChild(l);
        });
        Array.prototype.slice.call(c.childNodes).forEach(function (n) {
          if (n.nodeType === 1 && n.classList.contains('nova-tuile-valeur') && /^[,\s]*$/.test(n.textContent.replace(/,/g, ''))) c.removeChild(n);
        });
      }
      Array.prototype.forEach.call(c.querySelectorAll(':scope > br.clearall'), function (b) { b.remove(); });
      if (radios.length > 2) multiples.push(c);
      // Réglage (champs, unité, aide) sur une ligne qui passe à la ligne au besoin.
      var corps = document.createElement('div');
      corps.className = 'nova-tuile-corps';
      Array.prototype.slice.call(c.childNodes).forEach(function (n) {
        if (n.nodeType === 3 && !n.nodeValue.trim()) { c.removeChild(n); return; }
        corps.appendChild(n);
      });
      c.appendChild(corps);
      c.insertBefore(tete, c.firstChild);
      grille.appendChild(c);
      if (k && k[0] === 'cutt') coupuresExamen(c, tx);
      if (k && k[2]) { c.classList.add('nova-tuile-avancee'); avancees.push(c); }
    });
    // Tuile double (deux parts de la ligne) seulement si ses choix ne tiennent pas sur une ligne dans une tuile normale
    // (2026-11-12, utilisateur : « Page de présentation » prenait deux tiers de la ligne pour rien). Mesure refaite au
    // redimensionnement, au chargement des polices et à l'ouverture des options avancées.
    var doubles = function () {
      multiples.forEach(function (c) { c.classList.remove('nova-tuile-double'); });
      multiples.filter(function (c) {
        var choix = c.querySelector('.nova-tuile-choix'), corps = c.querySelector('.nova-tuile-corps');
        if (!choix || !corps || !corps.clientWidth) return false;
        var w = choix.offsetWidth - choix.clientWidth;
        Array.prototype.forEach.call(choix.children, function (l) { w += l.getBoundingClientRect().width; });
        return w > corps.clientWidth + 0.5;
      }).forEach(function (c) { c.classList.add('nova-tuile-double'); });
    };
    if (multiples.length) {
      doubles();
      var attente;
      window.addEventListener('resize', function () { clearTimeout(attente); attente = setTimeout(doubles, 100); });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(doubles);
    }
    if (!avancees.length) return;
    var memo = 'nova-fiche-avancees';
    var bouton = document.createElement('button');
    bouton.type = 'button';
    bouton.className = 'nova-fiche-avances';
    bouton.textContent = tx.getAttribute('data-avances') || 'Advanced options';
    var ouvrir = function (o) {
      grille.classList.toggle('nova-avances-ouvertes', o);
      bouton.setAttribute('aria-expanded', o ? 'true' : 'false');
      try { localStorage.setItem(memo, o ? '1' : '0'); } catch (e) { /* rien */ }
      if (multiples.length) doubles();
    };
    var ouvert = false;
    try { ouvert = localStorage.getItem(memo) === '1'; } catch (e) { /* fermé */ }
    bouton.addEventListener('click', function () { ouvrir(!grille.classList.contains('nova-avances-ouvertes')); });
    grille.parentNode.insertBefore(bouton, grille.nextSibling);
    ouvrir(ouvert);
  }

  /* Heures de coupure d'un examen (2026-11-12, utilisateur : « interface graphique comme Restriction d'accès ») : une ligne
   * par heure (date + heure, retirer), « Ajouter », champ de WIMS (cutt, « aaaammjj.hh:mm » séparées par des espaces,
   * exam/var.proc) tenu à jour et rangé dans « Réglage expert » replié. Mots non compris gardés tels quels en fin de champ. */
  function coupuresExamen(tuile, tx) {
    var zone = tuile.querySelector('input[name="cutt"]');
    if (!zone) return;
    var t = function (c) { return tx.getAttribute('data-cut-' + c) || ''; };
    var el = function (tag, classe, texte) { var e = document.createElement(tag); if (classe) e.className = classe; if (texte) e.textContent = texte; return e; };
    var deux = function (n) { return ('0' + n).slice(-2); };
    var heures = [], autres = [];
    zone.value.split(/[\s,;]+/).forEach(function (w) {
      var m = /^(\d{4})(\d\d)(\d\d)\.(\d\d?):(\d\d)$/.exec(w);
      if (m) heures.push({ d: m[1] + '-' + m[2] + '-' + m[3], h: deux(m[4]) + ':' + m[5] });
      else if (w) autres.push(w);
    });
    var ferme = zone.disabled || zone.readOnly;
    var racine = el('div', 'nova-coupures');
    racine.appendChild(el('p', 'nova-coupures-aide', t('aide')));
    var liste = el('div', 'nova-acces-liste');
    var vide = el('p', 'nova-coupures-vide', t('aucune'));
    racine.appendChild(liste); racine.appendChild(vide);
    var ecrire = function () {
      zone.value = heures.filter(function (x) { return x.d && x.h; }).map(function (x) { return x.d.replace(/-/g, '') + '.' + x.h; })
        .sort().concat(autres).join(' ') || ' ';   // champ vide ignoré par WIMS (rien effacé) ; une espace efface (vu le 2026-11-12)
    };
    var croix = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
    var plus = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/><path d="M12 5v14"/></svg>';
    var afficher = function () {
      liste.textContent = '';
      vide.hidden = heures.length > 0;
      heures.forEach(function (x, i) {
        var li = el('div', 'nova-acces-ligne');
        var d = el('input', 'nova-acces-champ'); d.type = 'date'; d.value = x.d; d.id = 'nova-coupure-' + i; d.disabled = ferme;
        var h = el('input', 'nova-acces-champ'); h.type = 'time'; h.value = x.h; h.setAttribute('aria-label', t('a')); h.disabled = ferme;
        var l = el('label', '', t('le')); l.htmlFor = d.id;
        li.appendChild(l); li.appendChild(d); li.appendChild(el('span', '', t('a'))); li.appendChild(h);
        d.addEventListener('change', function () { x.d = d.value; ecrire(); });
        h.addEventListener('change', function () { x.h = h.value; ecrire(); });
        if (!ferme) {
          var b = el('button', 'nova-acces-retirer'); b.type = 'button'; b.innerHTML = croix;
          b.setAttribute('aria-label', t('retirer')); b.title = t('retirer');
          b.addEventListener('click', function () { heures.splice(i, 1); ecrire(); afficher(); });
          li.appendChild(b);
        }
        liste.appendChild(li);
      });
    };
    if (!ferme) {
      var actions = el('div', 'nova-acces-actions');
      var ajout = el('button', 'wims_button wims_secondary_button'); ajout.type = 'button'; ajout.innerHTML = plus;
      ajout.appendChild(document.createTextNode(t('ajouter')));
      ajout.addEventListener('click', function () {
        var j = new Date(Date.now() + 36e5);
        heures.push({ d: j.getFullYear() + '-' + deux(j.getMonth() + 1) + '-' + deux(j.getDate()), h: deux(j.getHours()) + ':00' });
        ecrire(); afficher();
        var champs = liste.querySelectorAll('input[type="date"]');
        if (champs.length) champs[champs.length - 1].focus();
      });
      actions.appendChild(ajout);
      racine.appendChild(actions);
    }
    // Champ de WIMS dans « Réglage expert » ; s'il est modifié à la main, l'interface le relit.
    var expert = el('details', 'nova-acces-expert');
    expert.appendChild(el('summary', '', t('expert')));
    expert.appendChild(el('p', 'nova-coupures-aide', t('format')));
    zone.addEventListener('change', function () {
      heures = []; autres = [];
      zone.value.split(/[\s,;]+/).forEach(function (w) {
        var m = /^(\d{4})(\d\d)(\d\d)\.(\d\d?):(\d\d)$/.exec(w);
        if (m) heures.push({ d: m[1] + '-' + m[2] + '-' + m[3], h: deux(m[4]) + ':' + m[5] });
        else if (w) autres.push(w);
      });
      afficher();
    });
    zone.parentNode.insertBefore(racine, zone);
    expert.appendChild(zone);
    racine.appendChild(expert);
    tuile.classList.add('nova-tuile-large');
    afficher();
  }

  /* Texte d'explication et Commentaires (2026-11-12, utilisateur) : précision de WIMS (.formHelp) à droite du libellé ;
   * éditeur TinyMCE (WIMS, 400 px) à la hauteur du texte, jusqu'à 400 px au plus (ascenseur au-delà, comme avant).
   * Commentaires : éditeur replié par défaut (classe nova-com-ferme : l'éditeur n'est PAS déplacé, son iframe se
   * rechargerait), aperçu du texte et bouton pour l'ouvrir. */
  function ficheEditeurs(cadre, tx) {
    ['desc', 'comment'].forEach(function (id) {
      var zone = document.getElementById(id);
      var champ = zone && zone.closest('.field');
      if (!champ || champ.parentNode !== cadre) return;
      var lab = champ.querySelector(':scope > label'), aide = champ.querySelector(':scope > .formHelp');
      if (lab) {
        var tete = document.createElement('div');
        tete.className = 'nova-champ-tete';
        champ.insertBefore(tete, lab);
        tete.appendChild(lab);
        if (aide) tete.appendChild(aide);
      }
      editeurAjuste(id);
      // Zone vidée : WIMS ignore un champ vide et garde l'ancien texte ; une espace l'efface (vu le 2026-11-12, sans nova.js aussi).
      // Par « formdata », qui vient après tous les « submit » (TinyMCE, initialisé après nova.js, recopie son texte au sien).
      if (zone.form && !zone.form.novaVides) {
        zone.form.novaVides = true;
        zone.form.addEventListener('formdata', function (e) {
          ['desc', 'comment'].forEach(function (k) {
            var v = e.formData.get(k);
            if (typeof v === 'string' && !v.replace(/<p>(\s|&nbsp;|<br\s*\/?>)*<\/p>/gi, '').trim()) e.formData.set(k, ' ');
          });
        });
      }
      if (id === 'comment' && tete) commentairesReplies(champ, tete, zone, tx);
    });
  }
  // Hauteur d'un éditeur TinyMCE de WIMS = hauteur de son contenu (bornée) ; suit la saisie et un éditeur réactivé.
  function editeurAjuste(id) {
    var MAX = 400, MIN = 72;
    var ajuster = function (ed) {
      var cont = ed.getContainer(), ifr = ed.iframeElement, corps = ed.getBody();
      if (!cont || !ifr || !corps || !cont.offsetHeight) return;
      var h = 0;
      Array.prototype.forEach.call(corps.children, function (c) {
        var bas = c.offsetTop + c.offsetHeight + (parseFloat(ed.getWin().getComputedStyle(c).marginBottom) || 0);
        if (bas > h) h = bas;
      });
      h += (parseFloat(ed.getWin().getComputedStyle(corps).paddingBottom) || 0) + (parseFloat(ed.getWin().getComputedStyle(corps).marginBottom) || 0);
      var autour = cont.offsetHeight - ifr.offsetHeight;
      cont.style.height = Math.max(MIN + autour, Math.min(MAX, Math.ceil(h) + autour + 4)) + 'px';
    };
    var brancher = function (ed) {
      if (!ed || ed.id !== id || ed.novaAjuste) return;
      ed.novaAjuste = true;
      var lancer = function () { ajuster(ed); };
      var pret = function () {
        lancer();
        ed.on('input change keyup SetContent NodeChange Undo Redo', lancer);
        // TinyMCE fait défiler la PAGE vers le curseur avant que l'éditeur ait grandi (2026-11-12, utilisateur : page qui
        // descend à chaque ligne) : agrandir d'abord, puis défiler l'éditeur seul, et la page seulement si le curseur sort de l'écran.
        ed.on('ScrollIntoView', function (e) {
          e.preventDefault();
          lancer();
          var el = e.elm && e.elm.nodeType === 1 ? e.elm : e.elm && e.elm.parentNode;
          if (!el || !el.getBoundingClientRect) return;
          var win = ed.getWin(), r = el.getBoundingClientRect();
          if (r.bottom > win.innerHeight) win.scrollBy(0, r.bottom - win.innerHeight + 4);
          else if (r.top < 0) win.scrollBy(0, r.top - 4);
          r = el.getBoundingClientRect();
          var cadre = ed.iframeElement.getBoundingClientRect();
          var bas = cadre.top + Math.min(r.bottom, cadre.height), haut = cadre.top + Math.max(r.top, 0);
          if (bas > window.innerHeight) window.scrollBy(0, bas - window.innerHeight + 8);
          else if (haut < 0) window.scrollBy(0, haut - 8);
        });
        ed.getWin().addEventListener('load', lancer);
        setTimeout(lancer, 400);
        // Texte qui change de taille sans saisie (feuille de style ou police de l'éditeur chargée tard, image, largeur de la
        // fenêtre) ou éditeur invisible à sa création (onglet, commentaires repliés) : remesurer (2026-11-12, utilisateur :
        // hauteur ajustée seulement après un clic dans le texte).
        var prevu = false;
        var bientot = function () { if (prevu) return; prevu = true; requestAnimationFrame(function () { prevu = false; lancer(); }); };
        var RO = ed.getWin().ResizeObserver || window.ResizeObserver;
        if (RO) {
          var veille = new RO(bientot);
          veille.observe(ed.getBody());
          Array.prototype.forEach.call(ed.getBody().children, function (c) { veille.observe(c); });
          ed.on('SetContent NodeChange', function () { Array.prototype.forEach.call(ed.getBody().children, function (c) { veille.observe(c); }); });
          if (window.ResizeObserver) new window.ResizeObserver(bientot).observe(ed.getContainer());
        }
        var polices = ed.getDoc().fonts;
        if (polices && polices.ready) polices.ready.then(bientot);
      };
      if (ed.initialized) pret(); else ed.on('init', pret);
      ed.novaAjuster = lancer;
    };
    var essai = function () {
      if (!window.tinymce || !tinymce.on) return false;
      tinymce.on('AddEditor', function (e) { brancher(e.editor); });
      brancher(tinymce.get(id));
      return true;
    };
    if (!essai()) window.addEventListener('load', essai);
  }
  function commentairesReplies(champ, tete, zone, tx) {
    var apercu = document.createElement('p');
    apercu.className = 'nova-com-apercu';
    var bouton = document.createElement('button');
    bouton.type = 'button';
    bouton.className = 'nova-com-bouton';
    var texte = function () {
      var d = new DOMParser().parseFromString(zone.value || '', 'text/html');
      return (d.body.textContent || '').replace(/\s+/g, ' ').trim();
    };
    var montrer = function (ouvert) {
      champ.classList.toggle('nova-com-ferme', !ouvert);
      bouton.setAttribute('aria-expanded', ouvert ? 'true' : 'false');
      var t = texte();
      apercu.textContent = t.length > 200 ? t.slice(0, 200) + '\u2026' : t;
      apercu.hidden = ouvert || !t;
      bouton.textContent = tx.getAttribute('data-com-' + (ouvert ? 'replier' : t ? 'modifier' : 'ecrire')) || '';
      if (ouvert && window.tinymce) {
        var ed = tinymce.get(zone.id);
        if (ed && ed.novaAjuster) setTimeout(ed.novaAjuster, 0);
      }
    };
    bouton.addEventListener('click', function () {
      if (window.tinymce) { var ed = tinymce.get(zone.id); if (ed) ed.save(); }
      montrer(champ.classList.contains('nova-com-ferme'));
    });
    tete.parentNode.insertBefore(apercu, tete.nextSibling);
    tete.appendChild(bouton);
    montrer(false);
  }

  /* « Activer l'éditeur » de WIMS (scripts/js/external/tinymce.phtml) : tinymce.execCommand('mceAddEditor', true, id) échoue
   * avec TinyMCE 6 (« Cannot set properties of undefined (setting 'external_plugins') », aussi sans nova.js, 2026-11-12) : l'éditeur
   * ne revient pas. Nova garde la configuration passée à tinymce.init (capterTinymce, appelée dès l'exécution de nova.js, AVANT
   * l'appel de WIMS au chargement de la page) et relance l'éditeur avec elle. */
  var configTinymce = null;
  function capterTinymce() {
    var tm = window.tinymce;
    if (!tm || typeof tm.init !== 'function' || tm.novaCapte) return;
    tm.novaCapte = true;
    var init = tm.init;
    tm.init = function (config) {
      if (config && typeof config === 'object' && !configTinymce) configTinymce = config;
      return init.apply(this, arguments);
    };
  }
  // Écouteur du document en capture : passe avant le onclick de WIMS (liens créés après le démarrage de nova.js) et l'arrête.
  function editeursReactivables() {
    if (document.novaReactivables) return;
    document.novaReactivables = true;
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('.wysiwyg_btns a[onclick*="mceAddEditor"]');
      var m = a && /mceAddEditor',\s*\w+,\s*'([^']+)'/.exec(a.getAttribute('onclick') || '');
      if (!m || !configTinymce || !window.tinymce) return;
      e.preventDefault();
      e.stopPropagation();
      var id = m[1];
      if (!window.tinymce.get(id)) {
        var c = {};
        for (var k in configTinymce) if (Object.prototype.hasOwnProperty.call(configTinymce, k)) c[k] = configTinymce[k];
        c.selector = '#' + id;
        window.tinymce.init(c);
      }
      a.classList.add('hidden_btn');
      if (a.previousElementSibling) a.previousElementSibling.classList.remove('hidden_btn');
    }, true);
  }

  /* Menus des pastilles d'état (accueil de l'enseignant, séquences) : un seul ouvert à la fois, placé sous la pastille,
   * clavier (flèches, Échap, Tab). Créé une fois par page. */
  var menusEtatPartages = null;
  function menusEtat() {
    if (menusEtatPartages) return menusEtatPartages;
    var ouvert = null;

    function fermer(rendre) {
      if (!ouvert) return;
      ouvert.menu.hidden = true;
      ouvert.bouton.setAttribute('aria-expanded', 'false');
      if (rendre) ouvert.bouton.focus();
      ouvert = null;
    }
    function items(menu) { return Array.prototype.slice.call(menu.querySelectorAll('[role="menuitem"]:not([aria-disabled="true"])')); }
    // Sous la pastille (au-dessus s'il manque de place) ; suit la pastille au défilement, fermé si elle quitte l'écran.
    function placer() {
      if (!ouvert) return;
      var menu = ouvert.menu, r = ouvert.bouton.getBoundingClientRect(), w = menu.offsetWidth, h = menu.offsetHeight;
      var vw = document.documentElement.clientWidth, vh = window.innerHeight;
      if (r.bottom < 0 || r.top > vh || !r.width) { fermer(false); return; }
      var gauche = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, vw - w - 8));
      var haut = r.bottom + 6;
      if (haut + h > vh - 8 && r.top - 6 - h > 8) haut = r.top - 6 - h;
      menu.style.left = Math.round(gauche) + 'px';
      menu.style.top = Math.round(haut) + 'px';
    }
    function ouvrir(bouton, menu, focus) {
      fermer(false);
      menu.hidden = false;
      bouton.setAttribute('aria-expanded', 'true');
      ouvert = { bouton: bouton, menu: menu };
      placer();
      if (focus && ouvert) { var l = items(menu); if (l.length) l[0].focus(); }
    }
    document.addEventListener('mousedown', function (ev) {
      if (ouvert && !ouvert.menu.contains(ev.target) && !ouvert.bouton.contains(ev.target)) fermer(false);
    }, true);
    document.addEventListener('keydown', function (ev) { if (ouvert && ev.key === 'Escape') { ev.preventDefault(); fermer(true); } });
    document.addEventListener('nova-fermer-menus', function () { fermer(false); });
    window.addEventListener('scroll', placer, true);
    window.addEventListener('resize', placer);
    function brancher(pastille, menu) {
      pastille.setAttribute('aria-haspopup', 'menu');
      pastille.setAttribute('aria-expanded', 'false');
      pastille.setAttribute('aria-controls', menu.id);
      pastille.addEventListener('click', function () {
        if (ouvert && ouvert.menu === menu) fermer(false);
        else ouvrir(pastille, menu, false);
      });
      pastille.addEventListener('keydown', function (ev) {
        if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); ouvrir(pastille, menu, true); }
      });
      menu.addEventListener('keydown', function (ev) {
        var l2 = items(menu), i = l2.indexOf(document.activeElement);
        if (ev.key === 'Escape') { ev.preventDefault(); fermer(true); }
        else if (ev.key === 'Tab') fermer(false);
        else if (ev.key === 'ArrowDown') { ev.preventDefault(); if (l2.length) l2[(i + 1) % l2.length].focus(); }
        else if (ev.key === 'ArrowUp') { ev.preventDefault(); if (l2.length) l2[(i - 1 + l2.length) % l2.length].focus(); }
        else if (ev.key === 'Home') { ev.preventDefault(); if (l2.length) l2[0].focus(); }
        else if (ev.key === 'End') { ev.preventDefault(); if (l2.length) l2[l2.length - 1].focus(); }
      });
      document.body.appendChild(menu);
    }
    menusEtatPartages = { brancher: brancher, fermer: fermer };
    return menusEtatPartages;
  }

  /* Menu d'une pastille d'état de feuille, d'examen ou de devoir (accueil de l'enseignant, etatsRessources ; page de
   * préparation d'un examen, ficheStatut, 2026-11-19) : liens de WIMS déplacés tels quels (GET, avec leurs confirmations,
   * confirmationsRessources), chacun avec icône et effet (#nova-statuts-textes) ; groupes séparés (actions, archiver,
   * désactiver ou effacer). Feuille ou examen en préparation sans exercice : « Activer » grisé (WIMS ne le propose pas). */
  var etatMenuNumero = 0;
  function etatAction(a, type, etat, t) {
    var LETTRE = { sheet: 'f', exam: 'e', freework: 'd' };
    var el = function (tag, classe, texte) { var e = document.createElement(tag); if (classe) e.className = classe; if (texte) e.textContent = texte; return e; };
    var icone = function (nom) { var s = el('span', 'nova-etat-ico'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('data-icone', nom); return s; };
    var job = (/[?&]\+?job=([a-z_]+)/.exec(a.getAttribute('href') || '') || [])[1] || '';
    var k = LETTRE[type], libelle = a.textContent.trim(), ico = 'crayon', effet = '', groupe = 0;
    if (job === 'prep_activate') { ico = 'lecture'; effet = t('activer-' + k); }
    else if (job === 'expire' && etat === 3) { ico = 'oeil'; effet = t('montrer'); }
    else if (job === 'expire') { ico = 'horloge'; effet = t('expirer-' + k); }
    else if (job === 'hide') { ico = 'oeil-barre'; effet = t('cacher'); }
    else if (job === 'reactivate') { ico = 'retour'; libelle = t('reactiver') || libelle; effet = t(type === 'freework' ? 'reactiver-d' : 'reactiver-n'); }
    else if (job === 'chstatus') { ico = etat === 1 ? 'oeil-barre' : 'oeil'; effet = t(etat === 1 ? 'cacher' : 'montrer'); }
    else if (job === 'duplicate') { ico = 'copie'; libelle = t('dupliquer') || libelle; effet = t('dupliquer-e'); groupe = 1; }
    else if (job === 'archive') { ico = 'archive'; effet = t('archiver'); groupe = 1; }
    else if (job === 'deactivate') { ico = 'marche'; effet = t('desactiver'); groupe = 2; }
    else if (job === 'prep_erase' || job === 'deldoc') { ico = 'corbeille'; effet = t('effacer'); groupe = 2; }
    a.className = 'nova-etat-action' + (groupe === 2 ? ' nova-etat-danger' : '');
    a.setAttribute('role', 'menuitem');
    a.setAttribute('tabindex', '-1');
    a.textContent = '';
    a.appendChild(icone(ico));
    var texte = el('span', 'nova-etat-texte', libelle);
    if (effet) texte.appendChild(el('small', '', effet));
    a.appendChild(texte);
    return { noeud: a, groupe: groupe };
  }
  function etatMenu(pastille, liens, type, etat, t, nom, menus) {
    var el = function (tag, classe, texte) { var e = document.createElement(tag); if (classe) e.className = classe; if (texte) e.textContent = texte; return e; };
    var icone = function (n) { var s = el('span', 'nova-etat-ico'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('data-icone', n); return s; };
    pastille.type = 'button';
    pastille.appendChild(el('span', 'nova-etat-chevron'));
    var menu = el('div', 'nova-etat-menu');
    menu.id = 'nova-etat-menu-' + (++etatMenuNumero);
    menu.setAttribute('role', 'menu');
    menu.hidden = true;
    if (nom) menu.setAttribute('aria-label', nom);
    var faits = liens.map(function (a) { return etatAction(a, type, etat, t); });
    if ((type === 'sheet' || type === 'exam') && etat === 0 && !liens.some(function (a) { return /job=prep_activate/.test(a.href); })) {
      var vide = el('span', 'nova-etat-action');
      vide.setAttribute('role', 'menuitem');
      vide.setAttribute('aria-disabled', 'true');
      vide.appendChild(icone('lecture'));
      var tv = el('span', 'nova-etat-texte', t('activer'));
      tv.appendChild(el('small', '', t('vide')));
      vide.appendChild(tv);
      faits.unshift({ noeud: vide, groupe: 0 });
    }
    [0, 1, 2].forEach(function (g) {
      var du = faits.filter(function (f) { return f.groupe === g; });
      if (!du.length) return;
      if (g > 0 && menu.childNodes.length && !menu.querySelector(':scope > hr')) { var hr = el('hr'); hr.setAttribute('role', 'separator'); menu.appendChild(hr); }
      du.forEach(function (f) { menu.appendChild(f.noeud); });
    });
    menus.brancher(pastille, menu);
    return menu;
  }

  /* Accueil de l'enseignant : infobulle du titre de la colonne « Séq. » des documents, feuilles et examens (2026-11-19,
   * utilisateur) : « Utilisé dans quelles séquences pédagogiques ? » (th.nova-col-seq, supervisor.phtml ; texte data-seq-info de
   * #nova-statuts-textes). */
  function colonneSequences() {
    var tx = document.getElementById('nova-statuts-textes'), info = tx && tx.getAttribute('data-seq-info');
    if (!info) return;
    document.querySelectorAll('th.nova-col-seq').forEach(function (th) { th.title = info; });
  }

  /* « Désactiver » seulement quand c'est permis (2026-11-25, utilisateur) : WIMS propose le lien pour toute feuille ou tout
   * examen actif, expiré ou caché, puis refuse (partage, structure, examen commencé, feuille dans un examen, poste non
   * sécurisé). _widgets/desactivables.phtml donne les numéros refusés, contournement de Nova déjà compté
   * (_procs/desactivables.sh). Liens de l'accueil : numéro dans l'adresse ; page d'une feuille ou d'un examen : data-courant.
   * Avant etatsRessources et ficheStatut, qui construisent les menus à partir des liens restants. Réglage std-listes. */
  function desactivationsRefusees() {
    var d = document.getElementById('nova-desactivables');
    if (!d || standard('listes')) return;
    var refus = function (type) { return (d.getAttribute('data-refus-' + type) || '').split(',').filter(Boolean); };
    var listes = { sheet: refus('sheet'), exam: refus('exam') };
    var courant = /^(sheet|exam):(\d+)$/.exec(d.getAttribute('data-courant') || '');
    document.querySelectorAll('.wimsbody a[href*="job=deactivate"]').forEach(function (a) {
      var h = a.getAttribute('href') || '';
      var m = /[?&]\+?module=adm(?:%2F|\/)class(?:%2F|\/)(sheet|exam)\b/.exec(h), n = m && new RegExp('[?&]\\+?' + m[1] + '=(\\d+)').exec(h);
      // Page d'une feuille ou d'un examen : lien « cmd=reply » sans numéro (le module, parfois) : la ressource de la page.
      var type = m ? m[1] : (courant && courant[1]), num = n ? n[1] : (courant && courant[1] === type ? courant[2] : '');
      if (!type || !num || listes[type].indexOf(num) < 0) return;
      // Espace insécable écrite par WIMS après le lien (scripts/adm/sheet/sheetaction.phtml) : partie avec lui.
      var suivant = a.nextSibling;
      if (suivant && suivant.nodeType === 3 && !suivant.nodeValue.trim()) suivant.remove();
      a.remove();
    });
  }

  /* États des ressources sur l'accueil de l'enseignant (2026-11-12, utilisateur, maquette M1) : colonnes « Statut » et
   * « Action » fusionnées. La pastille d'état ouvre le menu des actions de WIMS (liens déplacés tels quels : GET, avec
   * leurs confirmations), chacune avec son effet (#nova-statuts-textes, _widgets/statuts-ressources.phtml). États :
   * feuille, examen, devoir libre, vote = wims_status_0..3 (préparation, actif, expiré, caché et expiré) ; outil, document
   * ajouté, glossaire = 0 caché, 1 visible ; document de la classe = droits des élèves (0..2). Documents de la classe et
   * votes n'ont que « Modifier » : pastille sans menu, « Modifier » à côté. Réglage std-listes. */
  function etatsRessources() {
    var tx = document.getElementById('nova-statuts-textes');
    if (!tx || standard('listes')) return;
    var t = function (c) { return tx.getAttribute('data-' + c) || ''; };
    var TYPES = ['sheet', 'exam', 'freework', 'vote', 'tool', 'glossary', 'doc'];
    var el = function (tag, classe, texte) { var e = document.createElement(tag); if (classe) e.className = classe; if (texte) e.textContent = texte; return e; };
    var icone = function (nom) { var s = el('span', 'nova-etat-ico'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('data-icone', nom); return s; };
    var majuscule = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
    var menus = menusEtat();

    function ligne(tr) {
      var cellules = tr.querySelectorAll(':scope > td');
      if (cellules.length < 3) return null;
      var actions = cellules[cellules.length - 1], cellule = cellules[cellules.length - 2];
      var marque = cellule.firstElementChild && /status_/.test(cellule.firstElementChild.className) ? cellule.firstElementChild : cellule;
      var m = /\bwims_(?:(?:tool|doc)_)?status_(\d)\b/.exec(marque.className);
      if (!m) return null;
      var type = null;
      for (var i = 0; i < TYPES.length && !type; i++) {
        var c = 'wims_' + TYPES[i] + '_item';
        if (cellules[0].classList.contains(c) || cellules[0].querySelector('.' + c)) type = TYPES[i];
      }
      if (!type) return null;
      return { tr: tr, actions: actions, cellule: cellule, marque: marque, etat: +m[1], type: type };
    }

    function transformer(l) {
      var etat = l.etat, type = l.type;
      var liens = Array.prototype.slice.call(l.actions.querySelectorAll('a[href]'));
      // Examen : « Dupliquer » (2026-11-27, utilisateur) : adm/class/exam job=duplicate, copie « En preparation » ouverte
      // (meme lien que « DM note », dmNote), quel que soit l'etat de l'examen.
      var fiche = type === 'exam' && t('dupliquer') && l.tr.querySelector('a[href*="module=adm%2Fclass%2Fexam"][href*="exam="]:not([href*="job="])');
      if (fiche) { var dup = el('a', '', t('dupliquer')); dup.href = fiche.href + '&+cmd=new&+job=duplicate'; liens.push(dup); }
      var visibilite = type === 'tool' || type === 'glossary' || (type === 'doc' && liens.some(function (a) { return /job=chstatus/.test(a.href); }));
      var droits = type === 'doc' && !visibilite;
      var texte = l.marque.textContent.replace(/\s+/g, ' ').trim();
      if (!visibilite && !droits && etat === 3) texte = texte.split('+')[0].trim();
      texte = majuscule(texte);
      var ton, ico;
      if (visibilite) { ton = etat === 1 ? 'ok' : 'neutre'; ico = etat === 1 ? 'oeil' : 'oeil-barre'; }
      else if (droits) { ton = etat === 2 ? 'ok' : 'neutre'; ico = 'livre'; }
      else { ton = etat === 0 ? 'neutre' : (etat === 1 ? 'ok' : 'attention'); ico = ['crayon', 'coche', 'horloge', 'oeil-barre'][etat] || 'crayon'; }
      var contenu = el('span', 'nova-etat-cellule');
      var sansMenu = droits || type === 'vote';
      var pastille = el(sansMenu ? 'span' : 'button', 'nova-etat nova-etat-' + ton);
      pastille.appendChild(icone(ico));
      pastille.appendChild(el('span', 'nova-etat-nom', texte));
      contenu.appendChild(pastille);
      if (sansMenu) {
        liens.forEach(function (a) { a.className = 'nova-etat-modifier'; a.insertBefore(icone('crayon'), a.firstChild); contenu.appendChild(a); });
      } else {
        var titre = l.tr.querySelector(':scope > td:nth-child(2)');
        etatMenu(pastille, liens, type, etat, t, titre ? titre.textContent.replace(/\s+/g, ' ').trim() : '', menus);
      }
      l.cellule.textContent = '';
      l.cellule.appendChild(contenu);
      l.cellule.setAttribute('data-text', texte);
      l.actions.parentNode.removeChild(l.actions);
    }

    var cadres = document.querySelectorAll('.wimsbody :is(#wims_supervisor_doc, #wims_supervisor_sheet, #wims_supervisor_exam, #wims_supervisor_vote, #wims_supervisor_tool, #wims_supervisor_freework) table');
    Array.prototype.forEach.call(cadres, function (table) {
      var lignes = Array.prototype.map.call(table.querySelectorAll(':scope > tbody > tr'), ligne);
      // Une ligne non reconnue : tableau laissé à WIMS (colonnes inchangées).
      if (!lignes.length || lignes.some(function (l) { return !l; })) { table.classList.add('nova-etats-non'); return; }
      var colonne = lignes[0].actions.cellIndex;
      lignes.forEach(transformer);
      Array.prototype.forEach.call(table.querySelectorAll(':scope > thead > tr'), function (tr) {
        if (tr.cells.length > colonne && tr.cells[colonne] === tr.lastElementChild) tr.removeChild(tr.cells[colonne]);
      });
      table.classList.add('nova-etats');
    });
  }

  /* Colonne « No » des tableaux de ressources de l'accueil de l'enseignant (audit D3, 2026-11-13, utilisateur) : l'icône
   * et le numéro seuls ; le mot de WIMS (« Feuille », « Examen », « Document »...) reste lu par les lecteurs d'écran
   * (.nova-num-mot, caché à l'écran) et en info-bulle. Cellule sur une ligne. Réglage « Textes du thème standard ». */
  /* Tri de la colonne « No » (2026-11-27, utilisateur) : Tablesort de WIMS compare des textes (« 11 » avant « 2 ») ;
   * chaque cellule recoit data-sort = son numero sur 8 chiffres (lu par Tablesort avant le texte), croissant puis
   * decroissant au clic comme les autres colonnes. Independant des reglages : c'est une correction. */
  function triNumeros() {
    var cellules = document.querySelectorAll('.wimsbody :is(#wims_supervisor_doc, #wims_supervisor_sheet, #wims_supervisor_exam, #wims_supervisor_vote, #wims_supervisor_tool, #wims_supervisor_freework, #wims_supervisor_glossary) table > tbody > tr > td:first-child:not([data-sort])');
    Array.prototype.forEach.call(cellules, function (td) {
      var m = /(\d+)\D*$/.exec(td.textContent);
      if (m) td.setAttribute('data-sort', ('0000000' + m[1]).slice(-8));
    });
    // Sens du tri de cette colonne retenu par le navigateur (2026-11-27, utilisateur) : localStorage nova_tri_no =
    // {"<id du bloc>": "ascending"|"descending"} ; un tri sur une autre colonne l'oublie. Remis au chargement complet
    // (Tablesort de WIMS est pose par un script de la page) : un clic pour croissant, deux pour decroissant.
    var lire = function () { try { return JSON.parse(localStorage.getItem('nova_tri_no') || '{}') || {}; } catch (e) { return {}; } };
    var tables = [];
    Array.prototype.forEach.call(document.querySelectorAll('.wimsbody :is(#wims_supervisor_doc, #wims_supervisor_sheet, #wims_supervisor_exam, #wims_supervisor_vote, #wims_supervisor_tool, #wims_supervisor_freework, #wims_supervisor_glossary) table'), function (t) {
      var bloc = t.closest('[id^="wims_supervisor_"]');
      if (bloc && t.tBodies[0] && t.tBodies[0].rows.length > 1) tables.push([t, bloc.id]);
    });
    if (!tables.length) return;
    var remettre = function () {
      var etat = lire();
      tables.forEach(function (x) {
        var t = x[0], th = t.tHead && t.tHead.rows.length && t.tHead.rows[t.tHead.rows.length - 1].cells[0];
        if (!th) return;
        t.addEventListener('afterSort', function () {
          var e = lire(), s = th.getAttribute('aria-sort');
          if (s === 'ascending' || s === 'descending') e[x[1]] = s; else delete e[x[1]];
          try { localStorage.setItem('nova_tri_no', JSON.stringify(e)); } catch (er) { /* rien de retenu */ }
        });
        var voulu = etat[x[1]];
        if (th.getAttribute('role') !== 'columnheader' || !voulu) return;
        for (var i = 0; i < 2 && th.getAttribute('aria-sort') !== voulu; i++) th.click();
      });
    };
    if (document.readyState === 'complete') remettre(); else window.addEventListener('load', remettre);
  }

  function numerosRessources() {
    if (standard('textes')) return;
    var cellules = document.querySelectorAll('.wimsbody :is(#wims_supervisor_doc, #wims_supervisor_sheet, #wims_supervisor_exam, #wims_supervisor_vote, #wims_supervisor_tool, #wims_supervisor_freework, #wims_supervisor_glossary) table > tbody > tr > td:first-child:not([data-nova-num])');
    Array.prototype.forEach.call(cellules, function (td) {
      td.setAttribute('data-nova-num', '');
      var marche = document.createTreeWalker(td, NodeFilter.SHOW_TEXT), n, textes = [];
      while ((n = marche.nextNode())) if (n.nodeValue.trim()) textes.push(n);
      if (textes.length !== 1) return;
      var m = /^(\s*)([^\d\s][^\d]*?)([\s\u00a0]*)(\d+)\s*$/.exec(textes[0].nodeValue);
      if (!m) return;
      var mot = document.createElement('span');
      mot.className = 'nova-num-mot';
      mot.textContent = m[2] + ' ';
      textes[0].parentNode.insertBefore(mot, textes[0]);
      textes[0].nodeValue = m[4];
      td.title = (m[2] + ' ' + m[4]).replace(/\s+/g, ' ').trim();
      td.classList.add('nova-num-seul');
    });
  }

  /* Fenêtres de confirmation des ressources (2026-11-12, utilisateur, maquettes) : au lieu des pages d'avertissement de
   * WIMS, une fenêtre de Nova. Liens du menu de la pastille d'état (accueil) et du bandeau (feuille, examen).
   * - Activer ou effacer une feuille ou un examen, effacer un document ou un outil : la page de WIMS ne fait que demander
   *   (job=prep_…, deldoc sans step) ; lue en arrière-plan, son texte va dans la fenêtre, « Oui » de WIMS au bouton.
   * - Désactiver (feuille, examen, devoir libre) : WIMS désactive tout de suite quand rien ne s'y oppose ; envoyé sans
   *   fenêtre (choix de l'utilisateur : fenêtre seulement si WIMS a quelque chose à dire), puis selon la réponse :
   *   confirmation (scores effacés), contournement de Nova (#nova-forcer : remplirForcer, sauvegarde cochée), refus.
   * - Effacer un devoir libre : WIMS efface sans rien demander ; Nova demande.
   * Deux requêtes à moins d'1 s dans une session : la seconde est mal servie (1,5 s d'écart). Réglage std-listes. */
  function confirmationsRessources() {
    var tx = document.getElementById('nova-confirm-textes');
    if (!tx || standard('listes') || !window.fetch || !window.TextDecoder || !window.DOMParser || typeof document.createElement('dialog').showModal !== 'function') return;
    var t = function (k, n) { return (tx.getAttribute('data-' + k) || '').replace('%1', n == null ? '' : n); };
    var el = function (tag, classe, texte) { var e = document.createElement(tag); if (classe) e.className = classe; if (texte) e.textContent = texte; return e; };
    var icone = function (nom) { var s = el('span', 'nova-etat-ico'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('data-icone', nom); return s; };
    var occupe = false, dlg = null;

    function contexte(a) {
      var href = a.getAttribute('href') || '';
      var c = { href: a.href, job: (/[?&]\+?job=([a-z_]+)/.exec(href) || [])[1] || '', type: null, n: null, titre: '', accueil: false };
      ['sheet', 'exam', 'freework', 'doc', 'tool', 'seq'].some(function (k) {
        var m = new RegExp('[?&]\\+?' + k + '=(\\d+)').exec(href);
        if (m) { c.type = k; c.n = m[1]; }
        return !!m;
      });
      var menu = a.closest('.nova-etat-menu');
      if (menu) { c.accueil = !menu.hasAttribute('data-nova-fiche'); c.titre = menu.getAttribute('aria-label') || ''; }
      if (!c.type) {
        var mod = document.querySelector('.wimsbody form input[name="module"]');
        var mm = mod && /adm\/class\/(sheet|exam)$/.exec(mod.value);
        if (mm) c.type = mm[1];
        var h = document.querySelector('.wimsbody h1.wims_title');
        var mn = h && /(\d+)\s*$/.exec(h.textContent.trim());
        if (mn) c.n = mn[1];
        var champ = document.querySelector('.wimsbody input#title');
        if (champ) c.titre = champ.value;
      }
      return c;
    }
    function flux(c) {
      if ((c.type === 'sheet' || c.type === 'exam') && (c.job === 'prep_activate' || c.job === 'prep_erase')) return 'lire';
      if ((c.type === 'doc' || c.type === 'tool') && c.job === 'deldoc') return 'lire';
      if (c.job === 'deactivate' && (c.type === 'sheet' || c.type === 'exam' || c.type === 'freework')) return 'envoyer';
      if (c.type === 'freework' && c.job === 'prep_erase') return 'nova';
      if (c.type === 'seq' && c.job === 'delete') return 'seq';
      return null;
    }
    // Page de la ressource ou accueil, à ouvrir après l'action (cmd=new : valable après une requête en arrière-plan).
    function suite(c) { return c.accueil ? lienAccueil('') : lienSession('&cmd=new&module=adm%2Fclass%2F' + c.type + '&' + c.type + '=' + c.n); }
    function aller(href, debut) { setTimeout(function () { location.href = href; }, Math.max(0, 1500 - (Date.now() - (debut || 0)))); }
    function lire(href) {
      return fetch(href, { credentials: 'same-origin' }).then(function (r) { return r.arrayBuffer(); }).then(function (buf) {
        return new DOMParser().parseFromString(new TextDecoder('windows-1252').decode(buf), 'text/html');
      });
    }

    // La fenêtre : icône, titre, nom de la ressource ; corps et boutons remplis ensuite.
    function fenetre(ico, ton, titre, sous) {
      if (dlg) dlg.remove();
      var d = el('dialog', 'nova-dialogue nova-conf');
      var fermer = el('button', 'close-button', '\u00d7');
      fermer.type = 'button';
      fermer.setAttribute('aria-label', t('b-fermer'));
      fermer.addEventListener('click', function () { if (!bloque()) d.close(); });
      d.appendChild(fermer);
      var tete = el('div', 'nova-conf-tete');
      var rond = el('span', 'nova-conf-ico nova-conf-' + ton);
      rond.appendChild(icone(ico));
      tete.appendChild(rond);
      var bloc = el('div');
      var h = el('h1', '', titre);
      h.id = 'nova-conf-titre';
      bloc.appendChild(h);
      if (sous) bloc.appendChild(el('p', 'nova-conf-sous', sous));
      tete.appendChild(bloc);
      d.appendChild(tete);
      d.setAttribute('aria-labelledby', h.id);
      var corps = el('div', 'nova-conf-corps');
      d.appendChild(corps);
      var boutons = el('div', 'nova-conf-boutons');
      d.appendChild(boutons);
      var bloque = function () { var a = d.querySelector('.nova-forcer-annuler'); return !!(a && a.disabled); };
      d.addEventListener('cancel', function (e) { if (bloque()) e.preventDefault(); });
      d.addEventListener('click', function (e) { if (e.target === d && !bloque()) d.close(); });
      d.addEventListener('close', function () { d.remove(); if (dlg === d) dlg = null; });
      document.body.appendChild(d);
      dlg = d;
      d.showModal();
      return { d: d, corps: corps, boutons: boutons };
    }
    function bouton(f, texte, genre, action) {
      var b = el('button', 'nova-conf-b' + (genre ? ' nova-conf-' + genre : ''), texte);
      b.type = 'button';
      b.addEventListener('click', function () { action(b); });
      f.boutons.appendChild(b);
      return b;
    }
    function annuler(f) { return bouton(f, t('b-annuler'), '', function () { f.d.close(); }); }

    // Texte de WIMS d'une page lue : ce qui suit le titre du module, sans ses boutons ni ses formulaires.
    function messageWims(doc) {
      var corps = doc.querySelector('.wimsbody');
      if (!corps) return null;
      var bloc = el('div', 'nova-conf-wims');
      var depart = corps.querySelector('#wims_class');
      for (var x = depart ? depart.nextSibling : corps.firstChild; x; x = x.nextSibling) {
        if (x.nodeType === 8) continue;
        if (x.nodeType === 1 && x.matches('form, fieldset, table, #wims_supervisor_list, #wimsmenumodubox')) break;
        if (x.nodeType === 1 && x.matches('script, style, template, #nova-forcer, #nova-propage, .nova-ariane')) continue;
        bloc.appendChild(document.importNode(x, true));
      }
      Array.prototype.forEach.call(bloc.querySelectorAll('script, style, input, select, textarea, button, iframe, form'), function (e) { e.remove(); });
      Array.prototype.forEach.call(bloc.querySelectorAll('a[href*="cmd=reply"], a[href*="cmd=resume"]'), function (a) {
        var c = a.closest('.wimscenter, p') || a;
        if (bloc.contains(c)) c.remove();
      });
      // Message de WIMS dans un cadre « alert » : le cadre est la fenêtre.
      var seul = bloc.children.length === 1 && !bloc.firstElementChild.previousSibling && bloc.firstElementChild.matches('.wims_msg.alert') ? bloc.firstElementChild : null;
      if (!seul) { var e1 = bloc.firstElementChild; if (e1 && e1.matches('.wims_msg.alert') && !bloc.textContent.replace(e1.textContent, '').trim()) seul = e1; }
      if (seul) { while (seul.firstChild) bloc.insertBefore(seul.firstChild, seul); seul.remove(); }
      // Comptes qui ont travaillé (désactivation d'une feuille) : liste repliée.
      Array.prototype.forEach.call(bloc.querySelectorAll('p.tt'), function (p) {
        var noms = p.textContent.trim().split(/\s+/).filter(Boolean);
        var det = el('details', 'nova-conf-comptes');
        det.appendChild(el('summary', '', t('comptes', noms.length)));
        det.appendChild(el('p', 'tt', noms.join(' ')));
        var avant = p.previousSibling;
        if (avant && avant.nodeType === 3 && avant.nodeValue.trim()) avant.remove();
        p.parentNode.replaceChild(det, p);
      });
      return bloc.textContent.trim() ? bloc : null;
    }
    function erreur(f) {
      f.corps.textContent = '';
      f.corps.appendChild(el('p', 'nova-conf-erreur', t('erreur')));
      f.boutons.textContent = '';
      bouton(f, t('b-fermer'), 'p', function () { f.d.close(); });
    }

    // Activer, effacer : la page de WIMS ne fait que demander.
    function demander(c) {
      var activer = c.job === 'prep_activate';
      var f = fenetre(activer ? 'lecture' : 'corbeille', activer ? 'a' : 'r', t((activer ? 'activer-' : 'effacer-') + c.type, c.n), c.titre);
      f.corps.appendChild(el('p', 'nova-conf-attente', '\u2026'));
      lire(c.href).then(function (doc) {
        var debut = Date.now();
        var motif = activer ? /job=activate\b/ : c.job === 'deldoc' ? /step=1/ : /job=erase\b/;
        var oui = Array.prototype.filter.call(doc.querySelectorAll('.wimsbody a[href*="cmd=reply"]'), function (a) { return motif.test(a.getAttribute('href')); })[0];
        var msg = messageWims(doc);
        f.corps.textContent = '';
        if (msg) f.corps.appendChild(msg);
        if (!oui) {
          bouton(f, t('b-page'), '', function () { location.href = c.href; });
          bouton(f, t('b-fermer'), 'p', function () { f.d.close(); });
          return;
        }
        annuler(f);
        bouton(f, t(activer ? 'b-activer' : 'b-effacer'), activer ? 'p' : 'r', function (b) { b.disabled = true; aller(oui.href, debut); }).focus();
      }).catch(function () { erreur(f); });
    }

    // Désactiver : envoyé tout de suite ; fenêtre seulement si WIMS a quelque chose à dire.
    function desactiver(c) {
      document.documentElement.classList.add('nova-occupe');
      lire(c.href).then(function (doc) {
        document.documentElement.classList.remove('nova-occupe');
        var debut = Date.now();
        var forcer = doc.getElementById('nova-forcer');
        var oui = doc.querySelector('.wimsbody a[href*="job=deactivate"][href*="confirm=yes"]');
        var msg = messageWims(doc);
        var cause = function (f) {
          if (!msg) return;
          // Sans l'intitulé « WIMS refuse » (2026-11-19, utilisateur) : le titre le dit déjà.
          var boite = el('div', 'nova-conf-cause');
          boite.appendChild(msg);
          f.corps.appendChild(boite);
        };
        // Passer outre au partage (2026-11-19, utilisateur : à décourager) : d'abord le refus et « Annuler » (choisi, Entrée
        // annule) ; un lien discret « Désactiver quand même... » montre ensuite l'avertissement détaillé (remplirForcer).
        if (forcer && !forcer.hasAttribute('data-refus')) {
          var f1 = fenetre('alerte', 'r', t('refus-' + c.type, c.n), c.titre);
          cause(f1);
          var lienF = el('button', 'nova-forcer-lien', forcer.getAttribute('data-bouton') || 'Deactivate anyway...');
          lienF.type = 'button';
          f1.corps.appendChild(lienF);
          var annulerF = annuler(f1);
          lienF.addEventListener('click', function () {
            var titreF = (forcer.getAttribute('data-titre') || '').replace('%1', c.n);
            if (titreF) f1.d.querySelector('#nova-conf-titre').textContent = titreF;
            lienF.remove();
            f1.boutons.remove();
            var fait = remplirForcer(forcer, f1.d, c.n, c.accueil ? lienAccueil('') : null);
            fait.annuler.addEventListener('click', function () { f1.d.close(); });
            fait.annuler.focus();
          });
          annulerF.focus();
          return;
        }
        if (oui) {
          var travail = !!(msg && msg.querySelector('.nova-conf-comptes'));
          var f2 = fenetre('alerte', 'r', travail && c.type === 'sheet' ? t('travail-sheet', c.n) : t('desactiver-' + c.type, c.n), c.titre);
          if (msg) f2.corps.appendChild(msg);
          annuler(f2);
          bouton(f2, t(travail ? 'b-scores' : 'b-desactiver'), 'r', function (b) { b.disabled = true; aller(oui.href, debut); });
          return;
        }
        var fait0 = doc.querySelector('.wimsbody .field .wims_status_0, .wimsbody .wims_msg.success') ||
          (function () { var tb = doc.getElementById('TABLE_supervisor_' + c.type); var tr = tb && tb.querySelectorAll('tbody > tr')[c.n - 1]; return tr && tr.querySelector('.wims_status_0'); })();
        if (fait0 || !msg) { aller(suite(c), debut); return; }
        // Refus : raison de WIMS, et ce que Nova en dit (classe qui ne permet pas de passer outre…).
        var f3 = fenetre('alerte', 'r', t('refus-' + c.type, c.n), c.titre);
        cause(f3);
        if (forcer && forcer.getAttribute('data-refus')) f3.corps.appendChild(el('p', '', forcer.getAttribute('data-refus')));
        bouton(f3, t('b-fermer'), 'p', function () { f3.d.close(); }).focus();
        f3.d.addEventListener('close', function () { aller(suite(c), debut); });
      }).catch(function () {
        document.documentElement.classList.remove('nova-occupe');
        erreur(fenetre('alerte', 'r', t('desactiver-' + c.type, c.n), c.titre));
      });
    }

    // Effacer un devoir libre : WIMS ne demande rien.
    function effacerDevoir(c) {
      var f = fenetre('corbeille', 'r', t('effacer-freework', c.n), c.titre);
      f.corps.appendChild(el('p', '', t('fw-effacer')));
      annuler(f).focus();
      bouton(f, t('b-effacer'), 'r', function (b) { b.disabled = true; location.href = c.href; });
    }

    // Effacer une séquence (menu de sa pastille, sequencesEnseignant) : WIMS efface sans rien demander ; Nova demande.
    function effacerSequence(c) {
      var f = fenetre('corbeille', 'r', t('effacer-seq', c.n), c.titre);
      f.corps.appendChild(el('p', '', t('seq-effacer')));
      annuler(f).focus();
      bouton(f, t('b-effacer'), 'r', function (b) { b.disabled = true; location.href = c.href; });
    }

    // Message d'accueil (adm/class/motd) : WIMS efface sans rien demander ; Nova demande (audit C8, 2026-11-14).
    // Lien d'un message (classe ou eleve) ou bouton du formulaire commun (eleves choisis ou tous).
    function effacerMotd(titre, partir) {
      var f = fenetre('corbeille', 'r', titre, '');
      f.corps.appendChild(el('p', '', t('motd-effacer')));
      annuler(f).focus();
      bouton(f, t('b-effacer'), 'r', function (b) { b.disabled = true; partir(); });
    }
    document.addEventListener('click', function (ev) {
      if (ev.defaultPrevented || ev.button !== 0 || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey || !tx.hasAttribute('data-motd-effacer')) return;
      var m = ev.target.closest && ev.target.closest('.wimsbody a.wims_warning[href*="job=delete"], .wimsbody input.wims_warning[type="submit"]');
      if (!m) return;
      var href = m.getAttribute('href') || '';
      var form = m.form;
      if (href ? !/motd/.test(href) : !(form && form.querySelector('input[name="module"][value="adm/class/motd"]'))) return;
      ev.preventDefault();
      if (href) {
        effacerMotd(t(/user=\.CLASS\./.test(href) ? 'motd-classe' : 'motd-eleve'), function () { location.href = m.href; });
        return;
      }
      effacerMotd(t('motd-choix'), function () {
        if (form.requestSubmit) { form.requestSubmit(m); return; }
        var h = document.createElement('input');
        h.type = 'hidden'; h.name = m.name; h.value = m.value;
        form.appendChild(h);
        form.submit();
      });
    }, true);

    document.addEventListener('click', function (ev) {
      if (ev.defaultPrevented || ev.button !== 0 || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey) return;
      var a = ev.target.closest && ev.target.closest('.nova-etat-menu a[href], .nova-statut-actions a[href]');
      if (!a) return;
      var c = contexte(a), genre = c.type && c.n ? flux(c) : null;
      if (!genre) return;
      ev.preventDefault();
      document.dispatchEvent(new CustomEvent('nova-fermer-menus'));
      if (occupe) return;
      occupe = true;
      setTimeout(function () { occupe = false; }, 1500);
      if (genre === 'lire') demander(c);
      else if (genre === 'envoyer') desactiver(c);
      else if (genre === 'seq') effacerSequence(c);
      else effacerDevoir(c);
    });
  }

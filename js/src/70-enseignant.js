
  /* ===== js/src/70-enseignant.js : accueil et listes de l'enseignant (replis des classes d'une structure, cours d'un programme, accueil en cartes, export tableur, messages, choix multiples, pages vides, participants, liste des élèves) ===== */
  /* Accueil d'une structure, enseignant (2026-11-10, utilisateur, maquette A) : bouton « Replier les n classes » à côté de
   * chaque niveau qui a des classes ; replié, il ne reste que les programmes et leurs cours. Choix gardé sur le serveur
   * pour l'enseignant (header.phtml : #nova-replis, .nova_replis_<login>), envoyé à l'accueil en arrière-plan (fetch,
   * 1,2 s après le dernier clic : deux requêtes à moins d'1 s sont mal servies ; aussi au départ de la page). Niveau
   * repéré par le 2e numéro du paramètre class= de ses liens (2945398/1/101 : niveau 1). */
  function replisClasses() {
    var source = document.getElementById('nova-replis');
    var regle = document.getElementById('nova-replis-style');
    if (!source) return;
    var idNiveau = function (li) {
      var liens = li.querySelectorAll('a[href*="class="]');
      for (var i = 0; i < liens.length; i++) {
        var m = /[?&+]class=[0-9]+(?:%2F|\/)([0-9]+)/.exec(liens[i].getAttribute('href') || '');
        if (m) return m[1];
      }
      return '';
    };
    var niveaux = [].filter.call(document.querySelectorAll('.wimsbody ul.wims_subclasses > li'), function (li) {
      return li.querySelector(':scope > .wims_classes_direct_level') && li.querySelector(':scope > ul > li > .wims_classes_direct_class') && idNiveau(li);
    });
    var replies = (source.getAttribute('data-valeur') || '').split('.').filter(function (v) { return /^[0-9]+$/.test(v); });
    var attente = null;
    var envoyer = function (garder) {
      if (attente) { clearTimeout(attente); attente = null; }
      if (!window.fetch) return;
      fetch(lienAccueil('&nova_replis=' + ['n'].concat(replies).join('.')), { credentials: 'same-origin', keepalive: !!garder }).catch(function () { /* choix perdu */ });
    };
    window.addEventListener('pagehide', function () { if (attente) envoyer(true); });
    var texte = function (cle, n) { return (source.getAttribute('data-' + cle + (n === 1 ? '1' : '')) || '').replace('%1', n); };
    niveaux.forEach(function (li, k) {
      var id = idNiveau(li);
      var n = li.querySelectorAll(':scope > ul > li > .wims_classes_direct_class').length;
      var liste = li.querySelector(':scope > ul');
      if (!liste.id) liste.id = 'nova-replis-' + k;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'nova-replis-bouton';
      b.setAttribute('aria-controls', liste.id);
      var poser = function (replie) {
        li.classList.toggle('nova-replie', replie);
        b.setAttribute('aria-expanded', replie ? 'false' : 'true');
        b.textContent = texte(replie ? 'afficher' : 'replier', n);
      };
      poser(replies.indexOf(id) >= 0);
      b.addEventListener('click', function () {
        var replie = !li.classList.contains('nova-replie');
        poser(replie);
        replies = replies.filter(function (v) { return v !== id; });
        if (replie) replies.push(id);
        if (attente) clearTimeout(attente);
        attente = setTimeout(function () { envoyer(false); }, 1200);
      });
      li.querySelector(':scope > .wims_classes_direct_level').insertAdjacentElement('afterend', b);
    });
    if (regle) regle.remove();
  }

  /* Cours d'un programme (accueil d'une structure, arbre des zones ; 2026-11-27, utilisateur) : sur la ligne du programme
   * (CSS), chacun nommé par sa classe, le nom du cours de WIMS en info-bulle. Code d'un cours = code de sa classe + numéro du
   * programme (2945398/1/101/201 : classe 1/101) ; nom de la classe lu dans l'arbre (lien, ou texte d'une classe que
   * l'enseignant ne gère pas, code pris au premier lien en dessous). Nom de WIMS gardé si la classe n'est pas dans l'arbre
   * ou a plusieurs cours dans ce programme. Réglage « Feuilles et examens en liste » : rien. */
  function coursProgramme() {
    if (standard('listes')) return;
    var code = function (a) {
      var m = a && /[?&+]class=([0-9%F\/]+)/.exec(a.getAttribute('href') || '');
      return m ? decodeURIComponent(m[1]) : '';
    };
    Array.prototype.forEach.call(document.querySelectorAll('.wimsbody ul.wims_subclasses'), function (arbre) {
      if (arbre.parentNode.closest('ul.wims_subclasses')) return;
      var classes = {};
      Array.prototype.forEach.call(arbre.querySelectorAll('.wims_classes_direct_class'), function (sp) {
        var a = sp.querySelector(':scope > a');
        var c = code(a);
        if (!a) { c = code(sp.parentNode.querySelector('.wims_classes_direct_course > a')).replace(/\/[0-9]+$/, ''); }
        var nom = (a || sp).textContent.trim();
        if (c && nom) classes[c] = nom;
      });
      Array.prototype.forEach.call(arbre.querySelectorAll('li > .wims_classes_direct_program'), function (pr) {
        var cours = Array.prototype.map.call(pr.parentNode.querySelectorAll(':scope > ul > li > .wims_classes_direct_course > a'), function (a) {
          return { a: a, classe: code(a).replace(/\/[0-9]+$/, '') };
        });
        cours.forEach(function (c) {
          var nom = classes[c.classe];
          var seul = cours.filter(function (d) { return d.classe === c.classe; }).length === 1;
          if (!nom || !seul || c.a.hasAttribute('data-nova-cours')) return;
          c.a.setAttribute('data-nova-cours', c.a.textContent.trim());
          if (!c.a.title) c.a.title = c.a.textContent.trim();
          c.a.textContent = nom;
        });
      });
    });
  }

  // Accueil de l'enseignant en cartes (audit D4, 2026-11-14, utilisateur, maquette B) : bienvenue, échéance, Guide,
  // participants connectés et lien des séquences rangés dans une carte, avant celle des onglets (CSS). Cartes : aspect
  // seul, pas de réglage « thème standard ». Masqués avant son passage (contenu.css) : nova-cartes-pretes les révèle.
  function accueilEnseignantCartes() {
    var racine = document.documentElement;
    try {
      var corps = document.querySelector('.wimsbody');
      // Accueil d'une classe, d'un groupement ou d'un portail : onglets des ressources ou moteur de recherche (classe vide).
      var salut = corps && corps.querySelector(':scope > .wims_greetings');
      if (!salut || !racine.classList.contains('nova-role-prof') || !corps.querySelector(':scope > :is(#widget_supervisor_list, #wims_supervisor_search)')) return;
      var carte = document.createElement('section');
      carte.className = 'nova-carte-classe';
      salut.parentNode.insertBefore(carte, salut);
      // Jusqu'au premier bloc qui n'en fait pas partie : onglets, moteur, message de WIMS (« Pour démarrer rapidement »).
      // « Aucun participant connecté » : div.wims_msg juste après le bouton Guide (sans liste), gardé dans la carte.
      var fin = function (e) {
        if (e.nodeType !== 1) return false;
        if (e.matches('#widget_supervisor_list, #wims_supervisor_search, fieldset, form')) return true;
        if (!e.matches('div.wims_msg')) return false;
        var dernier = carte.lastElementChild;
        return !(dernier && dernier.matches('a.wims_button_help, .wims_greetings') && !e.querySelector('ul, ol'));
      };
      for (var x = carte.nextSibling; x && !fin(x);) {
        var suivant = x.nextSibling;
        if (!(x.nodeType === 1 && x.matches('script, style, template'))) carte.appendChild(x);
        x = suivant;
      }
    } finally {
      racine.classList.add('nova-cartes-pretes');
    }
  }

  /* Liaison tableur (adm/class/userscore job=csv ; audit C2, 2026-11-14, utilisateur, maquette validée) : les deux
   * formulaires en cartes (la phrase de WIMS en tête), le format en boutons accolés (la liste de WIMS reste, cachée),
   * les cases en pastilles groupées (Élèves, Feuilles, Indicateur, Examens…, Autres ; pastilles : CSS sur
   * input[name=csvdownload] + label, sans attendre nova.js), l'envoi de fichier en zone de dépôt. Noms techniques de
   * WIMS (sheet3, examduration2…) remplacés par « Feuille 3 », « Examen 2 », gardés en petit : réglage « textes ».
   * Cartes et pastilles : aspect seul. Formulaires masqués avant son passage (contenu.css), secours 3 s. */
  function exportTableur() {
    var racine = document.documentElement;
    var tx = document.getElementById('nova-export-textes');
    var bas = document.querySelector('.wimsbody form input[name="csvtype"][value="download"]');
    if (!tx || !bas) { racine.classList.add('nova-export-pret'); return; }
    var t = function (k, a) { return (tx.getAttribute('data-' + k) || '').replace('%1', a == null ? '' : a); };
    var el = function (tag, classe, texte) { var e = document.createElement(tag); if (classe) e.className = classe; if (texte != null) e.textContent = texte; return e; };
    var nettoyer = function (x) { return x.replace(/[\s\u00a0:]+$/, '').replace(/^[\s\u00a0]+/, ''); };
    // La phrase de WIMS (nœud texte en tête du formulaire) devient le titre de la carte.
    var intro = function (box) {
      var x = box.firstChild;
      for (; x; x = x.nextSibling) if (x.nodeType === 3 && x.nodeValue.trim()) break;
      if (!x) return;
      var h = el('p', 'nova-export-titre', nettoyer(x.nodeValue.replace(/\s+/g, ' ')));
      box.insertBefore(h, x);
      x.remove();
      // Bouton Aide qui suit la phrase : à côté du titre.
      var aide = h.nextElementSibling;
      if (aide && aide.matches('a.wims_button_help')) h.appendChild(aide);
    };
    try {
      // Titre de page : l'entrée du menu qui mène ici (« Liaison tableur »), absente du menu simplifié : texte de Nova.
      var m = document.querySelector('#wimsmenumodubox a[href*="job=csv"]');
      var h1 = document.querySelector('#wims_modu_title1 > h1.wims_title');
      var titre = m ? m.textContent.trim() : t('titre');
      if (titre && h1 && !standard('textes')) { h1.textContent = titre; document.title = titre; }

      var form1 = bas.form, box1 = form1.querySelector('.wims_form') || form1;
      form1.classList.add('nova-export');
      intro(box1);
      // Format : boutons accolés qui pilotent la liste de WIMS.
      var sel = form1.querySelector('select#csvformat');
      if (sel) {
        var seg = el('span', 'nova-export-format');
        seg.setAttribute('role', 'radiogroup');
        Array.prototype.forEach.call(sel.options, function (o) {
          var b = el('button', '', o.textContent.trim().toUpperCase());
          b.type = 'button';
          b.setAttribute('role', 'radio');
          var maj = function () { Array.prototype.forEach.call(seg.children, function (c, i) { c.setAttribute('aria-checked', sel.selectedIndex === i ? 'true' : 'false'); }); };
          b.addEventListener('click', function () { sel.value = o.value; maj(); sel.dispatchEvent(new Event('change', { bubbles: true })); });
          seg.appendChild(b);
          maj();
        });
        Array.prototype.forEach.call(seg.children, function (c, i) { c.setAttribute('aria-checked', sel.selectedIndex === i ? 'true' : 'false'); });
        sel.hidden = true;
        sel.parentNode.insertBefore(seg, sel);
      }
      // Cases : une rangée par groupe.
      var autres = null, groupes = [];
      Array.prototype.forEach.call(form1.querySelectorAll('.field > ul > li'), function (li) {
        var cases = li.querySelectorAll('input[name="csvdownload"]');
        if (!cases.length) return;
        var b = li.querySelector(':scope > b');
        var g = el('div', 'nova-export-groupe');
        var titre = b ? nettoyer(b.textContent.replace(/\s+/g, ' ')) : (!groupes.length ? t('eleves') : '');
        var puces = el('div', 'nova-export-puces');
        Array.prototype.forEach.call(cases, function (c) {
          var lab = li.querySelector('label[for="' + c.id + '"]');
          puces.appendChild(c);
          if (lab) puces.appendChild(lab);
        });
        if (!titre && cases.length === 1) {
          if (!autres) { autres = el('div', 'nova-export-groupe'); autres.appendChild(el('span', 'nova-export-groupe-titre', t('autres'))); autres.appendChild(el('div', 'nova-export-puces')); }
          while (puces.firstChild) autres.lastChild.appendChild(puces.firstChild);
          li.remove();
          return;
        }
        if (titre) g.appendChild(el('span', 'nova-export-groupe-titre', titre));
        g.appendChild(puces);
        li.textContent = '';
        li.appendChild(g);
        groupes.push(g);
      });
      if (autres) {
        var ul = form1.querySelector('.field > ul');
        if (ul) { var li2 = el('li'); li2.appendChild(autres); ul.appendChild(li2); }
      }
      // Libellés lisibles, nom de WIMS en petit.
      if (!standard('textes')) {
        Array.prototype.forEach.call(form1.querySelectorAll('input[name="csvdownload"]'), function (c) {
          var lab = form1.querySelector('label[for="' + c.id + '"]');
          if (!lab || lab.textContent.trim() !== c.value) return;
          var v = c.value, r;
          var lisible = tx.getAttribute('data-col-' + v) ||
            ((r = /^sheet(?:exo)?(\d+)$/.exec(v)) ? t('feuille', r[1]) :
              (r = /^exam(?:exo|duration)?(\d+)$/.exec(v)) ? t('examen', r[1]) :
                (r = /^average(\d+)$/.exec(v)) ? t('moyenne') + (r[1] !== '1' ? ' ' + r[1] : '') : '');
          if (!lisible) return;
          lab.textContent = lisible + ' ';
          lab.appendChild(el('small', 'nova-export-tech', v));
        });
      }
      // Envoi d'un fichier : zone de dépôt.
      var haut = document.querySelector('.wimsbody form input[name="csvtype"][value="upload"]');
      if (haut) {
        var form2 = haut.form, box2 = form2.querySelector('.wims_form') || form2;
        form2.classList.add('nova-export');
        intro(box2);
        var f = form2.querySelector('input[type="file"]');
        if (f) {
          var zone = el('label', 'nova-depot');
          var ligne = el('span', 'nova-depot-texte', t('deposer') + ' ');
          ligne.appendChild(el('strong', '', t('choisir')));
          var nom = el('span', 'nova-depot-nom');
          nom.setAttribute('aria-live', 'polite');
          f.parentNode.insertBefore(zone, f);
          // Libellé de WIMS (« Fichier de données ») avant le champ : retiré, la zone le remplace.
          var prev = zone.previousSibling;
          if (prev && prev.nodeType === 3 && prev.nodeValue.trim()) prev.remove();
          zone.appendChild(f);
          zone.appendChild(ligne);
          zone.appendChild(nom);
          f.addEventListener('change', function () { nom.textContent = f.files && f.files[0] ? f.files[0].name : ''; zone.classList.toggle('nova-depot-plein', !!nom.textContent); });
          ['dragenter', 'dragover'].forEach(function (k) { zone.addEventListener(k, function () { zone.classList.add('nova-depot-survol'); }); });
          ['dragleave', 'drop'].forEach(function (k) { zone.addEventListener(k, function () { zone.classList.remove('nova-depot-survol'); }); });
        }
        var hr = form2.previousElementSibling;
        if (hr && hr.tagName === 'HR') hr.remove();
      }
    } finally {
      racine.classList.add('nova-export-pret');
    }
  }

  /* Message d'accueil (adm/class/motd ; audit C2, 2026-11-14, utilisateur, maquette validée) : les boutons de chaque
   * élève (Modifier, Effacer, Écrire une alerte), empilés dans la dernière colonne, rangés dans un menu « ... » qui
   * s'ouvre dans la cellule (le tableau défile : pas de menu flottant). Réglage « Tableaux du thème standard ». */
  function motdActions() {
    var tx = document.getElementById('nova-confirm-textes');
    var table = document.getElementById('TABLE_userlist');
    if (!tx || !tx.hasAttribute('data-motd-actions') || !table || !table.tBodies[0] || standard('tableaux')) return;
    var menus = [];
    Array.prototype.forEach.call(table.tBodies[0].rows, function (tr) {
      var td = tr.cells[tr.cells.length - 1];
      var liens = td ? td.querySelectorAll('a.wims_button') : [];
      if (liens.length < 2) return;
      var nom = tr.cells[1] ? tr.cells[1].textContent.replace(/\s+/g, ' ').trim() : '';
      var d = document.createElement('details');
      d.className = 'nova-actions';
      var s = document.createElement('summary');
      s.className = 'nova-actions-bouton';
      s.setAttribute('aria-label', tx.getAttribute('data-motd-actions').replace('%1', nom));
      s.title = s.getAttribute('aria-label');
      s.textContent = '\u22ef';
      var liste = document.createElement('div');
      liste.className = 'nova-actions-liste';
      Array.prototype.forEach.call(liens, function (a) { liste.appendChild(a); });
      d.appendChild(s);
      d.appendChild(liste);
      td.textContent = '';
      td.appendChild(d);
      menus.push(d);
      d.addEventListener('toggle', function () {
        if (d.open) menus.forEach(function (m) { if (m !== d) m.open = false; });
      });
    });
    if (!menus.length) return;
    document.addEventListener('click', function (e) { menus.forEach(function (m) { if (m.open && !m.contains(e.target)) m.open = false; }); });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      menus.forEach(function (m) { if (m.open) { m.open = false; m.querySelector('summary').focus(); } });
    });
  }

  /* Listes à choix multiples (select multiple : Statistique d'activité, Évaluation des activités… ; audit C2,
   * 2026-11-14, utilisateur, maquette validée) : une liste de cases avec « Tout cocher », qui pilote la liste de WIMS,
   * cachée et toujours envoyée par le formulaire. Pas les listes à déplacer de WIMS (double-clic, boutons >>).
   * Réglage « Feuilles et examens en liste ». */
  function choixMultiples() {
    var tx = document.getElementById('nova-choix-textes');
    if (!tx || standard('listes')) return;
    var n = 0;
    Array.prototype.forEach.call(document.querySelectorAll('.wimsbody select[multiple]:not([ondblclick])'), function (sel) {
      if (sel.hidden || sel.style.visibility === 'hidden' || sel.options.length < 2 || sel.options.length > 80) return;
      n++;
      var boite = document.createElement('div');
      boite.className = 'nova-choix';
      var tete = document.createElement('div');
      tete.className = 'nova-choix-tete';
      var tout = document.createElement('button');
      tout.type = 'button';
      tout.className = 'nova-choix-tout';
      tete.appendChild(tout);
      var liste = document.createElement('div');
      liste.className = 'nova-choix-liste';
      liste.setAttribute('role', 'group');
      var lab = sel.id ? document.querySelector('label[for="' + sel.id + '"]') : null;
      if (lab) {
        if (!lab.id) lab.id = 'nova-choix-' + n;
        liste.setAttribute('aria-labelledby', lab.id);
        lab.removeAttribute('for');
      }
      var cases = Array.prototype.map.call(sel.options, function (o) {
        var l = document.createElement('label');
        l.className = 'nova-choix-option';
        var c = document.createElement('input');
        c.type = 'checkbox';
        c.checked = o.selected;
        c.addEventListener('change', function () { o.selected = c.checked; majTout(); sel.dispatchEvent(new Event('change', { bubbles: true })); });
        var sp = document.createElement('span');
        sp.textContent = o.textContent.trim();
        l.appendChild(c);
        l.appendChild(sp);
        liste.appendChild(l);
        return c;
      });
      var groupes = null;
      function majTout() {
        var toutes = cases.every(function (c) { return c.checked; });
        tout.textContent = tx.getAttribute(toutes ? 'data-rien' : 'data-tout');
        tout.setAttribute('aria-pressed', toutes ? 'true' : 'false');
        if (groupes) groupes.forEach(function (f) { f(); });
      }
      tout.addEventListener('click', function () {
        var cocher = !cases.every(function (c) { return c.checked; });
        cases.forEach(function (c, i) { c.checked = cocher; sel.options[i].selected = cocher; });
        majTout();
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      });
      majTout();
      // Page Notes (showsheet : feuilles « 3 », examens « E3 ») : « Cocher les examens » / « Décocher les examens », idem
      // pour les feuilles (2026-11-27, utilisateur ; avant : « Examens seulement ») : cochent ou décochent un groupe sans
      // toucher à l'autre ; « Décocher » quand tout le groupe est coché.
      var valeurs = Array.prototype.map.call(sel.options, function (o) { return o.value; });
      var estExamen = function (v) { return /^E\d+$/.test(v); };
      var groupes = [];
      if (valeurs.some(estExamen) && valeurs.some(function (v) { return /^\d+$/.test(v); })) {
        [['examens', 'Exams', true], ['feuilles', 'Worksheets', false]].forEach(function (r) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'nova-choix-tout nova-choix-seuls';
          var dans = function (i) { return estExamen(valeurs[i]) === r[2]; };
          var plein = function () { return cases.every(function (c, i) { return !dans(i) || c.checked; }); };
          b.addEventListener('click', function () {
            var cocher = !plein();
            cases.forEach(function (c, i) { if (dans(i)) { c.checked = cocher; sel.options[i].selected = cocher; } });
            majTout();
            sel.dispatchEvent(new Event('change', { bubbles: true }));
          });
          groupes.push(function () {
            var p = plein();
            b.textContent = tx.getAttribute('data-' + r[0] + (p ? '-decocher' : '-cocher')) || ((p ? 'Clear ' : 'Select ') + r[1].toLowerCase());
            b.setAttribute('aria-pressed', p ? 'true' : 'false');
          });
          tete.appendChild(b);
        });
        majTout();
      }
      boite.appendChild(tete);
      boite.appendChild(liste);
      sel.hidden = true;
      sel.parentNode.insertBefore(boite, sel.nextSibling);
    });
  }

  /* Pages vides de l'enseignant (livret sans compétence, aucune variable technique ; audit C2, 2026-11-14) : le texte
   * de WIMS dans une carte, avec l'action du menu qui la remplit (« Nouvelle compétence », « Ajouter une variable
   * technique » : lien job=add… du module). Carte : aspect seul. */
  function pagesVides() {
    var corps = document.querySelector('.wimsbody');
    if (!corps || !document.documentElement.classList.contains('nova-role-prof')) return;
    // Module de la page : lien d'aide (dans la barre du haut au démarrage, déplacé ensuite dans le menu).
    var aide = document.querySelector('a[href*="cmd=help"][href*="module=adm%2Fclass%2F"]');
    var mod = aide && /module=adm%2Fclass%2F(livret|techvar)\b/.exec(aide.getAttribute('href') || '');
    if (!mod) return;
    var ici = corps.querySelector(':scope > .wims_content') || corps;
    var texte = null, autre = false;
    Array.prototype.forEach.call(ici.childNodes, function (x) {
      if (x.nodeType === 3) { if (x.nodeValue.trim()) { if (texte) autre = true; texte = x; } return; }
      if (x.nodeType !== 1 || ici !== corps) { if (x.nodeType === 1) autre = true; return; }
      if (!x.matches('script, style, template, br, .wimstrap, #wims_class, #wimsmenumodubox, .nova-ariane, [hidden], [id^="nova-"]')) autre = true;
    });
    if (!texte || autre || texte.nodeValue.trim().length > 200) return;
    var carte = document.createElement('section');
    carte.className = 'nova-page-vide';
    var rond = document.createElement('span');
    rond.className = 'nova-page-vide-ico';
    rond.setAttribute('aria-hidden', 'true');
    carte.appendChild(rond);
    var p = document.createElement('p');
    p.textContent = texte.nodeValue.trim();
    carte.appendChild(p);
    var ajout = document.querySelector('#wimsmenumodubox a[href*="module=adm%2Fclass%2F' + mod[1] + '"][href*="job=add"], .wimsmenu a[href*="module=adm%2Fclass%2F' + mod[1] + '"][href*="job=add"]');
    if (ajout) {
      var b = document.createElement('a');
      b.className = 'wims_button';
      b.href = ajout.href;
      b.textContent = ajout.textContent.trim();
      carte.appendChild(b);
    }
    ici.insertBefore(carte, texte);
    texte.remove();
  }


  /* Participant precedent / suivant au clavier (2026-11-25, utilisateur) : sur les pages de WIMS qui portent les entrees
   * « Part. precedent » / « Part. suivant » du menu (scripts/adm/class/getnextuser : detail des examens, des notes, scores
   * bruts, fiche du participant, activite, travaux libres, variables techniques), fleche gauche / droite suit le lien.
   * Rien quand on ecrit (champ, liste, editeur), avec une touche de modification, ni quand la fleche fait defiler un bloc
   * plus large que lui (tableau large). aria-keyshortcuts sur les liens. */
  function participantsFleches() {
    var prec = document.querySelector('a.prev_participant'), suiv = document.querySelector('a.next_participant');
    if (!prec && !suiv) return;
    if (prec) prec.setAttribute('aria-keyshortcuts', 'ArrowLeft');
    if (suiv) suiv.setAttribute('aria-keyshortcuts', 'ArrowRight');
    var defile = function (el) {
      for (; el && el.nodeType === 1 && el !== document.body && el !== document.documentElement; el = el.parentNode) {
        if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true;
      }
      return false;
    };
    var parti = false;
    document.addEventListener('keydown', function (e) {
      if (parti || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.isComposing) return;
      var lien = e.key === 'ArrowLeft' ? prec : e.key === 'ArrowRight' ? suiv : null;
      if (!lien || !lien.isConnected) return;
      var t = e.target;
      if (t && t.closest && t.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"]), .cm-editor, [role="slider"], [role="tablist"], [role="menu"], [role="listbox"], dialog[open], .nova-dialogue')) return;
      if (defile(t)) return;
      e.preventDefault();
      parti = true;
      lien.click();
    });
  }

  /* Liste des eleves (2026-11-25, utilisateur ; maquette 1 du Detail des examens) : sur toute page de l'enseignant qui a
   * « Part. precedent / suivant » (scripts/adm/class/getnextuser : detail des examens, des notes, scores bruts, fiche du
   * participant, activite, travaux libres, variables techniques ; les memes que participantsFleches), colonne fixe a droite
   * de l'ecran, seulement s'il est assez large (contenu.css, html.nova-eleves-colonne) : recherche sans accents, eleve
   * affiche en accent, rappel des fleches. Eleves lus par _widgets/eleves-liste.phtml (#nova-eleves) ; lien = celui de
   * « Part. suivant » de WIMS, autre valeur de son dernier parametre (checkuser, getuser, getraw, user, userv selon la
   * page). Rien avec un seul eleve. */
  function elevesListe() {
    var source = document.getElementById('nova-eleves');
    var suiv = document.querySelector('a.next_participant'), prec = document.querySelector('a.prev_participant');
    var modele = (suiv || prec) ? (suiv || prec).getAttribute('href') : '';
    var param = /[?&]\+?([A-Za-z_]+)=[^&#]*$/.exec(modele);
    if (!source || !param || source.children.length < 2 || document.getElementById('nova-xd-liste')) return;
    var tx = document.getElementById('nova-xd-textes');
    var texte = function (k, defaut) { return (tx && tx.getAttribute('data-' + k)) || defaut; };
    var courant = source.getAttribute('data-courant') || '';
    var MARQUES = new RegExp('[' + String.fromCharCode(768) + '-' + String.fromCharCode(879) + ']', 'g');
    var plat = function (s) { return (s || '').normalize('NFD').replace(MARQUES, '').toLowerCase(); };
    var lien = function (login) { return modele.replace(/=[^&#=]*$/, '=' + encodeURIComponent(login)); };
    var el = function (tag, classe, contenu) {
      var e = document.createElement(tag);
      if (classe) e.className = classe;
      if (contenu !== undefined && contenu !== null) e.textContent = contenu;
      return e;
    };
    var aside = el('aside', 'nova-xd-liste');
    aside.id = 'nova-xd-liste';
    aside.setAttribute('aria-label', texte('eleves', 'Students'));
    var tete = el('div', 'nova-xd-liste-tete');
    tete.appendChild(el('span', '', texte('eleves', 'Students')));
    tete.appendChild(el('span', '', String(source.children.length)));
    aside.appendChild(tete);
    var cherche = el('input', 'nova-xd-chercher');
    cherche.type = 'search';
    cherche.placeholder = texte('chercher', 'Search for a student');
    cherche.setAttribute('aria-label', cherche.placeholder);
    aside.appendChild(cherche);
    var ul = el('ul');
    Array.prototype.forEach.call(source.children, function (li) {
      var login = li.getAttribute('data-login');
      var nom = (li.textContent || '').trim() || login;
      var item = el('li');
      var a = el('a', '', nom);
      a.href = lien(login);
      a.title = nom;
      item.setAttribute('data-plat', plat(nom + ' ' + login));
      if (login === courant) a.setAttribute('aria-current', 'page');
      item.appendChild(a);
      ul.appendChild(item);
    });
    aside.appendChild(ul);
    var aucun = el('p', 'nova-xd-aucun', texte('aucun', 'No student found.'));
    aucun.hidden = true;
    aside.appendChild(aucun);
    var touches = el('p', 'nova-xd-touches');
    touches.appendChild(el('kbd', '', String.fromCharCode(8592)));
    touches.appendChild(document.createTextNode(' '));
    touches.appendChild(el('kbd', '', String.fromCharCode(8594)));
    touches.appendChild(document.createTextNode(' ' + texte('touches', 'previous / next student')));
    aside.appendChild(touches);
    cherche.addEventListener('input', function () {
      var q = plat(cherche.value).trim(), vus = 0;
      Array.prototype.forEach.call(ul.children, function (li) {
        var ok = !q || li.getAttribute('data-plat').indexOf(q) >= 0;
        li.hidden = !ok;
        if (ok) vus++;
      });
      aucun.hidden = vus > 0;
    });
    cherche.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      var premier = ul.querySelector('li:not([hidden]) a');
      if (premier) { e.preventDefault(); premier.click(); }
    });
    document.body.appendChild(aside);
    document.documentElement.classList.add('nova-eleves-colonne');
    requestAnimationFrame(function () {
      var ici = ul.querySelector('a[aria-current]');
      if (ici && ul.clientHeight) ul.scrollTop = ici.parentNode.offsetTop - ul.clientHeight / 2 + ici.offsetHeight / 2;
    });
  }

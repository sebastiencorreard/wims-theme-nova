
  /* ===== js/src/77-configuration.js : configuration de la classe (restriction d'accès, liens de connexion, cartes de la configuration, sécurité, configuration globale, capacité, Réglages de Nova d'une structure, zones dépendantes) ===== */
  /* Restriction d'accès d'une classe (adm/class/config, job=access ; 2026-11-10, utilisateur, maquette A) : formulaire au-dessus
   * du champ de WIMS (accessdef), qui passe dans « Réglage expert » replié. Heures interdites chaque jour (une plage qui passe
   * minuit = deux lignes), périodes entre deux dates, portée « class » ou « class exercise ». Lignes de Nova entre
   * « # Nova : debut » et « # Nova : fin », EN TÊTE du champ (WIMS applique la première ligne qui convient) ; une règle en
   * double n'est écrite qu'une fois (utilisateur). Au chargement, les lignes de ce format écrites à la main sont reprises
   * dans le formulaire, sauf s'il existe une règle d'accès sans « ! » (les remonter en tête en changerait le sens).
   * Sémantique de WIMS (src/lines.c, checkhostt) : « > » et « < » comparent la date du jour, jokers remplacés par
   * l'heure courante, fin comprise à la minute près ; pas de jour de la semaine. Réglage « textes » : champ de WIMS seul. */
  function accesClasse() {
    var zone = document.getElementById('accessdef');
    var gab = document.getElementById('nova-acces');
    if (!zone || !gab || !zone.form || document.querySelector('.nova-acces') || standard('textes')) return;
    var t = function (c) { return gab.getAttribute('data-' + c) || ''; };
    var DEBUT = '# Nova : debut', FIN = '# Nova : fin';
    var RE = /^\s*(class(?:\s+exercise)?)\s*:\s*!\s*>(\*{8}|\d{8})\.(\d\d:\d\d)\s+<(\*{8}|\d{8})\.(\d\d:\d\d)\s*$/i;
    var etat = { plages: [], periodes: [], portee: 'class' };
    var norm = function (l) { return l.trim().replace(/\s+/g, ' ').toLowerCase(); };
    var dateIso = function (d) { return d.slice(0, 4) + '-' + d.slice(4, 6) + '-' + d.slice(6, 8); };
    // Champ -> lignes de Nova (à reprendre) et lignes à la main (gardées) ; absorber : reprendre aussi les lignes à la main.
    var lire = function (absorber) {
      var lignes = zone.value.split(/\r?\n/), nova = [], main = [], dans = false;
      lignes.forEach(function (l) {
        var s = l.trim();
        if (s === DEBUT) { dans = true; return; }
        if (s === FIN) { dans = false; return; }
        (dans ? nova : main).push(l);
      });
      var accepte = main.some(function (l) { var s = l.trim(); return s && s[0] !== '#' && /:/.test(s) && !/^[^:]*:\s*!/.test(s); });
      var reprises = nova.filter(function (l) { return RE.test(l); });
      var portee = reprises.length ? RE.exec(reprises[0])[1].replace(/\s+/g, ' ').toLowerCase() : null;
      if (absorber && !accepte) {
        main = main.filter(function (l) {
          var m = RE.exec(l);
          if (!m) return true;
          var p = m[1].replace(/\s+/g, ' ').toLowerCase();
          if (portee === null) portee = p;
          if (p !== portee) return true;
          reprises.push(l);
          return false;
        });
      }
      var jours = [], periodes = [];
      reprises.forEach(function (l) {
        var m = RE.exec(l);
        if (m[2] === '********' && m[4] === '********') jours.push({ de: m[3], a: m[5] });
        else if (/^\d{8}$/.test(m[2]) && /^\d{8}$/.test(m[4])) periodes.push({ d1: dateIso(m[2]), h1: m[3], d2: dateIso(m[4]), h2: m[5] });
        else main.push(l);   // jokers mêlés : laissés tels quels
      });
      // Plage qui passe minuit : « de X à 23:59 » + « de 00:00 à Y » = « de X à Y ».
      var plages = [];
      jours.forEach(function (p) {
        if (p.a === '23:59' && p.de !== '00:00') {
          var suite = jours.filter(function (q) { return q.de === '00:00' && q.a !== '23:59' && !q.pris; })[0];
          if (suite) { suite.pris = true; plages.push({ de: p.de, a: suite.a }); return; }
        }
        if (!p.pris) plages.push({ de: p.de, a: p.a });
      });
      plages = plages.filter(function (p) { return !jours.some(function (q) { return q.pris && q.de === p.de && q.a === p.a; }) || p.de !== '00:00'; });
      etat = { plages: plages, periodes: periodes, portee: portee === 'class exercise' ? 'class exercise' : 'class' };
      while (main.length && !main[main.length - 1].trim()) main.pop();
      return main;
    };
    var main = lire(true);
    var valide = function (p) { return p.d1 && p.d2 && (p.d1 + (p.h1 || '00:00')) < (p.d2 + (p.h2 || '23:59')); };
    var generer = function () {
      var pre = etat.portee + ':! ', L = [];
      etat.plages.forEach(function (p) {
        if (!p.de || !p.a || p.de === p.a) return;
        if (p.de < p.a) L.push(pre + '>********.' + p.de + ' <********.' + p.a);
        else { L.push(pre + '>********.' + p.de + ' <********.23:59'); L.push(pre + '>********.00:00 <********.' + p.a); }
      });
      etat.periodes.forEach(function (p) {
        if (valide(p)) L.push(pre + '>' + p.d1.replace(/-/g, '') + '.' + (p.h1 || '00:00') + ' <' + p.d2.replace(/-/g, '') + '.' + (p.h2 || '23:59'));
      });
      return L;
    };
    // Écrit le champ : bloc Nova puis lignes à la main, chaque règle une seule fois (commentaires et lignes vides gardés).
    var ecrire = function () {
      var vues = {}, sortie = [];
      var ajouter = function (l) {
        var s = l.trim();
        if (s && s[0] !== '#') { var k = norm(s); if (vues[k]) return; vues[k] = true; }
        sortie.push(l);
      };
      var L = generer();
      if (L.length) { sortie.push(DEBUT); L.forEach(ajouter); sortie.push(FIN); }
      main.forEach(ajouter);
      zone.value = sortie.join('\n');
      return L;
    };
    var heure = function (h) { var m = /^(\d\d):(\d\d)$/.exec(h || ''); return m ? (+m[1]) + ' h' + (m[2] === '00' ? '' : ' ' + m[2]) : ''; };
    var date = function (d) { return d ? d.split('-').reverse().join('/') : ''; };
    var remplir = function (txt, v) { return v.reduce(function (s, x, i) { return s.replace('%' + (i + 1), x); }, txt); };

    var el = function (tag, classe, texte) { var e = document.createElement(tag); if (classe) e.className = classe; if (texte) e.textContent = texte; return e; };
    var croix = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
    var plus = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/><path d="M12 5v14"/></svg>';
    var bouton = function (classe, texte, icone) { var b = el('button', classe); b.type = 'button'; b.innerHTML = icone || ''; b.appendChild(document.createTextNode(texte)); return b; };
    var champ = function (type, valeur, etiquette, id) {
      var i = el('input', 'nova-acces-champ'); i.type = type; i.value = valeur || ''; if (id) i.id = id; if (etiquette) i.setAttribute('aria-label', etiquette); return i;
    };
    var label = function (pour, texte) { var l = el('label', '', texte); l.htmlFor = pour; return l; };
    var carte = function (titre, aide) {
      var f = el('fieldset', 'nova-acces-carte'); f.appendChild(el('legend', '', titre));
      if (aide) f.appendChild(el('p', 'nova-acces-aide', aide));
      return f;
    };
    var racine = el('div', 'nova-acces');
    var cJour = carte(t('titre-jour'), t('aide-jour')), lJour = el('div', 'nova-acces-liste');
    var bJour = el('div', 'nova-acces-actions');
    var addPlage = bouton('wims_button wims_secondary_button', t('ajouter-plage'), plus), nuit = bouton('wims_button wims_secondary_button', t('nuit'));
    bJour.appendChild(addPlage); bJour.appendChild(nuit);
    cJour.appendChild(lJour); cJour.appendChild(bJour);
    var cPer = carte(t('titre-periodes'), t('aide-periodes')), lPer = el('div', 'nova-acces-liste');
    var addPer = bouton('wims_button wims_secondary_button', t('ajouter-periode'), plus);
    var bPer = el('div', 'nova-acces-actions'); bPer.appendChild(addPer);
    cPer.appendChild(lPer); cPer.appendChild(bPer);
    var cPortee = carte(t('titre-portee')), choix = el('div', 'nova-acces-choix');
    [['class', t('tout')], ['class exercise', t('exo')]].forEach(function (c, k) {
      var l = el('label'), r = el('input'); r.type = 'radio'; r.name = 'nova_acces_portee'; r.value = c[0]; r.id = 'nova-acces-portee-' + k;
      l.htmlFor = r.id; l.appendChild(r); l.appendChild(document.createTextNode(' ' + c[1])); choix.appendChild(l);
    });
    cPortee.appendChild(choix);
    var cRes = carte(t('titre-resume')), resume = el('p', 'nova-acces-resume');
    var dLignes = el('details', 'nova-acces-lignes'), pre = el('pre');
    dLignes.appendChild(el('summary', '', t('lignes'))); dLignes.appendChild(pre);
    cRes.appendChild(resume); cRes.appendChild(dLignes);
    [cJour, cPer, cPortee, cRes].forEach(function (c) { racine.appendChild(c); });

    // Le champ de WIMS (libellé, Aide, zone) dans « Réglage expert », replié.
    var expert = el('details', 'nova-acces-expert'), resumeExpert = el('summary');
    expert.appendChild(resumeExpert);
    expert.appendChild(el('p', 'nova-acces-aide', t('expert-aide')));
    var lab = zone.form.querySelector('label[for="accessdef"]');
    var aideWims = zone.form.querySelector('a[href*="accessconf"]');
    var bloc = zone.closest('.wimscenter') || zone;
    var place = lab || bloc;
    place.parentNode.insertBefore(racine, place);
    if (lab) { var tete = el('div', 'nova-acces-tete'); tete.appendChild(lab); if (aideWims) tete.appendChild(aideWims); expert.appendChild(tete); }
    expert.appendChild(bloc);
    racine.appendChild(expert);

    var afficher = function () {
      lJour.textContent = ''; lPer.textContent = '';
      etat.plages.forEach(function (p, i) {
        var li = el('div', 'nova-acces-ligne');
        var de = champ('time', p.de, '', 'nova-acces-de-' + i), a = champ('time', p.a, '', 'nova-acces-a-' + i);
        li.appendChild(label(de.id, t('de'))); li.appendChild(de); li.appendChild(label(a.id, t('a'))); li.appendChild(a);
        var note = el('span', 'nova-acces-note', t('lendemain')); note.hidden = !(p.de && p.a && p.de > p.a); li.appendChild(note);
        de.addEventListener('change', function () { p.de = de.value; note.hidden = !(p.de && p.a && p.de > p.a); maj(); });
        a.addEventListener('change', function () { p.a = a.value; note.hidden = !(p.de && p.a && p.de > p.a); maj(); });
        var x = bouton('nova-acces-retirer', '', croix); x.setAttribute('aria-label', t('retirer-plage')); x.title = t('retirer-plage');
        x.addEventListener('click', function () { etat.plages.splice(i, 1); afficher(); maj(); });
        li.appendChild(x); lJour.appendChild(li);
      });
      etat.periodes.forEach(function (p, i) {
        var li = el('div', 'nova-acces-ligne');
        var d1 = champ('date', p.d1, '', 'nova-acces-du-' + i), h1 = champ('time', p.h1, t('heure-debut'));
        var d2 = champ('date', p.d2, '', 'nova-acces-au-' + i), h2 = champ('time', p.h2, t('heure-fin'));
        [[d1.id, t('du'), d1, h1], [d2.id, t('au'), d2, h2]].forEach(function (g) {
          var moitie = el('span', 'nova-acces-moitie');
          moitie.appendChild(label(g[0], g[1])); moitie.appendChild(g[2]); moitie.appendChild(g[3]);
          li.appendChild(moitie);
        });
        var note = el('span', 'nova-acces-note', t('incomplet'));
        var verifier = function () { note.hidden = valide(p); };
        verifier(); li.appendChild(note);
        [[d1, 'd1'], [h1, 'h1'], [d2, 'd2'], [h2, 'h2']].forEach(function (c) { c[0].addEventListener('change', function () { p[c[1]] = c[0].value; verifier(); maj(); }); });
        var x = bouton('nova-acces-retirer', '', croix); x.setAttribute('aria-label', t('retirer-periode')); x.title = t('retirer-periode');
        x.addEventListener('click', function () { etat.periodes.splice(i, 1); afficher(); maj(); });
        li.appendChild(x); lPer.appendChild(li);
      });
      choix.querySelectorAll('input').forEach(function (r) { r.checked = r.value === etat.portee; });
    };
    var maj = function () {
      var L = ecrire();
      pre.textContent = L.join('\n');
      dLignes.hidden = !L.length;
      var morceaux = etat.plages.filter(function (p) { return p.de && p.a && p.de !== p.a; }).map(function (p) {
        return remplir(t(p.de > p.a ? 'chaque-jour-lendemain' : 'chaque-jour'), [heure(p.de), heure(p.a)]);
      }).concat(etat.periodes.filter(valide).map(function (p) {
        return remplir(t('periode'), [date(p.d1), heure(p.h1 || '00:00'), date(p.d2), heure(p.h2 || '23:59')]);
      }));
      var vus = {};
      morceaux = morceaux.filter(function (m) { if (vus[m]) return false; vus[m] = true; return true; });
      resume.textContent = morceaux.length ? remplir(t(etat.portee === 'class' ? 'resume-tout' : 'resume-exo'), [morceaux.join(', ')]) : t('aucune');
      var regles = {};
      L.forEach(function (l) { regles[norm(l)] = 'nova'; });
      main.forEach(function (l) { var s = l.trim(); if (s && s[0] !== '#' && !regles[norm(s)]) regles[norm(s)] = 'main'; });
      var n = Object.keys(regles).filter(function (k) { return regles[k] === 'main'; }).length;
      resumeExpert.textContent = n ? remplir(t('expert-n'), [String(n)]) : t('expert');
    };
    addPlage.addEventListener('click', function () { etat.plages.push({ de: '12:00', a: '14:00' }); afficher(); maj(); });
    nuit.addEventListener('click', function () { etat.plages.push({ de: '20:30', a: '07:00' }); afficher(); maj(); });
    addPer.addEventListener('click', function () {
      var j = new Date(), iso = function (x) { return x.getFullYear() + '-' + ('0' + (x.getMonth() + 1)).slice(-2) + '-' + ('0' + x.getDate()).slice(-2); };
      var fin = new Date(j.getTime() + 7 * 864e5);
      etat.periodes.push({ d1: iso(j), h1: '00:00', d2: iso(fin), h2: '23:59' }); afficher(); maj();
    });
    choix.addEventListener('change', function (e) { if (e.target.name === 'nova_acces_portee') { etat.portee = e.target.value; maj(); } });
    // Champ modifié à la main : les lignes de Nova y sont relues, le reste gardé.
    zone.addEventListener('change', function () { main = lire(false); afficher(); maj(); });
    zone.form.addEventListener('submit', function (e) {
      if (document.activeElement === zone) main = lire(false);
      ecrire();
      // « Enregistrer » (pas « Abandonner ») : la page suivante propose de propager (2026-11-10, utilisateur).
      if (e.submitter && e.submitter.name === 'save') { try { sessionStorage.setItem('nova-acces-enregistre', String(Date.now())); } catch (x) { /* sans stockage */ } }
    });
    afficher(); maj();
    propagerAcces(racine);
  }

  /* Après l'enregistrement d'une restriction d'accès sur une structure (portail, groupement, niveau ; 2026-11-10,
   * utilisateur, maquette) : message « enregistrée », et, si des zones dépendantes ont une autre restriction
   * (header.phtml, #nova-ecarts-acces, propager.sh … acces ecarts), proposition de la leur appliquer. L'application passe
   * par la propagation de WIMS (job=propagate, propagate=access : access.conf recopié tel quel), en arrière-plan. */
  function propagerAcces(racine) {
    var quand = null;
    try { quand = +sessionStorage.getItem('nova-acces-enregistre'); sessionStorage.removeItem('nova-acces-enregistre'); } catch (e) { quand = null; }
    if (!quand || Date.now() - quand > 120000) return;
    var liste = document.getElementById('nova-ecarts-acces');
    var t = function (c) { return liste ? liste.getAttribute('data-' + c) || '' : ''; };
    var message = function (texte, alerte) {
      var m = document.createElement('div');
      m.className = 'wims_msg ' + (alerte ? 'alert' : 'success');
      m.setAttribute('role', 'status');
      m.textContent = texte;
      return m;
    };
    if (!liste || !t('enregistre')) return;
    var ok = message(t('enregistre'));
    racine.parentNode.insertBefore(ok, racine);
    var zones = liste.querySelectorAll('li');
    var n = zones.length;
    if (!n) return;
    var boite = document.createElement('div');
    boite.className = 'nova-acces-propager';
    var q = document.createElement('p');
    q.className = 'nova-acces-propager-titre';
    q.textContent = n === 1 ? t('question1') : t('question').replace('%1', n);
    var texte = document.createElement('p');
    texte.textContent = t('texte');
    var det = document.createElement('details');
    var som = document.createElement('summary');
    som.textContent = t('voir');
    var ul = document.createElement('ul');
    zones.forEach(function (li) { var x = document.createElement('li'); x.textContent = li.textContent; ul.appendChild(x); });
    det.appendChild(som); det.appendChild(ul);
    var actions = document.createElement('div');
    actions.className = 'nova-acces-actions';
    var oui = document.createElement('button');
    oui.type = 'button'; oui.className = 'wims_button';
    oui.textContent = n === 1 ? t('appliquer1') : t('appliquer').replace('%1', n);
    var non = document.createElement('button');
    non.type = 'button'; non.className = 'wims_button wims_secondary_button';
    non.textContent = t('non');
    actions.appendChild(oui); actions.appendChild(non);
    [q, texte, det, actions].forEach(function (x) { boite.appendChild(x); });
    racine.parentNode.insertBefore(boite, racine);
    non.addEventListener('click', function () { boite.remove(); });
    oui.addEventListener('click', function () {
      oui.disabled = non.disabled = true;
      oui.textContent = t('attente');
      var fin = function (reussi) { boite.replaceWith(message(reussi ? (n === 1 ? t('fait1') : t('fait').replace('%1', n)) : t('erreur'), !reussi)); };
      if (!window.fetch) { fin(false); return; }
      setTimeout(function () {
        fetch(lienSession('&cmd=reply&job=propagate&propagate=access&confirm=1'), { credentials: 'same-origin' })
          .then(function (r) { return r.text(); })
          .then(function (html) { fin(/wims_msg success/.test(html)); })
          .catch(function () { fin(false); });
      }, 1000);
    });
  }

  /* Liens de connexion (scripts/adm/class/links.phtml, page Liens de connexion de la configuration ; 2026-11-10,
   * maquette A, utilisateur) : une carte par lien (Lien pour vous, pour vos eleves, pour les enseignants, inscription
   * des enseignants), le lien entier dans un champ et un bouton Copier ; QR code de WIMS dans la carte des eleves ;
   * numero de la classe dans sa carte. Liste de WIMS reconnue a ses liens (texte = adresse) ; un lien inconnu : rien
   * n'est change. Reglage standard : textes. Textes : header.phtml #nova-liens-textes. */
  function liensConnexion() {
    var t = document.getElementById('nova-liens-textes');
    var corps = document.querySelector('.wimsbody');
    if (!t || !corps) return;
    var source = corps.querySelector('ul.nova-liens-source');
    if (standard('textes')) return;
    var tx = function (k) { return t.getAttribute('data-' + k) || ''; };
    var dec = function (h) { try { return decodeURIComponent(h); } catch (e) { return h; } };
    var role = function (h) {
      h = dec(dec(h));
      if (/type=authsupervisor/.test(h)) return 'vous';
      if (/module=adm\/class\/reguser/.test(h)) return 'insc';
      if (/authtype=teacher/.test(h)) return 'ens';
      if (/type=authparticipant/.test(h)) return /subclass=yes/.test(h) ? 'eleves' : 'ens';
      if (/[?&]enter=/.test(h)) return 'eleves';
      return '';
    };
    var liste = null, items = [];
    Array.prototype.some.call(corps.querySelectorAll('ul'), function (ul) {
      var lis = Array.prototype.filter.call(ul.children, function (li) { return li.tagName === 'LI'; });
      if (!lis.length || lis.length > 6) return false;
      var res = lis.map(function (li) {
        var a = li.querySelector('a[href]');
        if (!a || a.textContent.trim() !== a.getAttribute('href').trim()) return null;
        var r = role(a.getAttribute('href'));
        return r ? { li: li, href: a.href, role: r } : null;
      });
      if (res.some(function (x) { return !x; }) || !res.some(function (x) { return x.role === 'vous' || x.role === 'eleves'; })) return false;
      liste = ul; items = res;
      return true;
    });
    if (!liste || source) return;
    var structure = /^[234]$/.test(t.getAttribute('data-type') || '') || items.some(function (x) { return x.role === 'ens' || x.role === 'insc'; });
    var icones = {
      vous: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
      eleves: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><path d="M16 3.128a4 4 0 0 1 0 7.744"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/>',
      ens: '<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',
      insc: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" x2="19" y1="8" y2="14"/><line x1="22" x2="16" y1="11" y2="11"/>',
      numero: '<line x1="4" x2="20" y1="9" y2="9"/><line x1="4" x2="20" y1="15" y2="15"/><line x1="10" x2="8" y1="3" y2="21"/><line x1="16" x2="14" y1="3" y2="21"/>'
    };
    var etat = null;
    var copier = function (texte, bouton, champ) {
      var libelle = bouton.textContent;
      var fini = function (ok) {
        bouton.textContent = ok ? tx('copie') + ' \u2713' : libelle;
        if (bouton._nova) clearTimeout(bouton._nova);
        if (ok) bouton._nova = setTimeout(function () { bouton.textContent = libelle; }, 2000);
        else { if (champ) { champ.focus(); champ.select(); } if (etat) etat.textContent = tx('echec'); }
      };
      var repli = function () {
        var z = document.createElement('textarea');
        z.value = texte; z.setAttribute('readonly', ''); z.style.position = 'fixed'; z.style.opacity = '0';
        document.body.appendChild(z); z.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
        z.remove(); fini(ok);
      };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(texte).then(function () { fini(true); }, repli);
      else repli();
    };
    var carte = function (cle, titre) {
      var c = document.createElement('section');
      c.className = 'nova-lien-carte nova-lien-' + cle;
      var h = document.createElement('p');
      h.className = 'nova-lien-titre';
      var puce = document.createElement('span');
      puce.className = 'nova-lien-puce';
      puce.setAttribute('aria-hidden', 'true');
      puce.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + icones[cle] + '</svg>';
      h.appendChild(puce);
      h.appendChild(document.createTextNode(titre));
      c.appendChild(h);
      return c;
    };
    var aide = function (c, texte) {
      if (!texte) return;
      var p = document.createElement('p'); p.className = 'nova-lien-aide'; p.textContent = texte; c.appendChild(p);
    };
    var bouton = function (texte) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'wims_button'; b.textContent = texte; return b;
    };
    var qrScript = null;
    var chargerQr = function () {
      if (window.qrcode) return Promise.resolve(window.qrcode);
      if (!qrScript) qrScript = new Promise(function (ok, ko) {
        var sc = document.createElement('script');
        sc.src = t.getAttribute('data-qr-script') || '';
        sc.onload = function () { if (window.qrcode) ok(window.qrcode); else ko(new Error('qr')); };
        sc.onerror = function () { qrScript = null; ko(new Error('qr')); };
        document.head.appendChild(sc);
      });
      return qrScript;
    };
    // Dessin sur un canevas : modules noirs sur blanc, marge de 4 modules (norme), taille = module x echelle.
    var dessinQr = function (lib, texte, echelle) {
      var q = lib(0, 'M');
      q.addData(texte);
      q.make();
      var n = q.getModuleCount(), marge = 4, cote = (n + 2 * marge) * echelle;
      var cv = document.createElement('canvas');
      cv.width = cv.height = cote;
      var g = cv.getContext('2d');
      g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, cote, cote);
      g.fillStyle = '#000000';
      for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect((k + marge) * echelle, (r + marge) * echelle, echelle, echelle);
      return cv;
    };
    var qrCode = function (c, lien, wims) {
      var bloc = document.createElement('div');
      bloc.className = 'nova-lien-qr';
      var image = document.createElement('div');
      image.className = 'nova-lien-qr-image';
      if (wims && wims.querySelector('img, svg, canvas')) image.appendChild(wims);
      bloc.appendChild(image);
      var cote = document.createElement('div');
      cote.className = 'nova-lien-qr-texte';
      aide(cote, tx('qr'));
      var actions = document.createElement('div');
      actions.className = 'nova-lien-qr-actions';
      var grand = bouton(tx('agrandir'));
      var charger = bouton(tx('telecharger'));
      grand.classList.add('wims_secondary_button');
      charger.classList.add('wims_secondary_button');
      actions.appendChild(grand); actions.appendChild(charger);
      cote.appendChild(actions);
      bloc.appendChild(cote);
      bloc.hidden = true;
      c.appendChild(bloc);
      chargerQr().then(function (lib) {
        if (!image.firstChild) {
          var img = document.createElement('img');
          img.src = dessinQr(lib, lien, 4).toDataURL('image/png');
          img.alt = tx('qr-alt');
          image.appendChild(img);
        }
        bloc.hidden = false;
        grand.addEventListener('click', function () {
          var d = document.createElement('dialog');
          d.className = 'nova-dialogue nova-qr-grand';
          d.setAttribute('aria-label', tx('qr-alt'));
          var h = document.createElement('p');
          h.className = 'nova-qr-grand-titre';
          h.textContent = tx('eleves');
          var gi = document.createElement('img');
          gi.src = dessinQr(lib, lien, 16).toDataURL('image/png');
          gi.alt = tx('qr-alt');
          var u = document.createElement('p');
          u.className = 'nova-qr-grand-url';
          u.textContent = lien;
          var f = bouton(tx('fermer'));
          f.addEventListener('click', function () { d.close(); });
          d.addEventListener('close', function () { d.remove(); });
          d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
          [h, gi, u, f].forEach(function (z) { d.appendChild(z); });
          document.body.appendChild(d);
          if (d.showModal) d.showModal(); else d.setAttribute('open', '');
        });
        // Flyers a imprimer (2026-11-10, utilisateur : 30 par page A4, 5 x 6, texte seul WIMS - <classe>) : js/flyers.js charge au clic ; nom de la
        // classe modifiable, garde dans ce navigateur (localStorage nova-flyers-nom|<classe>).
        var numero = (/[?&]class=([0-9/]+)/.exec(dec(lien)) || [])[1] || '';
        var cleNom = 'nova-flyers-nom|' + numero;
        var fl = document.createElement('div');
        fl.className = 'nova-lien-flyers';
        var lab = document.createElement('label');
        var idNom = 'nova-flyers-nom';
        lab.setAttribute('for', idNom);
        lab.textContent = tx('fl-nom');
        var lf = document.createElement('div');
        lf.className = 'nova-lien-ligne';
        var champNom = document.createElement('input');
        champNom.type = 'text'; champNom.id = idNom; champNom.className = 'nova-lien-nom';
        var nomWims = (t.getAttribute('data-nom') || '').trim();
        var garde = null;
        try { garde = localStorage.getItem(cleNom); } catch (e) { garde = null; }
        champNom.value = garde || nomWims;
        champNom.addEventListener('change', function () {
          try {
            var v = champNom.value.trim();
            if (v && v !== nomWims) localStorage.setItem(cleNom, v); else localStorage.removeItem(cleNom);
          } catch (e) { }
        });
        var bf = bouton(tx('flyers'));
        lf.appendChild(champNom); lf.appendChild(bf);
        fl.appendChild(lab); fl.appendChild(lf);
        aide(fl, tx('fl-aide'));
        c.appendChild(fl);
        var flyScript = null;
        bf.addEventListener('click', function () {
          if (!flyScript) flyScript = new Promise(function (ok, ko) {
            if (window.novaFlyersPdf) { ok(); return; }
            var sc = document.createElement('script');
            sc.src = t.getAttribute('data-script-flyers') || '';
            sc.onload = function () { if (window.novaFlyersPdf) ok(); else ko(new Error('flyers')); };
            sc.onerror = function () { flyScript = null; ko(new Error('flyers')); };
            document.head.appendChild(sc);
          });
          flyScript.then(function () {
            var nom = champNom.value.trim() || nomWims || numero;
            var pdf = window.novaFlyersPdf({ qrcode: lib, lien: lien, nom: 'WIMS - ' + nom, format: 'mini' });
            var url = URL.createObjectURL(new Blob([pdf], { type: 'application/pdf' }));
            var a = document.createElement('a');
            a.href = url;
            a.download = 'flyers-' + (nom.normalize ? nom.normalize('NFD') : nom).replace(/[^0-9A-Za-z_-]+/g, '-').replace(/^-+|-+$/g, '') + '.pdf';
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
          }, function () { if (etat) etat.textContent = tx('echec'); });
        });
        charger.addEventListener('click', function () {
          var cv = dessinQr(lib, lien, 16);
          var nom = 'qrcode-' + ((/[?&]class=([0-9/]+)/.exec(dec(lien)) || [])[1] || 'classe').replace(/\//g, '-') + '.png';
          var fin = function (url) {
            var a = document.createElement('a');
            a.href = url; a.download = nom;
            document.body.appendChild(a); a.click(); a.remove();
          };
          if (cv.toBlob) cv.toBlob(function (b) { var url = URL.createObjectURL(b); fin(url); setTimeout(function () { URL.revokeObjectURL(url); }, 60000); }, 'image/png');
          else fin(cv.toDataURL('image/png'));
        });
      }).catch(function () {
        // Bibliotheque introuvable : le QR code de WIMS seul, s'il y en a un, sans les boutons.
        if (image.firstChild) { actions.remove(); bloc.hidden = false; }
      });
    };
    var boite = document.createElement('div');
    boite.className = 'nova-liens';
    etat = document.createElement('p');
    etat.className = 'nova-lien-etat';
    etat.setAttribute('role', 'status');
    items.forEach(function (x) {
      var titre = tx(x.role);
      var c = carte(x.role, titre);
      aide(c, tx(x.role === 'eleves' && structure ? 'eleves-aide-s' : x.role + '-aide'));
      var ligne = document.createElement('div');
      ligne.className = 'nova-lien-ligne';
      var champ = document.createElement('input');
      champ.type = 'text'; champ.readOnly = true; champ.className = 'nova-lien-url'; champ.value = x.href;
      champ.setAttribute('aria-label', titre);
      champ.addEventListener('focus', function () { champ.select(); });
      var b = bouton(tx('copier'));
      b.addEventListener('click', function () { copier(x.href, b, champ); });
      ligne.appendChild(champ); ligne.appendChild(b);
      c.appendChild(ligne);
      // QR code (2026-11-10, utilisateur) : celui de WIMS s'il en produit un (QRencode_open=yes et qrencode sur le
      // serveur, scripts/adm/QRcode.phtml), sinon dessine par Nova (js/qrcode.js, charge a la demande) ; boutons
      // Agrandir (projection) et Telecharger (PNG), toujours d'apres le dessin de Nova.
      if (x.role === 'eleves') qrCode(c, x.href, x.li.querySelector('.wimscenter'));
      boite.appendChild(c);
    });
    // Numero de la classe (span.wims_code_words du dernier paragraphe) et mention Important de WIMS.
    var code = null, n = liste.nextSibling, retirer = [];
    while (n) {
      if (n.nodeType === 1 && n.querySelector && n.querySelector('.wims_code_words')) { code = n.querySelector('.wims_code_words'); retirer.push(n); break; }
      if (n.nodeType === 1 && !/^(SPAN|B|STRONG|BR|EM)$/.test(n.tagName)) break;
      retirer.push(n); n = n.nextSibling;
    }
    if (code && code.textContent.trim()) {
      var num = code.textContent.trim();
      var c = carte('numero', tx(structure ? 'numero-s' : 'numero') + ' : ');
      c.classList.add('nova-lien-numero-carte');
      var m = document.createElement('span'); m.className = 'nova-lien-num'; m.textContent = num;
      c.firstChild.appendChild(m);
      var texte = document.createElement('div'); texte.className = 'nova-lien-num-texte';
      texte.appendChild(c.firstChild);
      aide(texte, tx('numero-aide'));
      c.appendChild(texte);
      var bn = bouton(tx('copier-num'));
      bn.classList.add('wims_secondary_button');
      bn.addEventListener('click', function () { copier(num, bn, null); });
      c.appendChild(bn);
      boite.appendChild(c);
    } else retirer = [];
    boite.appendChild(etat);
    var avant = liste.previousSibling;
    liste.parentNode.insertBefore(boite, liste);
    liste.classList.add('nova-liens-source');
    liste.hidden = true;
    retirer.forEach(function (x) { if (x.parentNode) x.parentNode.removeChild(x); });
    if (avant && avant.nodeType === 3 && /:\s*$/.test(avant.textContent)) avant.textContent = '';
  }

  /* Configuration et maintenance d'une classe, d'un groupement ou d'un portail (adm/class/config, page d'entrée ;
   * 2026-11-11, utilisateur : comme l'administration du serveur, maquette B). Les listes de WIMS deviennent des cartes :
   * un groupe sans titre = une carte ; « <strong>titre</strong> (aide) + sous-liste » = titre de groupe, puis sa carte.
   * Ligne = icône (d'après la cible du lien), libellé, description sans parenthèses, chevron ; ligne entière cliquable
   * (les autres liens de la ligne restent au-dessus). « Actualiser les index » garde ses boutons. Nœuds déplacés, pas
   * copiés (onclick de WIMS gardés) ; cartes gardent la classe wims_nopuce (rubriqueReglages, liensConnexion). Réglage
   * standard « listes ». */
  var CONFIG_ICONES = [
    [/#nova-reglages/, 'nova'], [/job=connectlink/, 'lien'], [/job=arch/, 'disque'], [/job=security/, 'bouclier'],
    [/job=clean/, 'balai'], [/job=propagate/, 'propager'], [/job=authtype/, 'cle'], [/job=list(?![a-z])/, 'curseurs'],
    [/adm(%2F|\/)class(%2F|\/)sequence/, 'sequence'], [/job=oefdefault/, 'crayon'], [/job=present/, 'palette'],
    [/adm(%2F|\/)forum/, 'forum'], [/adm(%2F|\/)class(%2F|\/)motd/, 'portevoix'], [/adm(%2F|\/)class(%2F|\/)cdt/, 'cahier'],
    [/adm(%2F|\/)class(%2F|\/)livret/, 'livret'], [/job=access/, 'cadenas'], [/job=grestrict/, 'jauge'],
    [/job=neighbor/, 'users'], [/job=connect(?![a-z])/, 'serveur'], [/adm(%2F|\/)light/, 'oeil']
  ];
  // Ligne d'une page de liens de configuration (icône en pastille, libellé, description ; maquette B) : configurationClasse,
  // securiteClasse.
  // Description : nœuds qui suivent le libellé (texte, autres liens), parenthèses de WIMS retirées.
  var configDescription = function (noeuds) {
    var span = document.createElement('span');
    span.className = 'nova-cfg-desc';
    noeuds.forEach(function (n) { span.appendChild(n); });
    span.normalize();
    while (span.firstChild && span.firstChild.nodeType === 3 && !span.firstChild.nodeValue.trim()) span.removeChild(span.firstChild);
    var premier = span.firstChild, dernier = span.lastChild;
    if (premier && premier.nodeType === 3) premier.nodeValue = premier.nodeValue.replace(/^\s*\(\s*/, '');
    if (dernier && dernier.nodeType === 3) dernier.nodeValue = dernier.nodeValue.replace(/\s*\)?[\s.,]*$/, '');
    return span.textContent.trim() ? span : null;
  };
  var configIcone = function (h) {
    for (var i = 0; i < CONFIG_ICONES.length; i++) if (CONFIG_ICONES[i][0].test(h)) return CONFIG_ICONES[i][1];
    return '';
  };
  var configLigne = function (li) {
    var ico = document.createElement('span');
    ico.className = 'nova-cfg-ico';
    ico.setAttribute('aria-hidden', 'true');
    var noeuds = Array.prototype.slice.call(li.childNodes);
    var boutons = noeuds.filter(function (n) { return n.nodeType === 1 && n.matches('a.wims_button, a.wims_button_help'); });
    li.classList.add('nova-cfg-ligne');
    if (boutons.length) {
      // « Actualiser les index » : libellé (texte avant le premier bouton), puis les boutons.
      li.classList.add('nova-cfg-index');
      ico.setAttribute('data-icone', 'maj');
      var tete = document.createElement('span');
      tete.className = 'nova-cfg-tete nova-cfg-libelle';
      tete.textContent = noeuds.filter(function (n) { return n.nodeType === 3; }).map(function (n) { return n.nodeValue; }).join(' ').replace(/\s+/g, ' ').trim();
      var div = document.createElement('div');
      div.className = 'nova-cfg-boutons';
      boutons.forEach(function (b) { div.appendChild(b); });
      li.textContent = '';
      li.appendChild(ico); li.appendChild(tete); li.appendChild(div);
      return li;
    }
    var a = noeuds.filter(function (n) { return n.nodeType === 1 && n.tagName === 'A'; })[0];
    if (!a) return li;
    ico.setAttribute('data-icone', configIcone(a.getAttribute('href') || ''));
    a.classList.add('nova-cfg-lien');
    var tete2 = document.createElement('span');
    tete2.className = 'nova-cfg-tete';
    var apres = noeuds.slice(noeuds.indexOf(a) + 1);
    var tags = apres.filter(function (n) { return n.nodeType === 1 && n.classList.contains('nova-tag-nouveau'); });
    apres = apres.filter(function (n) { return tags.indexOf(n) < 0; });
    noeuds.slice(0, noeuds.indexOf(a)).forEach(function (n) { if (n.nodeType === 3) li.removeChild(n); });
    tete2.appendChild(a);
    tags.forEach(function (t) { tete2.appendChild(t); });
    var d = configDescription(apres);
    li.textContent = '';
    li.appendChild(ico); li.appendChild(tete2);
    if (d) li.appendChild(d);
    return li;
  };
  // Page « Activités de gestion de sécurité » (adm/class/config, job=security ; 2026-11-12, utilisateur : « jolifie ») : même
  // carte que la page d'entrée (maquette B). « Changer le mot de passe » : libellé et deux boutons (classe, enseignant) ;
  // « Autres définitions… dans la configuration de la classe » : toute la phrase dans le lien. Réglage « listes ».
  function securiteClasse() {
    if (standard('listes')) return;
    var corps = document.querySelector('.wimsbody');
    var mdp = corps && corps.querySelector(':scope > ul > li > a[href*="passwd"][href*="job=class"]');
    if (!mdp || corps.querySelector('.nova-cfg')) return;
    var ul = mdp.parentNode.parentNode;
    var bloc = document.createElement('div');
    bloc.className = 'nova-cfg nova-securite';
    var carte = document.createElement('ul');
    carte.className = 'wims_nopuce nova-cfg-carte';
    bloc.appendChild(carte);
    Array.prototype.slice.call(ul.children).forEach(function (li) {
      if (li.tagName !== 'LI') return;
      var liens = li.querySelectorAll(':scope > a');
      if (li.querySelector(':scope > a[href*="passwd"]')) {
        Array.prototype.forEach.call(liens, function (a) { a.classList.add('wims_button', 'wims_secondary_button'); });
        carte.appendChild(configLigne(li));
        li.querySelector('.nova-cfg-ico').setAttribute('data-icone', 'cle');
        var t = li.querySelector('.nova-cfg-tete');
        if (t) t.textContent = t.textContent.replace(/[\s:,\u00a0]+$/, '');
        return;
      }
      var a = liens[0];
      if (a && /job=list(?![a-z])/.test(a.href)) {
        // Texte avant le lien rentré dedans : « Autres définitions de sécurité dans la configuration de la classe ».
        var avant = '';
        while (li.firstChild && li.firstChild !== a) { avant += li.firstChild.textContent; li.removeChild(li.firstChild); }
        a.textContent = (avant.replace(/\s+/g, ' ').trim() + ' ' + a.textContent.replace(/\s+/g, ' ').trim()).trim();
      }
      if (a && a.lastChild && a.lastChild.nodeType === 3) a.lastChild.nodeValue = a.lastChild.nodeValue.replace(/[\s.]+$/, '');
      carte.appendChild(configLigne(li));
      if (a && /job=log/.test(a.href)) li.querySelector('.nova-cfg-ico').setAttribute('data-icone', 'historique');
    });
    ul.parentNode.replaceChild(bloc, ul);
  }
  function configurationClasse() {
    if (standard('listes')) return;
    var corps = document.querySelector('.wimsbody');
    if (!corps) return;
    var config = /adm(%2F|\/)class(%2F|\/)config/;
    var arch = corps.querySelector('ul.wims_nopuce > li > a[href*="job=arch"]');
    if (!arch || !config.test(arch.href) || corps.querySelector('.nova-cfg')) return;
    var enfants = function (el, tag) { return Array.prototype.filter.call(el.children, function (c) { return c.tagName === tag; }); };
    var nettoyer = function (s) { return s.replace(/\s+/g, ' ').trim().replace(/^\(\s*/, '').replace(/\s*\)?[\s.,]*$/, '').replace(/\s*\)$/, ''); };
    var listes = Array.prototype.filter.call(corps.querySelectorAll('ul.wims_nopuce'), function (ul) {
      return !ul.closest('ul.wims_nopuce ul') && Array.prototype.some.call(ul.querySelectorAll('a[href]'), function (x) { return config.test(x.href); });
    });
    listes.forEach(function (ul) {
      var bloc = document.createElement('div');
      bloc.className = 'nova-cfg';
      var carte = null;
      var nouvelleCarte = function () {
        carte = document.createElement('ul');
        carte.className = 'wims_nopuce nova-cfg-carte';
        bloc.appendChild(carte);
      };
      var ajouter = function (li) { if (!carte) nouvelleCarte(); carte.appendChild(configLigne(li)); };
      var prec = ul.previousElementSibling;
      if (prec && prec.tagName === 'H2') bloc.appendChild(prec);
      enfants(ul, 'LI').forEach(function (li) {
        var titre = enfants(li, 'STRONG')[0];
        var sous = enfants(li, 'UL')[0];
        if (titre) {
          var t = document.createElement('div');
          t.className = 'nova-cfg-titre';
          t.textContent = titre.textContent.trim();
          var texte = Array.prototype.filter.call(li.childNodes, function (n) { return n.nodeType === 3; }).map(function (n) { return n.nodeValue; }).join(' ');
          texte = nettoyer(texte);
          if (texte) {
            var sd = document.createElement('span');
            sd.className = 'nova-cfg-desc';
            sd.textContent = texte;
            t.appendChild(sd);
          }
          bloc.appendChild(t);
          carte = null;
          if (sous) { enfants(sous, 'LI').forEach(ajouter); carte = null; }
        } else if (sous && !enfants(li, 'A').length) {
          enfants(sous, 'LI').forEach(ajouter);
          carte = null;
        } else ajouter(li);
      });
      // Préférences d'affichage : paragraphe qui suit la liste de configuration, mis en carte à la suite.
      var p = ul.nextElementSibling;
      if (p && p.tagName === 'P' && p.firstElementChild && p.firstElementChild.tagName === 'A' && /adm(%2F|\/)light/.test(p.firstElementChild.href)) {
        var lp = document.createElement('li');
        while (p.firstChild) lp.appendChild(p.firstChild);
        p.parentNode.removeChild(p);
        nouvelleCarte();
        carte.appendChild(configLigne(lp));
      }
      ul.parentNode.replaceChild(bloc, ul);
    });
    // Deux onglets (2026-11-11, utilisateur) : « Sauvegarde et maintenance » et « Configuration », titres = h2 de WIMS.
    var blocs = [].slice.call(corps.querySelectorAll('.nova-cfg'));
    var titres = blocs.map(function (b) { var h = b.querySelector(':scope > h2'); return h ? h.textContent.trim() : ''; });
    if (blocs.length < 2 || titres.some(function (t) { return !t; })) return;
    var onglets = document.createElement('div');
    onglets.className = 'nova-cfg-onglets';
    blocs[0].parentNode.insertBefore(onglets, blocs[0]);
    blocs.forEach(function (b, i) {
      var sec = document.createElement('section');
      sec.className = 'nova-onglet';
      sec.setAttribute('data-onglet', i ? 'configuration' : 'maintenance');
      sec.setAttribute('data-titre', titres[i]);
      sec.appendChild(b);
      onglets.appendChild(sec);
    });
    ongletsReglages(onglets, titres.join(', '), 'nova-cfg-onglet');
  }

  /* Configuration globale d'une classe, d'un groupement ou d'un portail (adm/class/config, job=list ; 2026-11-12,
   * utilisateur, maquette A) : la carte de la classe montre l'essentiel, « Plus de réglages (n) » ouvre langue, date
   * d'expiration, postes sûrs, enseignant connecté, moyennes et intervalles de connexion ; Feuilles, Examens et Avancé
   * repliés, titre et résumé (réglages changés, sinon « réglages par défaut de WIMS ») dans un bouton. Pastille
   * « modifié » sur un pli qui contient un réglage différent de la valeur par défaut de WIMS (list.phtml : !default),
   * tenue à jour pendant la saisie. Page toujours repliée à l'arrivée (rien de gardé). Réglage standard « listes ». */
  var CG_CACHES = ['up_lang', 'up_expiration', 'up_secure', 'up_supconnectshowed', 'up_hideaverage', 'up_utime'];
  var CG_DEFAUTS = {
    up_secure: 'all', up_supconnectshowed: 'no', up_hideaverage: 'no', up_utime: '15',
    up_exolog: '2', up_mexolog: 'no', up_exotitleform: '0', up_authscoresuspend: 'yes', up_option: '', up_topscores: '0',
    up_anonymtopscores: 'yes', up_examlog: 'max', up_examshow: 'yes', up_examscore_withoutip: 'no', up_optionex: '', up_ent: '',
    modtoolchg: false
  };
  // Page « Sauvegarde et restauration » (adm/class/config, job=arch ; 2026-11-12, utilisateur) : les liens zip, tgz,
  // tar.gz deviennent des boutons de telechargement (CSS, des le premier affichage) ; ici, seulement les separateurs
  // (« , », « ou », « . ») retires et les boutons groupes. Reglage « Feuilles et examens en liste ».
  function formatsSauvegarde() {
    if (standard('listes')) return;
    var sel = '[href*="job2=download"][href*="format="]';
    var liens = document.querySelectorAll('.wimsbody a.wims_label' + sel);
    if (liens.length < 2) return;
    var groupe = document.createElement('span');
    groupe.className = 'nova-formats';
    liens[0].parentNode.insertBefore(groupe, liens[0]);
    var restants = liens.length, n = groupe.nextSibling;
    while (n) {
      var suiv = n.nextSibling;
      if (n.nodeType === 1 && n.matches('a.wims_label' + sel)) { groupe.appendChild(n); restants--; }
      else if (n.nodeType === 3 && n.nodeValue.trim().length <= 4) { if (restants > 0 || /^[\s.]*$/.test(n.nodeValue)) n.remove(); }
      else break;
      if (!restants && !(suiv && suiv.nodeType === 3 && /^[\s.]*$/.test(suiv.nodeValue))) break;
      n = suiv;
    }
  }
  function configurationGlobale() {
    var tx = document.getElementById('nova-cg-textes');
    var job = document.querySelector('.wimsbody input[name="up_job"][value="list"]');
    if (!tx || !job || standard('listes')) return;
    var cadres = Array.prototype.filter.call(job.parentNode.children, function (c) { return c.tagName === 'FIELDSET' && c.classList.contains('property_fields'); });
    if (cadres.length < 2 || cadres[0].classList.contains('nova-cg')) return;
    var t = function (c, d) { return tx.getAttribute('data-' + c) || d; };
    var el = function (tag, classe, texte) { var e = document.createElement(tag); if (classe) e.className = classe; if (texte) e.textContent = texte; return e; };
    var chevron = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
    var n = 0;
    var ident = function () { n += 1; return 'nova-cg-' + n; };
    // Un champ est « modifié » si une de ses commandes connues s'écarte de la valeur par défaut de WIMS.
    var modifie = function (champ) {
      return Array.prototype.some.call(champ.querySelectorAll('[name]'), function (c) {
        if (!Object.prototype.hasOwnProperty.call(CG_DEFAUTS, c.name)) return false;
        var d = CG_DEFAUTS[c.name];
        if (c.type === 'checkbox') return c.checked !== d;
        if (d === 'max') {
          var max = Math.max.apply(null, Array.prototype.map.call(c.options || [], function (o) { return parseInt(o.value, 10) || 0; }));
          return parseInt(c.value, 10) !== max;
        }
        return c.value.trim() !== d;
      });
    };
    var nom = function (champ) {
      var l = champ.querySelector(':scope > label, :scope > strong');
      if (!l) return '';
      l = l.cloneNode(true);
      Array.prototype.forEach.call(l.querySelectorAll('.nova-cg-pastille'), function (x) { x.remove(); });
      return l.textContent.replace(/\s+/g, ' ').replace(/[\s:]+$/, '').trim();
    };
    var valeur = function (champ) {
      return Array.prototype.map.call(champ.querySelectorAll('[name]'), function (c) {
        if (c.type === 'hidden') return '';
        if (c.type === 'checkbox') return c.checked ? '\u2713' : '';
        if (c.tagName === 'SELECT') return c.selectedIndex >= 0 ? c.options[c.selectedIndex].textContent.trim() : '';
        return c.value.trim();
      }).filter(Boolean).join(' / ');
    };
    var pastille = function () { var p = el('span', 'nova-cg-pastille', t('modifie', 'changed')); return p; };
    var plis = [];
    // Carte de la classe : réglages secondaires rangés après un bouton « Plus de réglages (n) ».
    var classe = cadres[0];
    classe.classList.add('nova-cg', 'nova-cg-replie');
    var caches = Array.prototype.filter.call(classe.children, function (c) {
      return c.classList.contains('field') && CG_CACHES.some(function (k) { return c.querySelector('[name="' + k + '"]'); });
    });
    if (caches.length) {
      var plus = el('button', 'nova-cg-plus');
      plus.type = 'button';
      plus.id = ident();
      var libelle = el('span', 'nova-cg-plus-texte');
      plus.appendChild(libelle);
      plus.insertAdjacentHTML('beforeend', chevron);
      classe.appendChild(plus);
      caches.forEach(function (c) { c.classList.add('nova-cg-cache'); classe.appendChild(c); });
      var majPlus = function () {
        var o = !classe.classList.contains('nova-cg-replie');
        libelle.textContent = o ? t('moins', 'Fewer settings') : t('plus', 'More settings (%1)').replace('%1', caches.length);
        plus.setAttribute('aria-expanded', o ? 'true' : 'false');
      };
      plus.addEventListener('click', function () { classe.classList.toggle('nova-cg-replie'); majPlus(); });
      majPlus();
      plis.push({ bouton: plus, champs: caches, resume: null });
    } else classe.classList.remove('nova-cg-replie');
    // Feuilles, Examens, Avancé : repliés, la légende de WIMS reste (nom du cadre pour les lecteurs d'écran).
    cadres.slice(1).forEach(function (f) {
      var legende = f.querySelector(':scope > legend');
      var champs = Array.prototype.filter.call(f.children, function (c) { return c.classList.contains('field'); });
      if (!legende || !champs.length) return;
      f.classList.add('nova-cg', 'nova-cg-section', 'nova-cg-replie');
      var b = el('button', 'nova-cg-entete');
      b.type = 'button';
      b.setAttribute('aria-expanded', 'false');
      var texte = el('span', 'nova-cg-entete-texte');
      texte.appendChild(el('span', 'nova-cg-titre', legende.textContent.trim()));
      var resume = el('span', 'nova-cg-resume');
      texte.appendChild(resume);
      b.appendChild(texte);
      b.insertAdjacentHTML('beforeend', chevron);
      legende.classList.add('nova-cache-visuel');
      f.insertBefore(b, legende.nextSibling);
      b.addEventListener('click', function () {
        var o = f.classList.toggle('nova-cg-replie') === false;
        b.setAttribute('aria-expanded', o ? 'true' : 'false');
      });
      plis.push({ bouton: b, champs: champs, resume: resume });
    });
    // Pastilles et résumés, refaits à chaque saisie.
    var maj = function () {
      plis.forEach(function (p) {
        var changes = p.champs.filter(function (c) {
          var m = modifie(c);
          c.classList.toggle('nova-cg-modifie', m);
          var lib = c.querySelector(':scope > label, :scope > strong');
          var pa = c.querySelector('.nova-cg-pastille');
          if (m && !pa && lib) lib.appendChild(pastille());
          else if (!m && pa) pa.remove();
          return m;
        });
        var pb = p.bouton.querySelector('.nova-cg-pastille');
        if (changes.length && !pb) p.bouton.insertBefore(pastille(), p.bouton.lastElementChild);
        else if (!changes.length && pb) pb.remove();
        if (p.resume) {
          p.resume.textContent = changes.length ? changes.map(function (c) {
            var v = valeur(c);
            return nom(c) + (v ? ' : ' + v : '');
          }).join(' \u00b7 ') : t('defaut', 'WIMS default settings');
        }
      });
    };
    maj();
    job.form.addEventListener('change', maj);
    job.form.addEventListener('input', maj);
    var actions = job.parentNode.querySelector(':scope > .actions');
    if (actions) actions.classList.add('nova-cg-actions');
  }

  /* Capacité de la classe (adm/class/config, scripts/adm/class/quotafree.proc ; 2026-11-12, utilisateur, maquette A) :
   * titre à gauche, « occupé sur total (p %) » à droite, jauge fine (la barre de WIMS, restylée par le CSS), légende à
   * pastilles ; au-delà de 80 % occupés (utilisé + réservé), orange et message. Nombres lus dans le texte de WIMS
   * (titre « … (150 Mo) », légende « Utilisé: 1Mo ») : s'il ne se lit pas, rien ne change. Réglage standard « listes ». */
  // Sauvegarde et restauration d'un cours qui recoit des ressources en partage (2026-11-27, utilisateur) : l'avertissement
  // ecrit par _widgets/restauration-partage.phtml (en tete de page) passe juste au-dessus du formulaire de restauration
  // (envoi de l'archive, puis choix des ressources). Sans nova.js : en tete de page.
  function restaurationPartage() {
    var avis = document.getElementById('nova-restauration-partage');
    if (!avis) return;
    var champ = document.querySelector('.wimsbody input[name="job2"][value="upload"], .wimsbody input[name="job2"][value="restore"], .wimsbody input[name="selection"]');
    var cadre = champ && (champ.closest('fieldset') || champ.form);
    if (cadre && cadre.parentNode) cadre.parentNode.insertBefore(avis, cadre);
  }

  function capaciteClasse() {
    var q = document.querySelector('.wims_quotafree');
    var tx = document.getElementById('nova-capacite-textes');
    if (!q || !tx || q.classList.contains('nova-capacite') || standard('listes')) return;
    var titre = q.querySelector(':scope > .wimscenter');
    var barre = q.querySelector(':scope > .quota-bar');
    var legende = q.querySelector(':scope > p.formHelp');
    if (!titre || !barre || !legende) return;
    var mt = titre.textContent.replace(/\s+/g, ' ').trim().match(/^(.*?)\s*\(\s*([0-9.]+)\s*([^)]*?)\s*\)$/);
    if (!mt) return;
    var total = parseFloat(mt[2]), unite = mt[3];
    var lu = function (sp) {
      var m = sp.textContent.replace(/\s+/g, ' ').trim().match(/^(.*?)\s*:\s*(-?[0-9.]+)/);
      return m ? { nom: m[1], val: parseFloat(m[2]) } : null;
    };
    var parts = { alert: null, warning: null, libre: null };
    Array.prototype.forEach.call(legende.querySelectorAll('.quota-legend'), function (sp) {
      var k = sp.classList.contains('alert') ? 'alert' : sp.classList.contains('warning') ? 'warning' : 'libre';
      parts[k] = lu(sp);
    });
    if (!parts.alert || !parts.libre || !(total > 0)) return;
    var nb = function (x) { return (Math.round(x * 10) / 10).toLocaleString(document.documentElement.lang || undefined) + '\u00a0' + unite; };
    var occupe = parts.alert.val + (parts.warning ? Math.max(0, parts.warning.val) : 0);
    var pc = Math.min(100, Math.round(occupe / total * 100));
    var plein = occupe / total > 0.8;
    var deux = /^fr/.test(document.documentElement.lang || '') ? '\u00a0: ' : ': ';
    var tete = document.createElement('div');
    tete.className = 'nova-capacite-tete';
    var b = document.createElement('b');
    b.textContent = mt[1];
    var sp = document.createElement('span');
    sp.textContent = (tx.getAttribute('data-sur') || '%u / %t (%p %)').replace('%u', nb(occupe)).replace('%t', nb(total)).replace('%p', pc);
    tete.appendChild(b);
    tete.appendChild(sp);
    var ul = document.createElement('ul');
    ul.className = 'nova-capacite-legende';
    [['utilise', parts.alert], ['reserve', parts.warning], ['libre', parts.libre]].forEach(function (x) {
      if (!x[1] || (x[0] === 'reserve' && !(x[1].val > 0))) return;
      var li = document.createElement('li');
      li.className = 'nova-capacite-' + x[0];
      li.textContent = x[1].nom + deux + nb(Math.max(0, x[1].val));
      ul.appendChild(li);
    });
    q.replaceChild(tete, titre);
    q.replaceChild(ul, legende);
    if (plein) {
      q.classList.add('nova-capacite-pleine');
      var p = document.createElement('p');
      p.className = 'nova-capacite-alerte';
      p.textContent = tx.getAttribute('data-plein') || '';
      if (p.textContent) q.appendChild(p);
    }
    // Hors des onglets de configurationClasse (WIMS l'écrit après les listes) : à la fin de « Sauvegarde et maintenance ».
    var maint = document.querySelector('.nova-onglet[data-onglet="maintenance"] > .nova-cfg');
    if (maint) {
      var avant = q.parentNode;
      maint.appendChild(q);
      if (avant && avant.tagName === 'P' && !avant.textContent.trim() && !avant.children.length) avant.parentNode.removeChild(avant);
    }
    q.classList.add('nova-capacite');
  }

  /* Zones dépendantes (adm/class/config, job=propagate ; demande de l'utilisateur, 2026-10-08) : cases « Apparence du thème
   * Nova » et « Badges Nova » (séparées le 2026-11-07, utilisateur) ajoutées à la liste de WIMS. Cochées, l'envoi envoie
   * d'abord les autres cases à WIMS (s'il y en a), puis ouvre l'accueil avec nova_propager=apparence|badges|tout :
   * header.phtml (module de confiance) y recopie les blocs Nova choisis de la feuille de la structure dans celles de ses
   * zones et pose #nova-propage, message affiché ici en tête de page. */
  function propagationNova() {
    var fait = document.getElementById('nova-propage');
    var corps = document.querySelector('.wimsbody');
    if (fait && fait.textContent.trim() && corps) {
      var msg = document.createElement('div');
      msg.className = 'wims_msg ' + (fait.getAttribute('data-etat') === 'erreur' ? 'alert' : 'success');
      msg.setAttribute('role', 'status');
      msg.textContent = fait.textContent.trim();
      corps.insertBefore(msg, corps.firstChild);
    }
    var cases = document.querySelectorAll('.wimsbody input[type="checkbox"][name="propagate"]');
    if (!cases.length || !cases[0].form || document.getElementById('propagate_nova_apparence')) return;
    var form = cases[0].form, liste = cases[0].closest('ul');
    var textes = document.getElementById('nova-textes');
    var ajouter = function (partie, defaut) {
      var li = document.createElement('li');
      var c = document.createElement('input');
      c.type = 'checkbox'; c.id = 'propagate_nova_' + partie; c.value = partie;
      var label = document.createElement('label');
      label.htmlFor = c.id;
      label.textContent = (textes && textes.getAttribute('data-texte-propager-' + partie)) || defaut;
      li.appendChild(c); li.appendChild(label);
      if (liste) liste.appendChild(li); else cases[cases.length - 1].parentNode.appendChild(li);
      return c;
    };
    var nova = [ajouter('apparence', 'Nova theme appearance'), ajouter('badges', 'Nova badges')];
    // Tout cocher / tout décocher (2026-11-11, utilisateur) : deux boutons au-dessus de la liste, cases de Nova comprises ;
    // chacun grisé quand il n'a plus d'effet.
    if (liste) {
      var toutes = function () { return liste.querySelectorAll('input[type="checkbox"]'); };
      var barreTout = document.createElement('div');
      barreTout.className = 'nova-tout';
      var bouton = function (cle, defaut, valeur) {
        var bt = document.createElement('button');
        bt.type = 'button';
        bt.className = 'nova-tout-' + (valeur ? 'cocher' : 'decocher');
        bt.textContent = (textes && textes.getAttribute('data-texte-propager-' + cle)) || defaut;
        bt.addEventListener('click', function () {
          Array.prototype.forEach.call(toutes(), function (c) { if (!c.disabled) c.checked = valeur; });
          etat();
        });
        barreTout.appendChild(bt);
        return bt;
      };
      var cocher = bouton('tout', 'Select all', true), decocher = bouton('rien', 'Clear all', false);
      var etat = function () {
        var l = Array.prototype.slice.call(toutes());
        cocher.disabled = l.every(function (c) { return c.checked || c.disabled; });
        decocher.disabled = !l.some(function (c) { return c.checked; });
      };
      liste.addEventListener('change', etat);
      liste.parentNode.insertBefore(barreTout, liste);
      etat();
    }
    form.addEventListener('submit', function (e) {
      var choisies = nova.filter(function (c) { return c.checked; }).map(function (c) { return c.value; });
      if (!choisies.length) return;
      // Propagation faite par header.phtml dans la requête même du formulaire (2026-11-09 ; avant : par l'accueil, où
      // l'enseignant restait) : paramètre dans l'adresse (lue par QUERY_STRING), le formulaire part normalement.
      var p = 'nova_propager=' + (choisies.length > 1 ? 'tout' : choisies[0]);
      if ((form.getAttribute('method') || 'get').toLowerCase() === 'post') {
        var cible = (form.getAttribute('action') || 'wims.cgi').replace(/[?&]nova_propager=[a-z]+/, '');
        form.setAttribute('action', cible + (cible.indexOf('?') < 0 ? '?' : '&') + p);
      } else {
        var cache = form.querySelector('input[name="nova_propager"]') || document.createElement('input');
        cache.type = 'hidden'; cache.name = 'nova_propager'; cache.value = p.split('=')[1];
        form.appendChild(cache);
      }
    });
  }

  /* Page Réglages de Nova d'un portail ou d'un groupement (demande de l'utilisateur, 2026-11-07) : alerte en
   * tête de la carte quand des zones dépendantes ont d'autres réglages Nova (#nova-ecarts, header.phtml), avec la liste
   * repliée, « Appliquer ces réglages à toutes les zones » (propagation par l'accueil, réglages ENREGISTRÉS : bouton
   * désactivé dès qu'un champ de la page change) et « Plus tard » (referme jusqu'à la prochaine visite). */
  function ecartsZones() {
    var src = document.getElementById('nova-ecarts');
    if (!src) return;
    var t = function (n) { return src.getAttribute('data-' + n) || ''; };
    // Page Réglages de Nova (2026-11-08) : une seule alerte pour ses deux blocs ; « Appliquer » propage ce qui diffère.
    var bloc = document.querySelector('.wimsbody .nova-reglages');
    if (!bloc || bloc.querySelector('.nova-ecarts')) return;
    var parties = ['apparence', 'badges'].filter(function (p) { return src.querySelector('li[data-partie="' + p + '"]'); });
    if (!parties.length) return;
    var partie = parties.length > 1 ? 'tout' : parties[0];
    var vus = {};
    var zones = [].filter.call(src.querySelectorAll('li[data-partie]'), function (z) {
      var k = z.textContent.trim();
      if (vus[k]) return false;
      vus[k] = true;
      return true;
    });
    (function () {
      var el = function (balise, classe, texte) {
        var e = document.createElement(balise);
        if (classe) e.className = classe;
        if (texte != null) e.textContent = texte;
        return e;
      };
      var n = zones.length;
      var alerte = el('div', 'nova-ecarts wims_msg warning');
      alerte.setAttribute('role', 'status');
      alerte.appendChild(el('p', 'nova-ecarts-titre', (n === 1 ? t('titre1') : t('titre').replace('%n', n)).replace('%q', t('quoi-' + partie))));
      alerte.appendChild(el('p', '', n === 1 ? t('texte1') : t('texte')));
      var details = el('details', 'nova-app-detail');
      details.appendChild(el('summary', '', t('voir')));
      var ul = el('ul');
      [].forEach.call(zones, function (z) { ul.appendChild(el('li', '', z.textContent)); });
      details.appendChild(ul);
      alerte.appendChild(details);
      var actions = el('p', 'nova-ecarts-actions');
      var appliquer = el('a', 'wims_button', t('appliquer'));
      // Propagation faite par header.phtml sur la page même (2026-11-09) : lien de la rubrique + nova_propager.
      var rubrique = document.querySelector('#wimsmenumodubox .nova_reglages > a');
      appliquer.href = rubrique ? rubrique.href.split('#')[0] + '&nova_propager=' + partie + '#nova-reglages' : lienAccueil('&nova_propager=' + partie);
      var plusTard = el('button', 'nova-ecarts-plus-tard wims_button wims_secondary_button', t('plus-tard'));
      plusTard.type = 'button';
      plusTard.addEventListener('click', function () { alerte.remove(); });
      actions.appendChild(appliquer); actions.appendChild(plusTard);
      alerte.appendChild(actions);
      var attente = el('p', 'nova-ecarts-attente', t('attente'));
      attente.hidden = true;
      alerte.appendChild(attente);
      bloc.insertBefore(alerte, bloc.firstChild);
      var modifie = function (e) {
        if (alerte.contains(e.target)) return;
        appliquer.setAttribute('aria-disabled', 'true');
        appliquer.removeAttribute('href');
        attente.hidden = false;
      };
      bloc.addEventListener('input', modifie);
      bloc.addEventListener('change', modifie);
    })();
  }

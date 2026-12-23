
  /* ===== js/src/20-composants.js : composants repris à Foundation et jQuery UI (accordéons, fenêtres, panneaux, onglets), carrousel, boutons collants, connexion ===== */
  /* Accordéons de Foundation (data-accordion : adm/class/addmodule « Notation », adm/class/freework
   * « zones »), sans Foundation (2026-10-03). nova.js passe avant l'initialisation de Foundation
   * (jQuery ready, footer_foundation.phtml) : il retire data-accordion, que Foundation ignore alors.
   * Mêmes réglages : data-allow-all-closed, data-multi-expand, data-deep-link (l'ancre de l'URL
   * ouvre l'élément et suit l'élément ouvert). Le titre (lien) ouvre et ferme ; Entrée, Espace,
   * flèches haut et bas entre les titres. L'élément ouvert porte is-active, comme chez Foundation. */
  function accordeons() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-accordion]'), function (acc, n) {
      acc.removeAttribute('data-accordion');
      acc.setAttribute('data-nova-accordeon', '');
      var toutFerme = acc.getAttribute('data-allow-all-closed') === 'true';
      var plusieurs = acc.getAttribute('data-multi-expand') === 'true';
      var ancre = acc.getAttribute('data-deep-link') === 'true';
      var elements = [];
      Array.prototype.forEach.call(acc.children, function (item, i) {
        if (!item.hasAttribute('data-accordion-item')) return;
        var titre = item.querySelector(':scope > .accordion-title');
        var contenu = item.querySelector(':scope > .accordion-content');
        if (!titre || !contenu) return;
        if (!contenu.id) contenu.id = 'nova-accordeon-' + n + '-' + i;
        if (!titre.id) titre.id = contenu.id + '-titre';
        titre.setAttribute('role', 'button');
        titre.setAttribute('aria-controls', contenu.id);
        contenu.setAttribute('role', 'region');
        contenu.setAttribute('aria-labelledby', titre.id);
        elements.push({ item: item, titre: titre, contenu: contenu });
      });
      if (!elements.length) return;
      function poser(e, ouvert) {
        e.item.classList.toggle('is-active', ouvert);
        e.titre.setAttribute('aria-expanded', ouvert ? 'true' : 'false');
        e.contenu.setAttribute('aria-hidden', ouvert ? 'false' : 'true');
      }
      function ouvrir(e) {
        if (!plusieurs) elements.forEach(function (f) { if (f !== e) poser(f, false); });
        poser(e, true);
        if (ancre && history.replaceState) history.replaceState(history.state, '', '#' + e.contenu.id);
      }
      function basculer(e) {
        if (!e.item.classList.contains('is-active')) { ouvrir(e); return; }
        var ouverts = elements.filter(function (f) { return f.item.classList.contains('is-active'); });
        if (toutFerme || ouverts.length > 1) poser(e, false);
      }
      var cible = ancre && location.hash.length > 1 ? decoder(location.hash.slice(1)) : '';
      var parAncre = null;
      elements.forEach(function (e) {
        if (cible && e.contenu.id === cible) parAncre = e;
        poser(e, e.item.classList.contains('is-active'));
      });
      if (parAncre) ouvrir(parAncre);
      else if (!toutFerme && !elements.some(function (e) { return e.item.classList.contains('is-active'); })) poser(elements[0], true);
      elements.forEach(function (e, i) {
        e.titre.addEventListener('click', function (ev) { ev.preventDefault(); basculer(e); });
        e.titre.addEventListener('keydown', function (ev) {
          var j = -1;
          if (ev.key === ' ') { ev.preventDefault(); basculer(e); }
          else if (ev.key === 'ArrowDown') j = (i + 1) % elements.length;
          else if (ev.key === 'ArrowUp') j = (i - 1 + elements.length) % elements.length;
          if (j >= 0) { ev.preventDefault(); elements[j].titre.focus(); }
        });
      });
    });
  }

  /* Fenêtres « reveal » de Foundation (data-reveal ; scripts/oef/form.phtml : « Êtes-vous sûr ? »
   * quand des réponses sont vides), dans un <dialog> natif (2026-10-03). WIMS les ouvre par
   * jQuery(...).foundation('open') (scripts/oef/var.proc, formcheck) : cet appel est intercepté pour
   * elles, le reste va à Foundation tant qu'il est chargé. data-open="id" ouvre, data-close ferme,
   * Échap aussi (natif). Le <dialog> est mis dans <body>, hors du formulaire, comme le faisait Foundation. */
  function revelations() {
    var fenetres = document.querySelectorAll('[data-reveal]');
    if (!fenetres.length || typeof document.createElement('dialog').showModal !== 'function') return;
    Array.prototype.forEach.call(fenetres, function (el) {
      el.removeAttribute('data-reveal');
      var d = document.createElement('dialog');
      d.className = 'nova-dialogue';
      var titre = el.querySelector('h1, h2');
      if (titre) { if (!titre.id) titre.id = (el.id || 'nova-dialogue') + '-titre'; d.setAttribute('aria-labelledby', titre.id); }
      d.appendChild(el);
      document.body.appendChild(d);
      el.novaDialogue = d;
      d.addEventListener('click', function (e) {
        if (e.target === d || e.target.closest('[data-close]')) d.close();   // clic sur le fond, Non, ×
      });
    });
    function ouvrir(el) { if (el && el.novaDialogue && !el.novaDialogue.open) el.novaDialogue.showModal(); }
    document.addEventListener('click', function (e) {
      var o = e.target.closest && e.target.closest('[data-open]');
      if (!o) return;
      var el = document.getElementById(o.getAttribute('data-open'));
      if (el && el.novaDialogue) { e.preventDefault(); ouvrir(el); }
    });
    var jq = window.jQuery;
    if (jq && jq.fn) {
      var origine = jq.fn.foundation;
      jq.fn.foundation = function (methode) {
        if (typeof methode === 'string' && this.length && this[0].novaDialogue) {
          if (methode === 'open') ouvrir(this[0]);
          else if (methode === 'close') this[0].novaDialogue.close();
          return this;
        }
        return origine ? origine.apply(this, arguments) : this;
      };
    }
  }

  /* Panneaux déroulants de Foundation (bouton data-toggle="X" + div#X.dropdown-pane[data-dropdown] :
   * scripts/js/dropdownbutton.phtml — sauvegarde de classe, vérification d'examen, feuilles), sans
   * Foundation (2026-10-03). Le bouton ouvre et ferme (classe is-open, que le CSS de WIMS suit) ; le
   * panneau se place sous le bouton (data-alignment="right" : aligné à droite) ; Échap, clic ailleurs
   * le referment ; data-auto-focus : focus sur le premier lien. Le panneau « Abandonner » des
   * exercices (scripts/oef/Main.phtml) est une boîte de dialogue jQuery UI : laissé à jQuery UI. */
  function panneaux() {
    var ouverts = [];
    Array.prototype.forEach.call(document.querySelectorAll('.dropdown-pane[data-dropdown][id]'), function (p) {
      var boutons = document.querySelectorAll('[data-toggle="' + p.id + '"]');
      if (!boutons.length) return;
      p.removeAttribute('data-dropdown');
      Array.prototype.forEach.call(boutons, function (b) {
        b.removeAttribute('data-toggle');
        b.setAttribute('aria-controls', p.id);
        b.setAttribute('aria-expanded', 'false');
        b.addEventListener('click', function (e) {
          if (p.classList.contains('ui-dialog-content') || p.id === 'exo_giveup') return;
          e.stopPropagation();
          if (p.classList.contains('is-open')) fermer(p); else ouvrir(p, b);
        });
      });
    });
    function fermer(p) {
      p.classList.remove('is-open');
      Array.prototype.forEach.call(document.querySelectorAll('[aria-controls="' + p.id + '"]'), function (b) { b.setAttribute('aria-expanded', 'false'); });
      ouverts = ouverts.filter(function (q) { return q !== p; });
    }
    function ouvrir(p, b) {
      ouverts.slice().forEach(fermer);
      p.classList.add('is-open');
      b.setAttribute('aria-expanded', 'true');
      var parent = p.offsetParent || document.body;
      var rp = parent.getBoundingClientRect(), rb = b.getBoundingClientRect();
      var haut = rb.bottom - rp.top + parent.scrollTop + 4;
      var gauche = p.getAttribute('data-alignment') === 'right' ? rb.right - rp.left - p.offsetWidth : rb.left - rp.left;
      gauche = Math.max(4 - rp.left, Math.min(gauche, document.documentElement.clientWidth - rp.left - p.offsetWidth - 4));
      p.style.top = haut + 'px';
      p.style.left = gauche + parent.scrollLeft + 'px';
      ouverts.push(p);
      if (p.getAttribute('data-auto-focus') === 'true') { var a = p.querySelector('a[href], button, input'); if (a) a.focus(); }
    }
    document.addEventListener('click', function (e) { ouverts.slice().forEach(function (p) { if (!p.contains(e.target)) fermer(p); }); });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !ouverts.length) return;
      var p = ouverts[0], b = document.querySelector('[aria-controls="' + p.id + '"]');
      fermer(p); if (b) b.focus();
    });
  }

  /* Onglets jQuery UI : au-delà de 3, une liste déroulante les remplace au téléphone (CSS :
   * .nova-onglets-replies). La liste actionne les onglets eux-mêmes (clic sur l'ancre), qui
   * restent dans la page ; elle suit aussi les changements faits autrement. Lancé au chargement
   * complet : jQuery UI construit les onglets après ce script. */
  function ongletsCompacts() {
    Array.prototype.forEach.call(document.querySelectorAll('.wimsbody .ui-tabs'), function (bloc) {
      var nav = bloc.querySelector(':scope > .ui-tabs-nav');
      if (!nav || bloc.querySelector(':scope > .nova-onglets-liste')) return;
      var ancres = nav.querySelectorAll('.ui-tabs-anchor');
      // Libellés coupés (« … », contenu.css : une seule ligne) : le texte entier en info-bulle.
      Array.prototype.forEach.call(ancres, function (a) { if (!a.title) a.title = a.textContent.trim(); });
      if (ancres.length <= 3) return;
      var sansNumero = !!(document.getElementById('nova-seq-sans-numero') && nav.matches('#wims_seq_summary, :has(#wims_seq_summary)'));
      var liste = document.createElement('select');
      liste.className = 'nova-onglets-liste';
      liste.setAttribute('aria-label', texteNova('onglets', 'Tabs'));
      Array.prototype.forEach.call(ancres, function (a, i) {
        var o = document.createElement('option');
        o.value = i;
        // Séquences sans numéro (2026-12-09, utilisateur) : pas de rang devant le titre.
        o.textContent = (sansNumero ? '' : (i + 1) + ' \u00B7 ') + a.textContent.trim();
        liste.appendChild(o);
      });
      var synchroniser = function () {
        Array.prototype.forEach.call(ancres, function (a, i) {
          if (a.parentNode.classList.contains('ui-tabs-active')) liste.value = i;
        });
      };
      synchroniser();
      liste.addEventListener('change', function () { ancres[liste.value].click(); });
      new MutationObserver(synchroniser).observe(nav, { attributes: true, subtree: true, attributeFilter: ['class'] });
      bloc.insertBefore(liste, nav);
      bloc.classList.add('nova-onglets-replies');
    });
  }

  /* Carrousel des exemples de l'accueil du site (themes/_widgets/examples.phtml : #exemples .carousel, une
   * diapositive par div enfant), à la place de Slick (2026-10-03) : même aspect (flèches, points, pause en
   * haut à droite, défilement automatique qui reboucle). Défilement natif (scroll-snap), au doigt aussi ;
   * pas de défilement automatique si l'appareil demande moins d'animations ; pause au survol, au focus,
   * onglet caché. */
  function carrousel() {
    var c = document.querySelector('#exemples .carousel');
    if (!c || c.classList.contains('nova-carrousel')) return;
    var diapos = Array.prototype.filter.call(c.children, function (e) { return e.tagName === 'DIV'; });
    c.classList.add('nova-carrousel');
    if (diapos.length < 2) return;
    var textes = document.getElementById('nova-textes');
    var t = function (nom, defaut) { return (textes && textes.getAttribute('data-' + nom)) || defaut; };
    var n = diapos.length, courant = 0, arrete = false, suspendu = false, minuterie = 0;
    // Défilement automatique par défaut, indépendant du réglage « Animations » (demande de l'utilisateur,
    // 2026-10-07) ; coupé seulement si l'appareil demande de réduire les animations.
    var calme = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var piste = document.createElement('div');
    piste.className = 'nova-car-piste';
    piste.setAttribute('aria-live', 'off');
    c.setAttribute('role', 'region');
    c.setAttribute('aria-roledescription', 'carrousel');
    c.setAttribute('aria-label', t('car-titre', 'Examples'));
    diapos.forEach(function (d, i) {
      d.classList.add('nova-car-diapo');
      d.setAttribute('role', 'group');
      d.setAttribute('aria-roledescription', 'diapositive');
      d.setAttribute('aria-label', t('car-diapo', 'Example %n of %t').replace('%n', i + 1).replace('%t', n));
      piste.appendChild(d);
    });
    var bouton = function (classe, libelle) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = classe;
      b.setAttribute('aria-label', libelle);
      b.title = libelle;
      return b;
    };
    var prec = bouton('nova-car-prec', t('car-prec', 'Previous example'));
    var suiv = bouton('nova-car-suiv', t('car-suiv', 'Next example'));
    var pause = bouton('nova-car-pause', t('car-pause', 'Stop scrolling'));
    var points = document.createElement('div');
    points.className = 'nova-car-points';
    var boutons = diapos.map(function (d, i) {
      var b = bouton('nova-car-point', d.getAttribute('aria-label'));
      b.addEventListener('click', function () { aller(i); });
      points.appendChild(b);
      return b;
    });
    c.appendChild(pause);
    c.appendChild(prec);
    c.appendChild(piste);
    c.appendChild(suiv);
    c.appendChild(points);
    var marquer = function () {
      boutons.forEach(function (b, i) { if (i === courant) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
      diapos.forEach(function (d, i) { d.toggleAttribute('inert', i !== courant); });
    };
    function aller(i) {
      courant = (i + n) % n;
      piste.scrollTo({ left: courant * piste.clientWidth, behavior: calme ? 'auto' : 'smooth' });
      marquer();
    }
    prec.addEventListener('click', function () { aller(courant - 1); });
    suiv.addEventListener('click', function () { aller(courant + 1); });
    var attente = 0;
    piste.addEventListener('scroll', function () {   // glissement au doigt : la diapositive se cale (scroll-snap)
      clearTimeout(attente);
      attente = setTimeout(function () {
        var i = Math.round(piste.scrollLeft / Math.max(1, piste.clientWidth));
        if (i !== courant) { courant = i; marquer(); }
      }, 120);
    });
    var lancer = function () {
      clearInterval(minuterie);
      if (!arrete && !suspendu && !calme) minuterie = setInterval(function () { aller(courant + 1); }, 5000);
    };
    var majPause = function () {
      var libelle = arrete ? t('car-lecture', 'Resume scrolling') : t('car-pause', 'Stop scrolling');
      pause.setAttribute('aria-label', libelle);
      pause.title = libelle;
      pause.classList.toggle('nova-car-arrete', arrete);
    };
    pause.addEventListener('click', function () { arrete = !arrete; majPause(); lancer(); });
    // Suspendu sous la souris, avec le focus dedans ou onglet caché : trois causes séparées (l'une ne lève pas l'autre).
    var survol = false, focus = false;
    var suspendre = function () { suspendu = survol || focus || document.hidden; lancer(); };
    c.addEventListener('mouseenter', function () { survol = true; suspendre(); });
    c.addEventListener('mouseleave', function () { survol = false; suspendre(); });
    c.addEventListener('focusin', function () { focus = true; suspendre(); });
    c.addEventListener('focusout', function (e) { if (!c.contains(e.relatedTarget)) { focus = false; suspendre(); } });
    document.addEventListener('visibilitychange', suspendre);
    if (calme) { arrete = true; pause.hidden = true; }
    majPause();
    marquer();
    lancer();
  }

  /* Exercice (OEF, scripts/oef : div.send_answer « Envoyer la réponse », div.oef_buttons « Continuer la série
   * avec l'exercice suivant ») : au téléphone, le bloc de boutons reste en bas de l'écran tant que sa place
   * dans la page est plus bas ; quand l'élève y arrive, il la reprend et défile avec la page (demande de
   * l'utilisateur, 2026-10-03). Pas de position: sticky : .wimsbody défile en largeur au téléphone (filet de
   * sécurité, contenu.css), un élément collant s'y collerait, hors de l'écran. Un repère après le bloc
   * marque sa place ; une cale garde sa hauteur quand il est fixé. « Continuer la série… » devient
   * « Exercice suivant ». */
  function boutonsCollants() {
    var textes = document.getElementById('nova-textes');
    var suivant = document.querySelector('#oef_serie_nextexo .oef_serie_nextexo');
    if (suivant) {
      var libelle = textes && textes.getAttribute('data-exo-suivant');
      if (libelle) { suivant.textContent = libelle; suivant.closest('a').title = libelle; }
    }
    // Série terminée (scripts/oef/answer.phtml : .oef_modulescore ; il ne reste que « Recommencer » dans
    // #oef_actions) : « Revenir à la liste », le lien de retour de la barre du haut (« ← Retour » d'une
    // feuille, retour de la fenêtre d'examen), devant « Recommencer » (demande de l'utilisateur, 2026-10-03).
    var actions = document.getElementById('oef_actions');
    var retour = document.querySelector('#wimstopbox .nova-retour-lien, #wimstopbox .menuitem.back > a');
    if (actions && retour && document.querySelector('.oef_modulescore') && !actions.querySelector('.nova-revenir-liste')) {
      var lien = retour.cloneNode(true);
      lien.removeAttribute('id'); lien.removeAttribute('title'); lien.removeAttribute('aria-label');
      lien.className = 'wims_button nova-revenir-liste';
      lien.textContent = (textes && textes.getAttribute('data-revenir-liste')) || 'Back to the list';
      var recommencer = actions.querySelector('#oef_serie_renew, #oef_renew');
      var place = recommencer ? recommencer.parentNode : actions;
      place.insertBefore(lien, recommencer || place.firstChild);
    }
    var blocs = Array.prototype.filter.call(document.querySelectorAll('.wimsbody .send_answer, .wimsbody .oef_buttons, #oef_actions:has(.nova-revenir-liste), .wimsbody .nova-cg-actions'), function (b) { return b.querySelector('input[type="submit"], a, button'); });
    if (!blocs.length || !window.IntersectionObserver || !window.matchMedia) return;
    var telephone = window.matchMedia('(max-width: 639.98px)');
    blocs.forEach(function (bloc) {
      var repere = document.createElement('span');
      repere.className = 'nova-collant-repere';
      repere.setAttribute('aria-hidden', 'true');
      bloc.parentNode.insertBefore(repere, bloc.nextSibling);
      var cale = document.createElement('div');
      cale.className = 'nova-collant-cale';
      cale.setAttribute('aria-hidden', 'true');
      var dessous = false;
      var appliquer = function () {
        var fixer = telephone.matches && dessous && bloc.getClientRects().length > 0;
        if (fixer === bloc.classList.contains('nova-collant')) return;
        if (fixer) {
          // La cale doit tenir exactement la place du bloc, marges comprises (celles de ses paragraphes
          // traversent le bloc) : sinon le repère bouge de quelques pixels et le bloc se fixe et se libère
          // sans fin à cet endroit, il « vibre » (signalé par l'utilisateur, 2026-11-04). On mesure le repère
          // avant et après, et on corrige la hauteur de la cale de l'écart.
          var avant = repere.getBoundingClientRect().top, hauteur = bloc.offsetHeight;
          cale.style.height = hauteur + 'px';
          bloc.parentNode.insertBefore(cale, bloc);
          bloc.classList.add('nova-collant');
          var ecart = avant - repere.getBoundingClientRect().top;
          if (ecart) cale.style.height = Math.max(0, hauteur + ecart) + 'px';
        } else {
          bloc.classList.remove('nova-collant');
          if (cale.parentNode) cale.parentNode.removeChild(cale);
        }
        document.documentElement.classList.toggle('nova-boutons-collants', !!document.querySelector('.nova-collant'));
      };
      new IntersectionObserver(function (entrees) {
        var e = entrees[entrees.length - 1];
        dessous = !e.isIntersecting && e.boundingClientRect.top > 0;   // place du bloc plus bas que l'écran
        appliquer();
      }).observe(repere);
      if (telephone.addEventListener) telephone.addEventListener('change', appliquer);
    });
  }

  /* Accueil (enseignant, élève) : onglet « Feuilles » ouvert par défaut plutôt que le premier, souvent « Documents » (2026-11-19,
   * utilisateur). Le script de WIMS (scripts/adm/tabscript) ouvre l'onglet gardé dans sessionStorage (<nom>_selectedTab), sinon
   * le premier. Nova y écrit le rang de l'onglet des feuilles quand rien n'est gardé, ou quand la valeur gardée est celle qu'il a
   * lui-même écrite (nova-<nom>_selectedTab ; le rang change d'une classe à l'autre) ; un onglet choisi à la main est respecté.
   * Appelée dès l'exécution de nova.js (différé : page lue), avant le « ready » de jQuery qui construit les onglets. std-listes. */
  function ongletFeuilles() {
    if (standard('listes')) return;
    ['supervisor_list', 'user_list'].forEach(function (nom) {
      var w = document.getElementById('widget_' + nom);
      if (!w) return;
      var liens = Array.prototype.slice.call(w.querySelectorAll(':scope > ul > li > a'));
      var k = liens.findIndex(function (a) { return a.classList.contains('wims_sheet_item'); });
      var cle = nom + '_selectedTab', auto = 'nova-' + cle;
      try {
        var v = sessionStorage.getItem(cle);
        if (v !== null && v !== sessionStorage.getItem(auto)) return;
        k = String(Math.max(0, k));
        sessionStorage.setItem(cle, k);
        sessionStorage.setItem(auto, k);
      } catch (e) { /* stockage refusé : premier onglet, comme WIMS */ }
    });
  }

  /* Bouton « Enregistrer » collant (2026-11-19, utilisateur ; page Modifier d'une séquence, contenu d'un examen) : <bloc> (le
   * bouton et ce qui l'entoure) est fixé en bas de l'écran, à la largeur de <ref>, tant que sa place est plus bas ; arrivé à sa
   * place, il la reprend. Sans cadre (« bouton seul ») : le bouton avec une ombre et, quand c'est modifié, <avis> en pastille.
   * Même principe que boutonsCollants (repère après le bloc, cale à sa place), pas de position sticky (.wimsbody défile en x).
   * <ref> masqué (onglet fermé) : rien de fixé. <seulVu> : fixé seulement quand <ref> est à l'écran (deux formulaires l'un sous
   * l'autre, page Apparence du site : un seul bouton flotte). Renvoie regler(modifie). */
  function barreEnregistrer(bloc, ref, avis, seulVu) {
    bloc.classList.add('nova-seq-enreg');
    var texte = document.createElement('span');
    texte.className = 'nova-seq-enreg-avis';
    texte.textContent = avis;
    texte.hidden = true;
    texte.setAttribute('role', 'status');
    bloc.insertBefore(texte, bloc.firstChild);
    var regler = function (modifie) {
      texte.hidden = !modifie;
      bloc.classList.toggle('nova-seq-enreg-modifie', !!modifie);
    };
    if (!window.IntersectionObserver) return regler;
    var repere = document.createElement('span');
    repere.className = 'nova-collant-repere';
    repere.setAttribute('aria-hidden', 'true');
    bloc.parentNode.insertBefore(repere, bloc.nextSibling);
    var cale = document.createElement('div');
    cale.className = 'nova-collant-cale';
    cale.setAttribute('aria-hidden', 'true');
    var dessous = false, vu = !seulVu;
    var placer = function () {
      if (!bloc.classList.contains('nova-seq-enreg-fixe')) return;
      // Cale sans largeur (formulaire de WIMS en flex, page Apparence : vu le 2026-12-03) : largeur de <ref>.
      var r = cale.parentNode ? cale.getBoundingClientRect() : null;
      if (!r || !r.width) r = ref.getBoundingClientRect();
      bloc.style.left = Math.max(8, r.left) + 'px';
      bloc.style.width = Math.min(r.width, document.documentElement.clientWidth - 16) + 'px';
    };
    var appliquer = function () {
      var fixer = dessous && vu && ref.getClientRects().length > 0;
      if (fixer === bloc.classList.contains('nova-seq-enreg-fixe')) return;
      if (fixer) {
        // Cale = place exacte du bloc, marges comprises (fixe, il perd marges et espacements) : sinon le repere bouge, le
        // bloc se libere et se refixe sans fin a cet endroit, il « vibre » (signale par l'utilisateur, 2026-11-25, page
        // Modifier d'une sequence ; meme correction que boutonsCollants). Ecart mesure sur le repere, corrige sans seuil.
        var avant = repere.getBoundingClientRect().top, hauteur = bloc.offsetHeight;
        cale.style.height = hauteur + 'px';
        bloc.parentNode.insertBefore(cale, bloc);
        bloc.classList.add('nova-seq-enreg-fixe');
        var ecart = avant - repere.getBoundingClientRect().top;
        if (ecart) cale.style.height = Math.max(0, hauteur + ecart) + 'px';
        placer();
      } else {
        bloc.classList.remove('nova-seq-enreg-fixe');
        bloc.style.left = bloc.style.width = '';
        if (cale.parentNode) cale.parentNode.removeChild(cale);
      }
      document.documentElement.classList.toggle('nova-boutons-collants', !!document.querySelector('.nova-collant, .nova-seq-enreg-fixe'));
    };
    new IntersectionObserver(function (entrees) {
      var e = entrees[entrees.length - 1];
      dessous = !e.isIntersecting && e.boundingClientRect.top > 0;
      appliquer();
    }).observe(repere);
    if (seulVu) new IntersectionObserver(function (entrees) {
      vu = entrees[entrees.length - 1].isIntersecting;
      appliquer();
    }).observe(ref);
    // <ref> qui apparaît (onglet ouvert après le chargement) : l'observateur du repère ne se redéclenche pas tant que le repère
    // reste hors de l'écran (vu le 2026-11-19, contenu d'un examen au téléphone) ; la taille de <ref> change, elle.
    if (window.ResizeObserver) new ResizeObserver(function () { appliquer(); placer(); }).observe(ref);
    window.addEventListener('resize', placer);
    return regler;
  }

  /* Mot de passe : un œil dans le champ pour vérifier ce qu'on a tapé (demande de l'utilisateur,
   * 2026-10-05). Tous les champs de mot de passe de la page (connexion, changement de mot de passe…). Le
   * champ redevient masqué à l'envoi du formulaire. */
  function oeilMotDePasse() {
    var textes = document.getElementById('nova-textes');
    var t = function (nom, defaut) { return (textes && textes.getAttribute('data-' + nom)) || defaut; };
    document.querySelectorAll('.wimsbody input[type="password"]').forEach(function (champ) {
      if (champ.closest('.nova-mdp')) return;
      var parent = champ.parentNode;
      var plein = champ.offsetWidth > 0 && champ.offsetWidth >= parent.clientWidth - 2;
      var boite = document.createElement('span');
      boite.className = 'nova-mdp' + (plein ? ' nova-mdp-plein' : '');
      parent.insertBefore(boite, champ);
      boite.appendChild(champ);
      var bouton = document.createElement('button');
      bouton.type = 'button';
      bouton.className = 'nova-mdp-oeil';
      var majour = function () {
        var visible = champ.type === 'text';
        bouton.setAttribute('aria-pressed', visible ? 'true' : 'false');
        bouton.setAttribute('aria-label', visible ? t('mdp-masquer', 'Hide password') : t('mdp-afficher', 'Show password'));
        bouton.title = bouton.getAttribute('aria-label');
      };
      bouton.addEventListener('click', function () {
        champ.type = champ.type === 'password' ? 'text' : 'password';
        majour();
      });
      if (champ.form) champ.form.addEventListener('submit', function () { champ.type = 'password'; majour(); });
      majour();
      boite.appendChild(bouton);
    });
  }

  /* Page de réponse d'un exercice : le focus va au seul bouton pour continuer, « Exercice suivant »
   * (a#oef_serie_nextexo, le lien lui-même) ou, en fin de série, « Revenir à la liste » (boutonsCollants) : Entrée suffit pour
   * passer à la suite (demande de l'utilisateur, 2026-10-05). Sans défilement, et pas si le focus est déjà
   * ailleurs. */
  function focusSuite() {
    if (!document.querySelector('.wimsbody .oefanswer')) return;
    var actif = document.activeElement;
    if (actif && actif !== document.body && actif !== document.documentElement) return;
    var bouton = document.querySelector('a#oef_serie_nextexo[href], #oef_serie_nextexo a[href]') || document.querySelector('#oef_actions a.nova-revenir-liste[href]');
    if (!bouton) return;
    try { bouton.focus({ preventScroll: true }); } catch (e) { bouton.focus(); }
  }

  /* Connexion à une classe (adm/class/classes, authparticipant et authsupervisor) : focus sur
   * l'identifiant, ou sur le mot de passe s'il est déjà rempli (retour après une erreur) ou seul
   * (enseignant). Rien si le visiteur a déjà placé le focus ailleurs avant le passage du script.
   */
  function focusConnexion() {
    var actif = document.activeElement;
    if (actif && actif !== document.body && actif !== document.documentElement) return;
    var login = document.querySelector('input#login[name="auth_user"]');
    var motDePasse = document.querySelector('input#password[name="auth_password"]');
    var cible = login && !login.value ? login : motDePasse;
    if (cible && cible.form) cible.focus();
  }

  // Participant connecte (2026-11-11) : le point vert de .wims_connected::after devient un vrai element, qui peut
  // porter une info-bulle (\u00ab En ligne \u00bb) et un texte pour les lecteurs d'ecran. Pas sur la phrase de
  // l'accueil (p), qui le dit deja.
  function enLigne() {
    var els = document.querySelectorAll('.wims_connected:not(p)');
    var textes = document.getElementById('nova-textes');
    var mot = (textes && textes.getAttribute('data-texte-en-ligne')) || 'Online';
    // WIMS ecrit aussi title="connected" (anglais, en dur) sur le lien du nom (usermanage userlist, regmanage :
    // wims_ref_title) et sur le nom de la fiche d'un participant, CONNECTE OU NON (usermanage/userprop.phtml).
    Array.prototype.forEach.call(document.querySelectorAll('[title="connected"]'), function (x) {
      if (x.closest('.wims_connected')) x.title = mot; else x.removeAttribute('title');
    });
    if (!els.length) return;
    Array.prototype.forEach.call(els, function (el) {
      if (el.querySelector('.nova-en-ligne')) return;
      var point = document.createElement('span');
      point.className = 'nova-en-ligne';
      point.title = mot;
      point.setAttribute('role', 'img');
      point.setAttribute('aria-label', mot);
      el.appendChild(point);
      el.classList.add('nova-en-ligne-pose');
      // WIMS ecrit l'info-bulle du nom en anglais, en dur (adm/class/livret/user.phtml : title="connected").
      if (el.hasAttribute('title')) el.title = mot;
    });
  }


  /* Cellule de tableau cliquable en entier (2026-11-11, utilisateur) : dans un tableau de WIMS (wimstable, wimsborder), une
   * cellule qui contient UN SEUL élément cliquable (lien, bouton, case à cocher, bouton radio) et peu d'autre texte (60
   * caractères au plus) le déclenche quand on clique ailleurs dans la cellule. Exclus : exercices (énoncé, réponse, Dynapi),
   * cellules avec un champ à remplir, une liste déroulante, un tableau imbriqué ou une image cliquable, et tout lien d'action
   * (job=del…, deactivate, expire… : beaucoup d'« Effacer » de WIMS sont des GET ; ou confirm()). Pas de clic si
   * l'élève sélectionne du texte. Clic transmis par createEvent (Dynapi remplace MouseEvent), touches Ctrl/Maj gardées. */
  function cellulesCliquables() {
    if (standard('tableaux')) return;   // réglage « Tableaux du thème standard »
    var CLIQUABLE = 'a[href], button, input[type="submit"], input[type="button"], input[type="reset"], input[type="checkbox"], input[type="radio"]';
    var BLOQUANT = 'input:not([type="submit"]):not([type="button"]):not([type="reset"]):not([type="checkbox"]):not([type="radio"]):not([type="hidden"]), select, textarea, table, [contenteditable], img[usemap], .wims_grabbable';
    var ACTION = /[?&+](?:job|cmd)=(?:del|erase|remove|clean|deactiv|reactiv|activ|expire|close|restore|reset|purge|empty)/i;
    var cibles = new WeakMap();
    var cellules = document.querySelectorAll('.wimsbody :is(table.wimstable, table.wimsborder) > :is(tbody, thead, tfoot) > tr > :is(td, th)');
    if (cellules.length > 6000) return;
    Array.prototype.forEach.call(cellules, function (c) {
      if (c.closest('.oefstatement, .oefanswer, form[name="replyform"]') || c.querySelector(BLOQUANT)) return;
      // En-tete d'un tableau triable (Tablesort de WIMS : role columnheader, data-sort-method) : un clic sur la case trie ;
      // seul le lien lui-meme ouvre sa page (vecu le 2026-11-27, page Notes : tri puis detail de la feuille).
      if (c.matches('thead th') && (c.getAttribute('role') === 'columnheader' || c.hasAttribute('data-sort-method') || c.closest('tr[data-sort-method]'))) return;
      var liens = c.querySelectorAll(CLIQUABLE);
      if (liens.length !== 1) return;
      var lien = liens[0];
      if (lien.disabled || lien.getAttribute('aria-disabled') === 'true') return;
      // Jamais une action (effacer, désactiver, expirer…) : un clic à côté ne doit rien changer.
      if (ACTION.test(lien.getAttribute('href') || '') || /confirm/.test(lien.getAttribute('onclick') || '')) return;
      var reste = c.textContent.replace(lien.textContent, '').replace(/\s+/g, '');
      if (reste.length > 60) return;
      cibles.set(c, lien);
      c.classList.add('nova-cellule-clic');
    });
    document.addEventListener('click', function (ev) {
      if (ev.button !== 0 || ev.defaultPrevented) return;
      var c = ev.target.closest && ev.target.closest('.nova-cellule-clic');
      var lien = c && cibles.get(c);
      if (!lien || ev.target.closest('a[href], button, input, label, select, textarea, summary')) return;
      var choix = window.getSelection && String(window.getSelection());
      if (choix) return;
      var e = document.createEvent('MouseEvents');
      e.initMouseEvent('click', true, true, window, 1, ev.screenX, ev.screenY, ev.clientX, ev.clientY, ev.ctrlKey, ev.altKey, ev.shiftKey, ev.metaKey, 0, null);
      lien.dispatchEvent(e);
      if (lien.matches('input[type="checkbox"], input[type="radio"]')) lien.focus();
    });
  }


  /* Éditeur de code (CodeMirror 6, js/cm6.js ; 2026-11-18, utilisateur) : page de présentation d'une feuille
   * (adm/class/sheet, #prpage) et documents de la classe (adm/doc, #doc_content) en langue des documents ; et PARTOUT où
   * WIMS lançait EditArea (scripts/js/edit_area.phtml : Modtool, createxo, classes/fr, oefpython…) : editAreaLoader.init
   * s'exécute dans l'en-tête et n'inscrit l'éditeur que dans window.editAreas ; il ne se construit qu'au chargement de la
   * page (eAL.start, rappelé par minuterie), après nova.js. On reprend ses réglages (syntaxe, lecture seule, choix de
   * syntaxe), on retire l'inscription et on fait taire start pour ces zones. \special{editarea} d'un exercice : textarea
   * #wims_show en lecture seule (EditArea n'y démarre pas : identifiant différent, en-tête déjà écrit). Fichiers de Modtool
   * marqués wimsdata ou wimsoef par WIMS : langue d'après l'extension (.css, .js, .html, .py, .gp…).
   * Textes : #nova-editeur-textes (header.phtml, docheader.phtml, tail.phtml). Pas au téléphone pour l'instant (pas de
   * pointeur fin ; utilisateur) : EditArea ou la zone de WIMS restent ; réglage standard « textes » : idem. */
  function editeursCode() {
    var meta = document.querySelector('meta[name="nova-cm6"]');
    var moi = document.querySelector('script[src*="/js/nova.js"]');
    if (!meta || !moi || standard('textes')) return;
    if (window.matchMedia && !window.matchMedia('(any-pointer: fine)').matches) return;
    var cibles = [], pris = {};
    var deja = function (z) { return cibles.some(function (c) { return c.zone === z; }); };
    var doc = document.querySelector('#prpage textarea[name="wims_deposit"], textarea#doc_content');
    if (doc && !doc.readOnly) cibles.push({ zone: doc, langue: 'wimsdoc' });
    var eal = window.editAreaLoader, eas = window.editAreas;
    if (eal && eas && typeof eal.start === 'function') {
      var fichier = document.querySelector('input[type="hidden"][name="fname"]');
      var ext = fichier ? (fichier.value.match(/\.(\w+)$/) || [])[1] : '';
      var PAR_EXT = { css: 'css', js: 'js', mjs: 'js', json: 'js', html: 'html', htm: 'html', svg: 'html', xml: 'html', py: 'python',
        gp: 'gp', m: 'octave', flydraw: 'flydraw', phtml: 'wims', proc: 'wims', oef: 'wimsoef', diff: 'diff' };
      Object.keys(eas).forEach(function (id) {
        var z = document.getElementById(id), r = (eas[id] && eas[id].settings) || {};
        if (!z || z.tagName !== 'TEXTAREA' || deja(z)) return;
        var langue = r.syntax || 'wimsoef';
        if ((langue === 'wimsdata' || langue === 'wimsoef') && ext && PAR_EXT[ext.toLowerCase()]) langue = PAR_EXT[ext.toLowerCase()];
        pris[id] = true;
        cibles.push({ zone: z, langue: langue, lecture: r.is_editable === false || z.readOnly,
          choix: /syntax_selection/.test(String(r.toolbar)) ? String(r.syntax_selection_allow || '').split(/\s*,\s*/).concat(['diff']) : null });
        delete eas[id];
      });
      if (Object.keys(pris).length) {
        var depart = eal.start;
        eal.start = function (id) { if (!pris[id]) return depart.apply(this, arguments); };
      }
    }
    document.querySelectorAll('textarea[id^="wims_show"][readonly]').forEach(function (z) {
      if (!deja(z)) cibles.push({ zone: z, langue: 'wimsoef', lecture: true });
    });
    if (!cibles.length) return;
    var tx = document.getElementById('nova-editeur-textes');
    var PHRASES = { 'find': 'Find', 'replace': 'Replace', 'next': 'next', 'previous': 'previous', 'match-case': 'match case',
      'regexp': 'regexp', 'by-word': 'by word', 'replace-1': 'replace', 'replace-all': 'replace all', 'close': 'close',
      'go-to-line': 'Go to line', 'go': 'go', 'source': 'Source', 'control-character': 'Control character', 'undo': 'Undo',
      'redo': 'Redo', 'text-size': 'Text size', 'smaller': 'Smaller text', 'larger': 'Larger text', 'default': 'Default',
      'full-screen': 'Full screen', 'exit-full-screen': 'Exit full screen', 'syntax': 'Syntax', 'of': 'of',
      'no-results': 'No results', 'show-replace': 'Show replace', 'all': 'all', 'current-match': 'current match',
      'replaced': 'replaced $ matches', 'replaced-line': 'replaced match on line $', 'on-line': 'on line' };
    var textes = {};
    if (tx) Object.keys(PHRASES).forEach(function (k) { var v = tx.getAttribute('data-' + k); if (v) textes[PHRASES[k]] = v; });
    var base = moi.src.replace(/nova\.js(\?.*)?$/, ''), v = encodeURIComponent(meta.getAttribute('content') || '');
    var adresse = function (f) { return base + 'cm6-' + f + '.js?v=' + v; };
    var lancer = function () {
      if (!window.NovaEditeur) return;
      cibles.forEach(function (c) {
        if (c.zone.classList.contains('nova-editeur-zone')) return;
        try {
          window.NovaEditeur.creer(c.zone, { textes: textes, langue: c.langue, choix: c.choix, lecture: c.lecture, adresse: adresse });
        } catch (x) { c.zone.classList.remove('nova-editeur-zone'); }
      });
    };
    if (window.NovaEditeur) { lancer(); return; }
    var sc = document.createElement('script');
    sc.src = base + 'cm6.js?v=' + v;
    sc.onload = lancer;
    document.head.appendChild(sc);
  }

  /* Largeur de lecture (2026-11-27, utilisateur ; cadre.css) : la page est limitée à 70rem ; quand son contenu déborde
   * (grand tableau des notes, liste d'élèves à colonnes nombreuses), elle reprend toute la largeur. Une seule lecture,
   * à la fin du démarrage, avant les calques de Dynapi (posés après « load »). */
  // Logo de la classe (#classlogo, float_left/right) ou du titre WIMS (.wimslogo) : il ne flotte plus (2026-11-27,
  // utilisateur). Logo et titre sont ranges dans une grille (.nova-titre-rangee) : colonnes laterales de la largeur du logo
  // (--nova-logo-place), logo au bord du contenu de la page, a gauche ou a droite selon la classe, titre centre sur la page.
  // Peu de place (telephone) : logo et titre reduits ensemble, par pas (--nova-logo-h de 100 a 40 px, titre jusqu'a 20 px),
  // jusqu'a ce que le titre tienne en deux lignes sans mot coupe ; sinon logo au-dessus du titre, au meme bord
  // (nova-titre-rangee-etroite). Sans nova.js : comme WIMS.
  function titresCentres() {
    var rangees = [];
    Array.prototype.forEach.call(document.querySelectorAll('#classlogo, .wimslogo'), function (logo) {
      var titre = logo.nextElementSibling;
      if (!titre || !(titre.matches('h1, h2, .title_box, [id^="wims_modu_title"]') || titre.querySelector('h1'))) return;
      var rangee = document.createElement('div');
      rangee.className = 'nova-titre-rangee' + (logo.classList.contains('float_right') || logo.classList.contains('wimslogo') ? ' nova-logo-droite' : '');
      logo.parentNode.insertBefore(rangee, logo);
      rangee.appendChild(logo);
      rangee.appendChild(titre);
      rangees.push(rangee);
    });
    if (!rangees.length) return;
    var PAS = 6, LOGO_MIN = 40, TITRE_MIN = 20;
    function poser(r, h, taille) {
      r.style.setProperty('--nova-logo-h', h + 'px');
      if (r.novaTitre) r.novaTitre.style.fontSize = taille ? taille + 'px' : '';
      r.style.setProperty('--nova-logo-place', Math.ceil(r.firstElementChild.getBoundingClientRect().width) + 'px');
    }
    function tient(r) {
      var t = r.novaTitre;
      if (!t) return true;
      var lh = parseFloat(getComputedStyle(t).lineHeight) || parseFloat(getComputedStyle(t).fontSize) * 1.25;
      return t.scrollWidth <= t.clientWidth + 1 && t.getBoundingClientRect().height <= 2 * lh + 2;
    }
    function ajuster() {
      rangees.forEach(function (r) {
        r.classList.remove('nova-titre-rangee-etroite');
        var titre = r.lastElementChild;
        r.novaTitre = titre.matches('h1, h2') ? titre : titre.querySelector('h1');
        if (r.novaTitre) r.novaTitre.style.fontSize = '';
        var taille0 = r.novaTitre ? parseFloat(getComputedStyle(r.novaTitre).fontSize) : 0;
        r.style.removeProperty('--nova-logo-h');
        var img = r.firstElementChild.querySelector('img');
        var h0 = img ? Math.min(100, Math.round(img.getBoundingClientRect().height)) || 100 : 100;
        for (var i = 0; i <= PAS; i++) {
          var h = Math.round(h0 - (h0 - Math.min(h0, LOGO_MIN)) * i / PAS);
          var taille = i ? Math.max(TITRE_MIN, taille0 - (taille0 - TITRE_MIN) * i / PAS) : 0;
          poser(r, h, taille);
          if (tient(r)) return;
        }
        poser(r, h0, 0);
        r.classList.add('nova-titre-rangee-etroite');
      });
    }
    ajuster();
    rangees.forEach(function (r) {
      var img = r.firstElementChild.querySelector('img');
      if (img && !img.complete) img.addEventListener('load', ajuster);
    });
    var minuterie, largeur = window.innerWidth;
    window.addEventListener('resize', function () {
      if (window.innerWidth === largeur) return;
      largeur = window.innerWidth;
      clearTimeout(minuterie); minuterie = setTimeout(ajuster, 150);
    });
  }

  function largeurPage() {
    var page = document.querySelector('#wimspagebox .wimsbody');
    if (!page || page.classList.contains('nova-page-large')) return;
    if (page.scrollWidth > page.clientWidth + 2) page.classList.add('nova-page-large');
  }

  /* Parenthèses non appariées (2026-12-08, utilisateur : « C'est Noël ! ... :) » refusé). WIMS (src/wims.c) refuse
   * toute requête dont un paramètre a des ( ) [ ] { } non appariés ou mal imbriqués (sauf wims_deposit et freepar_...),
   * avant tout fichier du thème : page d'erreur « parenthèses mal fermées ». Un smiley « :) », un intervalle « [0 ; 1[ »
   * ou une parenthèse ouverte dans un titre suffisent. Nova, à l'envoi d'un formulaire des pages de classe et du forum,
   * remplace dans les champs de TEXTE LIBRE (zones de texte, titres, sujets) les seuls caractères non appariés par leur
   * entité HTML (&#41; ...), affichée à l'identique ; un champ accepté par WIMS n'est jamais changé. Par « formdata »
   * (après la recopie de TinyMCE), en capture sur le document. Pas les champs d'expressions (filtres, conditions,
   * restrictions d'accès, paramètres d'exercices) ni les autres modules (réponses d'exercices : l'erreur y est voulue). */
  var PARENTHESES_OUVRANTES = '([{', PARENTHESES_FERMANTES = ')]}';
  // Copie de la règle de WIMS (src/Lib/liblines.c, _check_parentheses style 1 et find_matching) : vrai si accepté.
  function parenthesesWims(s) {
    function correspondante(i, c) {
      var n = { '(': 0, '[': 0, '{': 0 };
      for (var k = i; k < s.length; k++) {
        var x = s.charAt(k), o = PARENTHESES_FERMANTES.indexOf(x);
        if (PARENTHESES_OUVRANTES.indexOf(x) >= 0) n[x]++;
        else if (o >= 0) n[PARENTHESES_OUVRANTES.charAt(o)]--;
        else continue;
        if (n['('] < 0 || n['['] < 0 || n['{'] < 0) return (x === c && n['('] <= 0 && n['['] <= 0 && n['{'] <= 0) ? k : -1;
      }
      return -1;
    }
    function verifier(a, b) {
      for (var i = a; i < b; i++) {
        var x = s.charAt(i);
        if (PARENTHESES_FERMANTES.indexOf(x) >= 0) return false;
        var o = PARENTHESES_OUVRANTES.indexOf(x);
        if (o < 0) continue;
        var f = correspondante(i + 1, PARENTHESES_FERMANTES.charAt(o));
        if (f < 0 || f >= b) return false;
        if (!verifier(i + 1, f)) return false;
        i = f;
      }
      return true;
    }
    return verifier(0, s.length);
  }
  function entiteParenthese(x) { return '&#' + x.charCodeAt(0) + ';'; }
  // Caractères non appariés (pile) remplacés par leur entité ; sinon, si la règle de WIMS refuse encore, tous.
  function parenthesesCorrigees(s) {
    var pile = [], seuls = {};
    for (var i = 0; i < s.length; i++) {
      var x = s.charAt(i), o = PARENTHESES_OUVRANTES.indexOf(x), f = PARENTHESES_FERMANTES.indexOf(x);
      if (o >= 0) pile.push(i);
      else if (f >= 0) {
        if (pile.length && s.charAt(pile[pile.length - 1]) === PARENTHESES_OUVRANTES.charAt(f)) pile.pop();
        else seuls[i] = 1;
      }
    }
    pile.forEach(function (k) { seuls[k] = 1; });
    var r = '';
    for (var j = 0; j < s.length; j++) r += seuls[j] ? entiteParenthese(s.charAt(j)) : s.charAt(j);
    if (!parenthesesWims(r)) r = s.replace(/[()\[\]{}]/g, entiteParenthese);
    return r;
  }
  function parenthesesFormulaires() {
    var m = document.querySelector('meta[name="nova-module"]');
    var module = m ? m.getAttribute('content') || '' : '';
    if (!/^adm\/(class|forum)\//.test(module)) return;
    var EXCLUS = /^(wims_deposit|freepar_.*|varfilter|accessdef|hidden_condition|pr_cssfile|loginlist|.*parm.*|cutt.*|tc_value|tc_name)$/;
    var TITRES = /(^|_)(title|titre|subject)$/;
    document.addEventListener('formdata', function (e) {
      var form = e.target;
      if (!form || !form.elements || !e.formData) return;
      var noms = [];
      e.formData.forEach(function (v, n) { if (typeof v === 'string' && noms.indexOf(n) < 0) noms.push(n); });
      noms.forEach(function (n) {
        if (EXCLUS.test(n)) return;
        var champ = form.elements[n];
        if (champ && !champ.tagName && champ.length) champ = champ[0];
        if (!champ || !champ.tagName) return;
        var libre = champ.tagName === 'TEXTAREA' || (champ.tagName === 'INPUT' && /^(text|search|)$/.test(champ.getAttribute('type') || '') && TITRES.test(n));
        if (!libre) return;
        var valeurs = e.formData.getAll(n), change = false;
        valeurs = valeurs.map(function (v) {
          if (typeof v !== 'string' || parenthesesWims(v)) return v;
          change = true;
          return parenthesesCorrigees(v);
        });
        if (!change) return;
        e.formData.delete(n);
        valeurs.forEach(function (v) { e.formData.append(n, v); });
      });
    }, true);
  }

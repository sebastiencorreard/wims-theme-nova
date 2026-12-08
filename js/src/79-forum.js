  /* ===== js/src/79-forum.js : forum de la classe (adm/forum/mboard) ===== */
  /* Forum façon Nova (2026-12-08, utilisateur, maquette avatar-forum-2026-12-08) : mêmes pages et mêmes liens de WIMS,
   * autre mise en forme. Listes (par date, du mois, par sujet) en cartes : initiales de l'auteur, ou son avatar s'il le
   * montre à sa classe ; sujet (« Re: » devient l'étiquette « Réponse ») ; auteur et date relative ; non lus marqués ;
   * nombre de réponses d'un fil. Page d'un message et « Tout le fil » : tout le fil en conversation (messages de
   * l'enseignant en couleur d'accent), « Citer » et « Répondre » sous chaque message, « Voir la source » et, pour
   * l'enseignant, « Effacer » (avec confirmation) dans le menu « ... ». Données : _widgets/forum.phtml. Réglage « Listes
   * du thème standard » : rien de tout cela. */
  function forumNova() {
    var tx = document.getElementById('nova-forum');
    var racine = document.documentElement;
    if (!tx) return;
    try {
      if (standard('listes')) return;
      forumMettreEnForme(tx);
    } finally {
      racine.classList.add('nova-forum-pret');
    }
  }

  function forumMettreEnForme(tx) {
    var t = function (k) { return tx.getAttribute('data-t-' + k) || ''; };
    var el = function (tag, classe, texte) { var e = document.createElement(tag); if (classe) e.className = classe; if (texte != null) e.textContent = texte; return e; };
    var contenu = document.querySelector('.wimsbody .wims_content');
    if (!contenu) return;
    var job = tx.getAttribute('data-job') || 'list';
    var prof = tx.getAttribute('data-prof') === 'oui';
    var lang = document.documentElement.lang || 'fr';
    document.documentElement.classList.add('nova-forum');

    // Auteurs (nom -> login), avatars montrés (login -> choix), réponses par fil.
    var logins = {}, avatars = {}, fils = {};
    ((document.getElementById('nova-forum-auteurs') || {}).textContent || '').split('\n').forEach(function (l) {
      var i = l.indexOf('|');
      if (i > 0) logins[l.slice(i + 1).trim()] = l.slice(0, i).trim();
    });
    var listeAv = document.getElementById('nova-forum-avatars');
    if (listeAv) [].forEach.call(listeAv.querySelectorAll('[data-login][data-choix]'), function (f) { avatars[f.getAttribute('data-login')] = f.getAttribute('data-choix'); });
    // Fils (_procs/forum.sh fils) : « <origine> <réponses> <AAAAMMJJ> <hh:mm:ss> <non lus> ».
    ((document.getElementById('nova-forum-fils') || {}).textContent || '').split('\n').forEach(function (l) {
      var m = /^\s*(\d+_\d+)\s+(\d+)\s+(\S+)\s+(\S+)\s+(\d+)/.exec(l);
      if (m) fils[m[1]] = { n: +m[2], d: lireDate(m[3] + ' ' + m[4]), k: +m[5] };
    });
    var parSujet = tx.getAttribute('data-job') === 'threadlist';
    var aDessiner = [];

    function initiales(nom) {
      var mots = (nom || '?').trim().split(/\s+/).filter(Boolean);
      return ((mots[0] || '?').charAt(0) + (mots.length > 1 ? mots[mots.length - 1].charAt(0) : '')).toUpperCase();
    }
    // Pastille de l'auteur : initiales, couleur tirée du nom (accent pour l'enseignant), avatar par-dessus s'il le montre.
    function pastille(nom, login) {
      var p = el('span', 'nova-forum-ini', initiales(nom));
      p.setAttribute('aria-hidden', 'true');
      if (login === 'supervisor') p.classList.add('nova-forum-ini-prof');
      else {
        var h = 0;
        (nom || '').split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) % 997; });
        p.classList.add('nova-forum-ini-' + (h % 6));
      }
      var lg = login || logins[(nom || '').trim()];
      if (lg && avatars[lg]) aDessiner.push([p, avatars[lg]]);
      return p;
    }
    // Date relative (« il y a 5 minutes », « hier, 22:56 », « lundi, 10:02 », « 8 déc. ») ; date complète en info-bulle.
    function dateRelative(d) {
      var maintenant = new Date(), s = (maintenant - d) / 1000;
      var heure = d.toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' });
      var jour0 = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate());
      var jours = Math.round((jour0 - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000);
      var rtf = window.Intl && Intl.RelativeTimeFormat ? new Intl.RelativeTimeFormat(lang, { numeric: 'auto' }) : null;
      if (rtf && s >= -60 && s < 60) return rtf.format(0, 'second');
      if (rtf && s >= -60 && s < 3600) return rtf.format(-Math.max(0, Math.floor(s / 60)), 'minute');
      if (rtf && jours === 0 && s >= 0) return rtf.format(-Math.floor(s / 3600), 'hour');
      if (rtf && jours === 1) return rtf.format(-1, 'day') + ', ' + heure;
      if (jours > 1 && jours < 7) return d.toLocaleDateString(lang, { weekday: 'long' }) + ', ' + heure;
      return d.toLocaleDateString(lang, d.getFullYear() === maintenant.getFullYear() ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' });
    }
    function quand(d, brut) {
      var e = el('time', 'nova-forum-date', dateRelative(d));
      e.title = d.toLocaleString(lang, { dateStyle: 'full', timeStyle: 'short' }) || brut;
      e.setAttribute('datetime', d.toISOString());
      return e;
    }
    // « 08/12/2026 - 22:56:05 » (listes de WIMS) ou « 20261208 22:56:05 » (en-tête d'un message).
    function lireDate(x) {
      var m = /(\d\d)\/(\d\d)\/(\d{4})\D+(\d\d):(\d\d)(?::(\d\d))?/.exec(x || '');
      if (m) return new Date(+m[3], +m[2] - 1, +m[1], +m[4], +m[5], +(m[6] || 0));
      m = /(\d{4})(\d\d)(\d\d)\s+(\d\d):(\d\d)(?::(\d\d))?/.exec(x || '');
      if (m) return new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0));
      return null;
    }
    function sujetEtiquete(lien) {
      var s = lien.textContent.trim();
      if (/^Re\s*:\s*/i.test(s)) {
        lien.textContent = s.replace(/^(Re\s*:\s*)+/i, '');
        lien.insertBefore(el('span', 'nova-forum-tag', t('reponse')), lien.firstChild);
      }
    }

    // Barre d'outils : Par sujet / Par date / Messages du mois en interrupteur, « Nouveau message » en évidence.
    var barre = contenu.querySelector(':scope > .wimscenter, :scope > div > .wimscenter');
    if (barre && barre.querySelector('a[href*="job=threadlist"], a[href*="job=list"]')) {
      barre.classList.add('nova-forum-outils');
      var seg = el('span', 'nova-forum-seg');
      [].slice.call(barre.children).forEach(function (b) {
        if (b.matches('a.wims_button, span.wims_button')) {
          b.classList.remove('wims_button');
          if (b.tagName === 'SPAN') { b.classList.remove('disabled'); b.setAttribute('aria-current', 'page'); }
          seg.appendChild(b);
        }
      });
      barre.textContent = '';
      barre.appendChild(seg);
      var ecrire = document.querySelector('#wimsmenumodubox a[href*="job=compose"]:not([href*="c_prec"])');
      if (ecrire) {
        var nouv = el('a', 'wims_button nova-forum-nouveau', '+ ' + t('nouveau'));
        nouv.href = ecrire.href;
        barre.appendChild(nouv);
      }
    }

    // Listes : cartes.
    [].forEach.call(contenu.querySelectorAll('ul.wims_forum_list'), function (ul) {
      if (ul.closest('.nova-forum-fil-wims')) return;
      ul.classList.add('nova-forum-cartes');
      [].forEach.call(ul.querySelectorAll(':scope > li'), function (li) {
        var lien = li.querySelector(':scope > a[href*="job=read"]');
        if (!lien || li.querySelector(':scope > .nova-forum-carte')) return;
        var petit = li.querySelector(':scope > span.small');
        var nom = petit && petit.querySelector('i') ? petit.querySelector('i').textContent.trim() : '';
        var d = petit ? lireDate(petit.textContent) : null;
        var tout = li.querySelector(':scope > a[href*="job=thread"]');
        var carte = el('div', 'nova-forum-carte');
        carte.appendChild(pastille(nom));
        var texte = el('div', 'nova-forum-texte');
        sujetEtiquete(lien);
        lien.classList.add('nova-forum-sujet');
        texte.appendChild(lien);
        var meta = el('span', 'nova-forum-meta');
        meta.appendChild(document.createTextNode(nom));
        var mFil = tout && /th_orig=(\d+_\d+)/.exec(tout.getAttribute('href'));
        var f = mFil && fils[mFil[1]];
        // Liste par sujet, fil avec réponses : seulement la date du dernier message (ligne courte au téléphone).
        if (d && !(parSujet && f && f.n && f.d)) { meta.appendChild(document.createTextNode(' \u00b7 ')); meta.appendChild(quand(d, petit.textContent)); }
        if (f && f.n) {
          meta.appendChild(document.createTextNode(' \u00b7 '));
          var r = el('a', 'nova-forum-reponses', (f.n === 1 ? t('reponses1') : t('reponses')).replace('%n', f.n));
          r.href = tout.href;
          meta.appendChild(r);
          // Liste par sujet (2026-12-08, utilisateur) : date du dernier message du fil.
          if (parSujet && f.d) {
            meta.appendChild(document.createTextNode(' \u00b7 ' + t('dernier') + ' '));
            meta.appendChild(quand(f.d, ''));
          }
        }
        texte.appendChild(meta);
        carte.appendChild(texte);
        // Liste par sujet : sujets rangés du plus récemment actif au plus ancien ; non lu = un message du fil non lu
        // (WIMS ne regarde que le premier), avec leur nombre.
        li.novaActivite = ((parSujet && f && f.d) || d || new Date(0)).getTime();
        var moi = tx.getAttribute('data-moi') || '';
        // Message écrit par le lecteur : WIMS le dit non lu (il ne marque pas lus les messages de leur auteur).
        var nonLu = parSujet && f ? f.k > 0 : li.classList.contains('wims_forum_item_toread') && !(moi && logins[nom] === moi);
        if (parSujet && f && f.k > 0) {
          var nv = el('span', 'nova-forum-nouveaux', (f.k === 1 ? t('nouveaux1') : t('nouveaux')).replace('%n', f.k));
          meta.insertBefore(nv, meta.firstChild);
        }
        if (nonLu) {
          carte.classList.add('nova-forum-nonlu');
          var pt = el('span', 'nova-forum-point');
          pt.title = t('non-lu');
          pt.setAttribute('role', 'img');
          pt.setAttribute('aria-label', t('non-lu'));
          carte.appendChild(pt);
        }
        if (petit) petit.remove();
        if (tout) tout.remove();
        [].slice.call(li.childNodes).forEach(function (x) { if (x.nodeType === 3) x.remove(); });
        li.insertBefore(carte, li.firstChild);
        li.classList.add('nova-forum-li');
      });
      if (parSujet) {
        [].slice.call(ul.querySelectorAll(':scope > li.nova-forum-li'))
          .sort(function (a, b) { return b.novaActivite - a.novaActivite; })
          .forEach(function (li) { ul.appendChild(li); });
      }
    });

    // Conversation : page d'un message (sauf source) et « Tout le fil ».
    var src = document.getElementById('nova-forum-fil');
    var messages = src ? [].slice.call(src.querySelectorAll('article.nova-forum-source')) : [];
    if (messages.length) {
      var courant = tx.getAttribute('data-courant') || '';
      var parId = {};
      messages.forEach(function (a) { parId[a.getAttribute('data-id')] = a; });
      var conv = el('div', 'nova-forum-conv');
      conv.setAttribute('aria-label', t('fil'));
      var sujet = '';
      // Navigation de WIMS (message précédent / suivant par date, listes) en pastilles ; celle du fil devient inutile.
      if (job === 'read') {
        var nav = contenu.querySelector(':scope > span.small');
        var pastilles = el('nav', 'nova-forum-nav');
        if (nav) {
          // Precedent et suivant d'abord, puis les listes (Par date, Par sujet).
          var fleches = [], autres = [];
          [].forEach.call(nav.querySelectorAll('a'), function (a) {
            var x = a.textContent.trim();
            if (x === '<<') { a.textContent = '\u2039 ' + t('precedent'); fleches.push(a); }
            else if (x === '>>') { a.textContent = t('suivant') + ' \u203a'; fleches.push(a); }
            else autres.push(a);
            a.classList.add('nova-forum-chip');
          });
          fleches.concat(autres).forEach(function (a) { pastilles.appendChild(a); });
          // Après le groupe de la date : navigation dans le fil (<<, Tout le fil, >>) remplacée par la conversation.
          var x = nav.nextSibling;
          while (x && !(x.nodeType === 1 && x.classList.contains('wims_forum_intro'))) { var suite = x.nextSibling; x.remove(); x = suite; }
          nav.replaceWith(pastilles);
        }
        sujet = (contenu.querySelector('.wims_forum_intro b') || {}).textContent || '';
        ['.wims_forum_intro', '.wims_forum_msg'].forEach(function (s) { var e = contenu.querySelector(':scope > ' + s); if (e) e.remove(); });
        [].forEach.call(contenu.querySelectorAll(':scope > hr'), function (h) { h.remove(); });
        var rep = contenu.querySelector(':scope > .wimscenter');
        if (rep && rep.querySelector('a[href*="job=compose"]')) rep.remove();
      } else {
        var arbre = contenu.querySelector(':scope > div > ul');
        if (arbre) {
          var premier = arbre.querySelector('a[href*="job=read"]');
          sujet = premier ? premier.textContent : '';
          arbre.parentNode.classList.add('nova-forum-fil-wims');
          arbre.parentNode.hidden = true;
        }
      }
      if (sujet) conv.appendChild(el('h2', 'nova-forum-titre', sujet.replace(/^(Re\s*:\s*)+/i, '')));
      var cible = null;
      messages.forEach(function (a, i) {
        var id = a.getAttribute('data-id'), etat = a.getAttribute('data-etat');
        var b = el('article', 'nova-forum-bulle');
        b.id = 'nova-forum-' + id.replace('/', '-');
        if (etat === 'erased' && !a.hasAttribute('data-de')) {
          b.classList.add('nova-forum-efface');
          b.appendChild(el('p', 'nova-forum-note', t('efface')));
          conv.appendChild(b);
          return;
        }
        var nom = a.getAttribute('data-de') || '', login = a.getAttribute('data-login') || '';
        if (login === 'supervisor') b.classList.add('nova-forum-prof');
        if (id === courant) { b.classList.add('nova-forum-courant'); cible = b; }
        var tete = el('header', 'nova-forum-tete');
        tete.appendChild(pastille(nom, login));
        tete.appendChild(el('b', '', nom));
        var d = lireDate(a.getAttribute('data-date'));
        if (d) tete.appendChild(quand(d, a.getAttribute('data-date')));
        b.appendChild(tete);
        var parent = a.getAttribute('data-parent');
        if (i > 1 && parent && parId[parent] && messages[i - 1] !== parId[parent]) {
          b.appendChild(el('p', 'nova-forum-note', t('repond-a').replace('%n', parId[parent].getAttribute('data-de') || '')));
        }
        if (etat === 'erased') b.appendChild(el('p', 'nova-forum-note', t('efface-prof')));
        var corps = el('div', 'nova-forum-corps wims_forum_msg');
        while (a.firstChild) corps.appendChild(a.firstChild);
        b.appendChild(corps);
        var actions = el('div', 'nova-forum-actions');
        var menu = el('details', 'nova-forum-menu');
        var som = el('summary', 'nova-forum-b', '\u22ef');
        som.setAttribute('aria-label', t('plus'));
        som.title = t('plus');
        menu.appendChild(som);
        var liste = el('div', 'nova-forum-menu-liste');
        var vs = el('a', '', t('source'));
        vs.href = lienSession('&cmd=reply&job=read&readtype=source&r_msg=' + encodeURIComponent(id));
        liste.appendChild(vs);
        if (prof && etat !== 'erased') {
          var ef = el('a', 'nova-forum-effacer', t('effacer'));
          ef.href = lienSession('&cmd=reply&job=erase&r_msg=' + encodeURIComponent(id));
          ef.addEventListener('click', function (ev) { ev.preventDefault(); menu.open = false; forumConfirmer(t, ef.href); });
          liste.appendChild(ef);
        }
        menu.appendChild(liste);
        actions.appendChild(menu);
        var citer = el('a', 'wims_button wims_secondary_button nova-forum-b', t('citer'));
        citer.href = lienSession('&cmd=reply&job=compose&c_prec=' + encodeURIComponent(id) + '&c_quote=1');
        var repondre = el('a', 'wims_button nova-forum-b', t('repondre'));
        repondre.href = lienSession('&cmd=reply&job=compose&c_prec=' + encodeURIComponent(id) + '&c_quote=-1');
        actions.appendChild(citer);
        actions.appendChild(repondre);
        b.appendChild(actions);
        conv.appendChild(b);
      });
      var apres = contenu.querySelector('.nova-forum-nav') || contenu.querySelector('.nova-forum-outils');
      if (apres) apres.insertAdjacentElement('afterend', conv); else contenu.appendChild(conv);
      src.remove();
      document.addEventListener('click', function (e) {
        [].forEach.call(conv.querySelectorAll('details.nova-forum-menu[open]'), function (m) { if (!m.contains(e.target)) m.open = false; });
      });
      if (cible && messages.length > 1 && cible !== conv.querySelector('.nova-forum-bulle')) {
        setTimeout(function () { cible.scrollIntoView({ block: 'center', behavior: animationsCoupees() ? 'auto' : 'smooth' }); }, 50);
      }
    }

    // Avatars des auteurs qui les montrent à leur classe (comme la galerie).
    if (aDessiner.length && listeAv) {
      chargerAvatar(listeAv.getAttribute('data-script')).then(function (dessin) {
        aDessiner.forEach(function (x) {
          var img = el('img');
          img.alt = '';
          img.src = dessin(x[1]);
          x[0].textContent = '';
          x[0].classList.add('nova-forum-ini-avatar');
          x[0].appendChild(img);
        });
      }).catch(function () {});
    }
  }

  // Effacer un message : WIMS efface sans demander ; Nova demande (fenêtre de confirmation de Nova).
  function forumConfirmer(t, href) {
    if (typeof document.createElement('dialog').showModal !== 'function') { location.href = href; return; }
    var el = function (tag, classe, texte) { var e = document.createElement(tag); if (classe) e.className = classe; if (texte) e.textContent = texte; return e; };
    var d = el('dialog', 'nova-dialogue nova-conf');
    var tete = el('div', 'nova-conf-tete');
    var h = el('h1', '', t('effacer-q'));
    h.id = 'nova-forum-effacer-titre';
    tete.appendChild(h);
    d.appendChild(tete);
    d.setAttribute('aria-labelledby', h.id);
    d.appendChild(el('div', 'nova-conf-corps')).appendChild(el('p', '', t('effacer-aide')));
    var bs = el('div', 'nova-conf-boutons');
    var non = el('button', 'nova-conf-b', t('annuler'));
    var oui = el('button', 'nova-conf-b nova-conf-r', t('effacer'));
    non.type = oui.type = 'button';
    non.addEventListener('click', function () { d.close(); });
    oui.addEventListener('click', function () { oui.disabled = true; location.href = href; });
    bs.appendChild(non); bs.appendChild(oui);
    d.appendChild(bs);
    d.addEventListener('close', function () { d.remove(); });
    document.body.appendChild(d);
    d.showModal();
    non.focus();
  }

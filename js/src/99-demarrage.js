
  /* ===== js/src/99-demarrage.js : appel de toutes les fonctions, fin de la fonction englobante ===== */
  /* Une fonction en erreur n'arrête plus les suivantes (2026-12-23) : l'erreur est relancée à part, elle paraît donc dans la
   * console (et dans les essais, « pageerror ») avec sa pile, et le démarrage continue. */
  function isoler(f) { try { f(); } catch (e) { setTimeout(function () { throw e; }, 0); } }
  function poserSansAnimation() { if (animationsCoupees()) document.documentElement.classList.add('nova-sans-animation'); }
  function demarrer() { racineCache = {}; try { demarrage(); } finally { racineCache = null; } }
  // Toutes les fonctions de Nova, dans l'ordre : une nouvelle fonction s'ajoute ici, sans parenthèses.
  function demarrage() { [
    feuilleAJour, titreOnglet, menuEleve, placerMenu, piedDePage, messageReporte, propagationNova, reglagesStructure,
    reglagesStandard, activiteLien, menuServeur, reconnexionCas, apparenceNova, apparenceClasse, aidesReglages,
    ecartsZones, rubriqueReglages, configurationClasse, configurationGlobale, securiteClasse, formatsSauvegarde,
    capaciteClasse, restaurationPartage, desactivationsRefusees, ficheRessource, etatsRessources, triNumeros,
    numerosRessources, accueilEnseignantCartes, colonneSequences, exportTableur, motdActions, notesDoublons,
    choixMultiples, pagesVides, sequencesEnseignant, sequencesNumero, examenContenu, feuilleContenu, filFeuille,
    defilementGlisser, serieModifier, aidesOef, confirmationsRessources, editeursReactivables, poserSansAnimation,
    autreExamen, coursUnique, oeilMotDePasse, focusConnexion, parcours, parcoursExamen, courseExercice,
    feuilleExercices, tiParcours, panneaux, revelations, accordeons, menusDeroulants, infobulles, modeExamen,
    profilLateral, accueilVisiteur, logoSite, languesDisponibles, codesLangues, badges, couleurPerso, pastilleBadges,
    avatarBarre, cadeauPieces, cadeauRecu, forumNova, parenthesesFormulaires, avatarPage, avatarsGalerie,
    avatarsClasse, avatarsParticipants, chronoExercice, retourEleve, scores, notesExamens, libellesNotes,
    echeancesSequences, zoneInscrire, examExercices, accesFerme, carrousel, notesNaN, examensDetail, signesExamens,
    notesDetailDoublons, notesColonnes, notesPanneau, notesDetail, dmNote, travailIndividualise, editeursCode,
    forcerDesactivation, legendeTypes, clavierMaths, claviersReponse, glisserTactile, dominos, tuiles,
    tuilesCorrigees, recalerDynapi, associations, aideExamen, derniereConnexion, imagesCliquables, retourReponse,
    boutonsCollants, focusSuite, initialiser, chronometre, chronoExerciceSuite, serieEtapes, typesExamen, pagesExamen,
    lienExercice, barreCompacte, basculeMenu, replisClasses, coursProgramme, zonesTypes, cellulesCliquables,
    participantsFleches, elevesListe, ficheEleve, planPortail, planPortailSuite, accesClasse, liensConnexion,
    sectionsRepliables, retourEnHaut, enLigne, centrerBarre, sessionInactive, adresseNette, largeurPage,
    titresCentres
  ].forEach(isoler); }
  isoler(capterTinymce);   // avant le tinymce.init de WIMS (au chargement de la page)
  isoler(ongletFeuilles);  // avant le « ready » de jQuery, qui construit les onglets de l'accueil
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer);
  else demarrer();
  // jQuery UI construit ses onglets à un moment qui varie (après « load » sur certaines pages) :
  // on surveille l'apparition de .ui-tabs pendant dix secondes ; ongletsCompacts est idempotente.
  isoler(ongletsCompacts);
  if (window.MutationObserver) {
    var veille = new MutationObserver(function () { ongletsCompacts(); });
    veille.observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['class'] });
    setTimeout(function () { veille.disconnect(); }, 10000);
  }
})();

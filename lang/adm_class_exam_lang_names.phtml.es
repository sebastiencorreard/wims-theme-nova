!! Reglage « Textes du theme standard » : rien n'est surcharge (_procs/textes-standard.proc).
!read themes/$wims_theme/_procs/textes-standard.proc
!if $nova_std_textes=oui
  !exit
!endif
!! Titre de la page d'une examen (2026-12-18, utilisateur) : modifiable (en preparation) = << Modification >>, sinon (active,
!! perimee, cachee : contenu fige) = << Contenu >>, au lieu de << Preparation >> / << Gestion >>.
!! $activetest n'est pas encore connu ici : titre choisi a l'affichage (!nosubst, CLAUDE.md).
!set nova_titre_0=!nosubst Modificación del examen
!set nova_titre_1=!nosubst Contenido del examen
!set name_title=!nosubst $(nova_titre_$[min(max($activetest,0),1)])

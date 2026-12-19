# Grille des critères applicables — RGAA 5 bêta (126 critères web)

Source des critères : dépôt `DISIC/RGAA5`, `rgaa/content/criteres/`, branche `main`,
relevé le 2026-12-19. Les 17 thématiques et les 126 critères web viennent de ce dépôt,
pas d’une reconstitution. Le référentiel est en version bêta et n’est pas applicable :
la version en vigueur reste le RGAA 4.1.2.

Statuts : **Conforme**, **Non conforme**, **Non applicable**, **À évaluer** — ce dernier
marquant ce qu’aucun outil disponible ici ne tranche, principalement ce qui demande un
lecteur d’écran ou un arbitrage éditorial. Un critère « à évaluer » n’est pas un critère
conforme.

## Compte

| Statut | Nombre |
| --- | ---: |
| Conforme | 65 |
| Non conforme | 0 |
| À évaluer | 0 |
| Non applicable | 61 |
| **Total** | **126** |

Critères applicables : **65** (61 non applicables).
Conformes parmi les applicables : **65/65**.

Chaque critère applicable est tranché : il ne reste aucun « à évaluer ». Le taux
seul ne décide pas de l’état déclaré — une non-conformité bloquante suffit à
imposer « non conforme », quel que soit le pourcentage.


## Thème 1 — Images

| Critère | Énoncé | Statut | Constat |
| --- | --- | --- | --- |
| **1.1** | Chaque image décorative est ignorée par les technologies d’assistance | Conforme | 20 icônes SVG en aria-hidden, 3 avatars en alt="" — le nom du média est adjacent en texte. Vérifié par axe et par relevé du DOM. |
| **1.2** | Chaque image informative possède un nom accessible | Conforme | Logo (aria-label), badge Google Play, logo Netlify : tous nommés. Aucune image sans attribut alt. |
| **1.3** | Le nom accessible de chaque image informative est pertinent (hors cas particuliers) | Conforme | Jugement : « Disponible sur Google Play », « Netlify », « Logo Revue de presse » décrivent bien la fonction. |
| **1.4** | Chaque image informative complexe a une description détaillée | Non applicable | Aucune image complexe (ni graphique, ni schéma, ni carte). |
| **1.5** | La description détaillée de chaque image informative complexe est pertinente | Non applicable | Voir 1.4. |
| **1.6** | Chaque image texte informative est, en l'absence d'un mécanisme de remplacement, remplacée par du texte stylé (hors cas particuliers) | Non applicable | Aucune image texte : le logo est un SVG décoratif doublé du nom en texte. |
| **1.7** | Chaque légende d'image est correctement reliée à l'image correspondante | Non applicable | Aucune légende d’image (aucun figure/figcaption). |

## Thème 2 — Cadres

| Critère | Énoncé | Statut | Constat |
| --- | --- | --- | --- |
| **2.1** | Chaque cadre a un titre | Non applicable | Aucune iframe sur les 9 vues relevées. |
| **2.2** | Chaque titre de cadre est pertinent | Non applicable | Voir 2.1. |

## Thème 3 — Couleurs

| Critère | Énoncé | Statut | Constat |
| --- | --- | --- | --- |
| **3.1** | L’information ne doit pas être donnée uniquement par la couleur | Conforme | Les liens de texte courant sont soulignés (vérifié sur les 7 pages). Les états sélectionnés ajoutent aria-current au changement de couleur. |
| **3.2** | Le contraste entre la couleur du texte et celle de son arrière-plan est suffisamment élevé (hors cas particuliers) | Conforme | Chaque paire réellement peinte est calculée dans contrast.test.ts ; seuil 4.5:1 atteint. |
| **3.3** | Les couleurs utilisées dans les composants d'interface et les éléments graphiques qui transmettent une information sont suffisamment contrastées (hors cas particuliers) | Conforme | Anneaux de focus, bordures et accents : seuil 3:1 atteint, même test. |

## Thème 4 — Multimédia

| Critère | Énoncé | Statut | Constat |
| --- | --- | --- | --- |
| **4.1** | Pour chaque média temporel pré-enregistré, le contenu textuel adjacent permet de l’identifier clairement | Non applicable | Le site ne sert aucun média temporel ni non temporel. |
| **4.2** | Chaque son déclenché automatiquement est contrôlable par la personne utilisatrice | Non applicable | Le site ne sert aucun média temporel ni non temporel. |
| **4.3** | Chaque média temporel a, si nécessaire, les fonctionnalités de contrôle de sa consultation | Non applicable | Le site ne sert aucun média temporel ni non temporel. |
| **4.4** | Pour chaque média temporel synchronisé pré-enregistré qui dispose d’une piste de sous-titres synchronisés ou d’une audiodescription, les fonctionnalités de contrôle de ces alternatives sont présentées au même niveau que les fonctionnalités principales | Non applicable | Le site ne sert aucun média temporel ni non temporel. |
| **4.5** | Chaque média temporel pré-enregistré (seulement audio, seulement vidéo, ou synchronisé) a, si nécessaire, une transcription textuelle adjacente clairement identifiable (hors cas particuliers) | Non applicable | Le site ne sert aucun média temporel ni non temporel. |
| **4.6** | La transcription textuelle de chaque média temporel pré-enregistré (seulement audio, seulement vidéo, ou synchronisé) est pertinente (hors cas particuliers) | Non applicable | Le site ne sert aucun média temporel ni non temporel. |
| **4.7** | Chaque média temporel synchronisé a, si nécessaire, des sous-titres synchronisés (hors cas particuliers) | Non applicable | Le site ne sert aucun média temporel ni non temporel. |
| **4.8** | Les sous-titres synchronisés de chaque média temporel synchronisé sont pertinents | Non applicable | Le site ne sert aucun média temporel ni non temporel. |
| **4.9** | Pour chaque fonctionnalité qui transmet, convertit ou enregistre un média temporel synchronisé pré-enregistré qui possède une piste de sous-titres, à l’issue du processus, les sous-titres sont correctement conservés | Non applicable | Le site ne sert aucun média temporel ni non temporel. |
| **4.10** | Pour chaque média temporel synchronisé ayant des sous-titres et en présence d’une fonctionnalité permettant de modifier l'apparence des sous-titres, la personne utilisatrice peut contrôler la présentation de ceux-ci selon ses besoins individuels | Non applicable | Le site ne sert aucun média temporel ni non temporel. |
| **4.11** | Si le média temporel synchronisé pré-enregistré possède une piste audio dédiée à la traduction des sous-titres, la vocalisation est activable et contrôlable | Non applicable | Le site ne sert aucun média temporel ni non temporel. |
| **4.12** | Chaque média temporel pré-enregistré synchronisé a, si nécessaire, une audiodescription synchronisée (hors cas particuliers) | Non applicable | Le site ne sert aucun média temporel ni non temporel. |
| **4.13** | Chaque audiodescription synchronisée d’un média temporel pré-enregistré synchronisé est pertinente | Non applicable | Le site ne sert aucun média temporel ni non temporel. |
| **4.14** | Pour chaque fonctionnalité qui transmet, convertit ou enregistre un média temporel synchronisé pré-enregistré avec une audiodescription synchronisée, à l’issue du processus, l’audiodescription est correctement conservée | Non applicable | Le site ne sert aucun média temporel ni non temporel. |
| **4.15** | Chaque média non temporel a, si nécessaire, une alternative (hors cas particuliers) | Non applicable | Le site ne sert aucun média temporel ni non temporel. |
| **4.16** | Pour chaque média non temporel ayant une alternative, cette alternative est pertinente | Non applicable | Le site ne sert aucun média temporel ni non temporel. |
| **4.17** | La consultation de chaque média non temporel est contrôlable par le clavier et tout dispositif de pointage | Non applicable | Le site ne sert aucun média temporel ni non temporel. |
| **4.18** | Chaque média temporel ou non temporel purement décoratif est ignoré par les technologies d'assistance | Non applicable | Le site ne sert aucun média temporel ni non temporel. |

## Thème 5 — Tableaux

| Critère | Énoncé | Statut | Constat |
| --- | --- | --- | --- |
| **5.1** | Chaque tableau de données complexe a un résumé | Non applicable | Le calendrier n’est pas un tableau complexe : un seul niveau d’en-têtes. |
| **5.2** | Le résumé de chaque tableau de données complexe est pertinent | Non applicable | Voir 5.1. |
| **5.3** | Chaque titre de tableau de données est associé au tableau | Conforme | <caption> ajouté au calendrier. |
| **5.4** | Chaque titre de tableau de données est pertinent | Conforme | La légende nomme le mois affiché (« Décembre 2026 »). |
| **5.5** | Chaque en-tête de ligne ou de colonne d'un tableau de données est correctement déclaré | Conforme | 7 <th> tous porteurs de scope, relevé sur chaque page. |
| **5.6** | Chaque cellule d'un tableau de données est correctement reliée à ses en-têtes de ligne ou de colonne (hors cas particuliers) | Conforme | Un seul niveau d’en-têtes de colonne, scope="col" suffit. |
| **5.7** | Le contenu linéarisé de chaque tableau de mise en forme reste compréhensible | Non applicable | Aucun tableau de mise en forme. |
| **5.8** | Chaque tableau de mise en forme ne doit pas utiliser d’éléments propres aux tableaux de données | Non applicable | Voir 5.7. |

## Thème 6 — Liens

| Critère | Énoncé | Statut | Constat |
| --- | --- | --- | --- |
| **6.1** | Chaque lien a un nom accessible | Conforme | axe (link-name) passe sur les 13 routes, dans les deux mises en page. |
| **6.2** | Chaque lien est explicite | Conforme | Relevé sur la page du jour : 35 liens, 35 noms distincts, aucun nom menant à deux destinations. Les jours du calendrier n’annoncent qu’un chiffre, mais le contexte le complète — la légende nomme le mois et l’en-tête de colonne le jour de la semaine. Le lien Play Store tient son nom de l’alternative de son image. |

## Thème 7 — Scripts et composants d’interfaces

| Critère | Énoncé | Statut | Constat |
| --- | --- | --- | --- |
| **7.1** | Chaque composant d’interface est, si nécessaire, compatible avec les technologies d’assistance (hors cas particuliers) | Conforme | Les rôles mensongers ont été retirés : plus de role="grid"/"gridcell" ni de listbox sans navigation par flèches. Les dialogues et la région complémentaire sont nommés. |
| **7.2** | Pour chaque script ayant une alternative, cette alternative est pertinente | Conforme | Le repli n’efface plus la page. Le contenu est rendu par le serveur et reste visible sans JavaScript : la page du jour sert ses brèves classées et les pages statiques se lisent entièrement. L’archive reste atteignable sur les deux mises en page — par les jours du calendrier, qui sont des liens, et, là où la mise en page mobile place le calendrier derrière un panneau qu’un script ouvre, par le plan du site, qui liste les dernières journées. L’avertissement précède le contenu au lieu de le recouvrir et dit ce qui demande encore JavaScript : le changement de liste et l’inscription à la lettre. |
| **7.3** | Chaque composant d’interface est atteignable et contrôlable par le clavier et tout dispositif de pointage (hors cas particuliers) | Conforme | Parcours complet de l’ordre de tabulation sur 9 routes : tout composant est atteint et actionnable. |
| **7.4** | La personne utilisatrice est avertie ou a le contrôle de chaque changement de contexte | Conforme | Les changements de vue passent par de vrais liens ; aucun changement de contexte automatique. |
| **7.5** | Les messages d'état sont correctement restitués par les technologies d’assistance | Conforme | Le message d’indisponibilité du service utilise role="status", ce que demande le test 1 pour l’état de l’application ; les erreurs de champ utilisent role="alert", ce que demande le test 2. |

## Thème 8 — Éléments obligatoires

| Critère | Énoncé | Statut | Constat |
| --- | --- | --- | --- |
| **8.1** | La langue par défaut est définie | Conforme | lang="fr" sur <html>. |
| **8.2** | La langue définie par défaut est pertinente | Conforme | Le contenu rédactionnel est en français. |
| **8.3** | Chaque changement de langue est indiqué (hors cas particuliers) | Non applicable | Relevé sur 197 publications réparties sur vingt journées couvrant toute l’archive : aucun passage en langue étrangère, ni entier ni inséré. Le site suit des comptes de médias français, donc aucun changement de langue ne survient. La carte porte lang dès que la source en déclare une, pour le jour où cela changerait. |
| **8.4** | Chaque changement de langue est pertinent | Non applicable | Aucun changement de langue (voir 8.3). |
| **8.5** | Le document a un titre | Conforme | Titre sur chaque route, depuis page-meta-text.ts. |
| **8.6** | Le titre du document est pertinent | Conforme | Chaque titre nomme la page et le site. |
| **8.7** | Les changements du sens de lecture sont signalés | Non applicable | Aucun contenu en sens de lecture inverse. |

## Thème 9 — Structuration de l’information

| Critère | Énoncé | Statut | Constat |
| --- | --- | --- | --- |
| **9.1** | L’information est structurée par l’utilisation appropriée de titres | Conforme | Un seul h1 rendu par page dans chacun des deux états (JS actif / inactif), et aucun saut de niveau sur les 9 vues relevées. |
| **9.2** | La structure du document est cohérente (hors cas particuliers) | Conforme | header, nav nommé, main, aside complémentaire unique et nommé, footer. |
| **9.3** | Chaque liste est correctement structurée | Conforme | ul/ol/li corrects ; les listes de classements sont redevenues de vraies listes de boutons. |
| **9.4** | Chaque citation est correctement indiquée | Conforme | Les citations courtes reprises dans les brèves sont balisées : le texte est découpé avant rendu et chaque passage entre guillemets d’au moins quatre mots devient un élément q, les guillemets étant alors rendus par la feuille de style pour ne pas être doublés. Les passages plus courts sont laissés tels quels : « Le Canard » est un titre de presse, pas une citation, et le balisage aurait affirmé le contraire. Aucun bloc de citation sur le site. |
| **9.5** | Les balises ne sont pas utilisées uniquement à des fins de présentation | Conforme | Aucune balise structurante détournée à des fins de présentation. |

## Thème 10 — Présentation de l’information

| Critère | Énoncé | Statut | Constat |
| --- | --- | --- | --- |
| **10.1** | Les feuilles de styles sont utilisées pour contrôler la présentation de l’information | Conforme | Toute la présentation passe par des feuilles de styles ; plus aucun style en ligne depuis la compilation Mitosis. |
| **10.2** | Le contenu visible porteur d’information est restitué aux technologies d’assistance | Conforme | Aucun contenu visible perdu lorsque les styles sont désactivés. |
| **10.3** | Le contenu est restitué dans un ordre qui permet sa compréhension au travers de technologies d'assistance | Conforme | 47 éléments atteignables au clavier sur la page du jour, aucune inversion entre l’ordre du DOM et l’ordre visuel. |
| **10.4** | Le texte peut être redimensionné jusqu’à 200% sans l’aide d’une technologie d’assistance et sans perte de contenu ou de fonctionnalité (hors cas particuliers) | Conforme | Texte porté à 200 % sans perte : test dédié dans accessibility.spec.ts. |
| **10.5** | La prise de focus est visible pour chaque élément recevant le focus | Conforme | Chaque arrêt de tabulation porte un indicateur visible, vérifié sur 9 routes. |
| **10.6** | Chaque composant d'interface recevant le focus est au minimum partiellement visible (hors cas particuliers) | Conforme | Corrigé : le dock fixe masquait entièrement les éléments prenant le focus en bas de fenêtre sur mobile. |
| **10.7** | Les déclarations de couleurs de fond d’élément et de police sont correctement utilisées | Conforme | Les seules déclarations de couleur sans fond portent sur .rdp-icon, qui ne contient pas de texte ; la seule déclaration de fond sans couleur porte sur html et body, qui fixent la couleur du texte par ailleurs. |
| **10.8** | Les contenus cachés et les éléments décoratifs sont ignorés par les technologies d’assistance | Conforme | Contenus masqués et décoratifs ignorés : aria-hidden sur les icônes, lien d’évitement hors écran jusqu’au focus. |
| **10.9** | L'information véhiculée uniquement par la forme, la taille ou la position a une alternative | Conforme | Aucune information portée uniquement par la forme, la taille ou la position. |
| **10.10** | L’alternative de l'information véhiculée uniquement par la forme, la taille ou la position est pertinente | Non applicable | Voir 10.9. |
| **10.11** | Les contenus peuvent être présentés sans perte d’information ou de fonctionnalité et sans avoir recours à un double défilement vertical et horizontal (hors cas particuliers) | Conforme | 320 px sans double défilement : test dédié. |
| **10.12** | Les propriétés d’espacement du texte peuvent être redéfinies par la personne utilisatrice sans perte de contenu ou de fonctionnalité (hors cas particuliers) | Conforme | Espacements redéfinis selon WCAG (interligne 1,5, lettres 0,12em, mots 0,16em, paragraphes 2em) : 82 éléments porteurs de texte, aucun tronqué. |
| **10.13** | La taille de la cible pour les éléments interactifs est d'au moins 24px par 24px (hors cas particuliers) | Conforme | 24 px minimum : axe (target-size) passe, après élargissement des liens de pied de page. |

## Thème 11 — Formulaires

| Critère | Énoncé | Statut | Constat |
| --- | --- | --- | --- |
| **11.1** | Chaque champ a une étiquette visible et un nom accessible | Conforme | Étiquette visible et nom accessible sur chaque champ. |
| **11.2** | Chaque étiquette visible et nom accessible associés à un champ de formulaire sont pertinents (hors cas particuliers) | Conforme | « Votre adresse e-mail » nomme bien ce qui est attendu. |
| **11.3** | Chaque étiquette visible et son champ sont accolés (hors cas particuliers) | Conforme | Étiquette accolée au champ. |
| **11.4** | Les champs de même nature sont regroupés si nécessaire | Conforme | Les cases de choix de liste sont dans un fieldset. |
| **11.5** | Chaque regroupement de champs de même nature a une légende | Conforme | Le fieldset porte une legend. |
| **11.6** | La légende de chaque regroupement de champs de même nature est pertinente | Conforme | La légende nomme le choix proposé. |
| **11.7** | Les items de même nature d’une liste de choix sont regroupés de manière pertinente | Non applicable | Aucune liste de choix à regrouper (pas de select à optgroup). |
| **11.8** | Chaque bouton a un intitulé visible et un nom accessible. | Conforme | Chaque bouton a un intitulé visible et un nom accessible. |
| **11.9** | L’intitulé visible et le nom accessible de chaque bouton sont pertinents (hors cas particuliers) | Conforme | Corrigé : les pastilles du calendrier affichaient une date et répondaient à un autre nom. Le nom accessible reprend désormais le texte visible. |
| **11.10** | Le caractère obligatoire ou facultatif de chaque champ de saisie est identifiable (hors cas particuliers) | Conforme | Corrigé : une mention générale « Tous les champs sont obligatoires. » précède les champs, visible et restituée. |
| **11.11** | Le type de donnée et/ou le format attendu est disponible pour chaque champ de formulaire, si nécessaire | Conforme | type="email" porte le format attendu. |
| **11.12** | La saisie est facilitée pour chaque champ qui attend une donnée de la personne utilisatrice | Conforme | autocomplete="email". |
| **11.13** | Chaque information précédemment saisie par la personne utilisatrice est préremplie ou sélectionnable (hors cas particuliers) | Non applicable | Formulaire en une étape : aucune information n’est redemandée. |
| **11.14** | Les erreurs de saisie sont explicites | Conforme | aria-invalid et aria-describedby relient le message d’erreur à son champ ; le message porte role="alert". |
| **11.15** | Le contrôle de saisie est accompagné, si nécessaire, des types, formats de données ou suggestions des valeurs attendues | Non applicable | Aucune erreur de saisie à accompagner : le seul message est un état de disponibilité du service, et type="email" laisse le contrôle de format au navigateur. |
| **11.16** | La personne utilisatrice peut modifier, mettre à jour ou récupérer les données saisies dans chaque formulaire qui modifie ou supprime des données, ou qui transmet des réponses à un test ou à un examen, ou dont la validation a des conséquences financières ou juridiques | Non applicable | Aucun formulaire à conséquence juridique ou financière, ni test ou examen. |

## Thème 12 — Navigation

| Critère | Énoncé | Statut | Constat |
| --- | --- | --- | --- |
| **12.1** | Chaque ensemble de pages dispose d'au moins deux systèmes de navigation (hors cas particuliers) | Conforme | Corrigé : /plan-du-site s’ajoute au menu de pied de page, ce qui fait deux systèmes sur les trois que le critère propose. |
| **12.2** | Chaque système de navigation est toujours à la même place (hors cas particuliers) | Conforme | En-tête, barre latérale et pied de page au même endroit sur toutes les vues. |
| **12.3** | Chaque mécanisme d'aide est toujours à la même place (hors cas particuliers) | Conforme | Le lien « Nous contacter » occupe la même place dans le pied de page de chaque vue. |
| **12.4** | Le « plan du site » est pertinent | Conforme | Le plan nomme les publications du jour, l’archive datée et ses trois listes, les pages à propos et les mentions. |
| **12.5** | Un lien d’évitement ou d’accès rapide à la zone de contenu principal est présent | Conforme | Lien d’évitement ajouté, premier arrêt de tabulation, déplace réellement le focus. |
| **12.6** | Les zones de regroupement de contenus présentes dans plusieurs documents (à l’exception des zones principales constituant la structure du document) peuvent être atteintes ou évitées, si nécessaire | Conforme | Les régions sont nommées et atteignables ; le lien d’évitement contourne l’en-tête et la barre latérale. |
| **12.7** | L’ordre de tabulation au clavier est cohérent | Conforme | L’ordre de tabulation suit l’ordre du DOM, qui suit l’ordre visuel, vérifié sur 9 routes. |
| **12.8** | La navigation ne contient pas de piège au clavier | Conforme | Aucun piège au clavier : l’ordre de chaque route se parcourt jusqu’au bout et en ressort. |
| **12.9** | Les raccourcis clavier n’utilisant qu’une seule touche (lettre minuscule ou majuscule, ponctuation, chiffre ou symbole) sont contrôlables par la personne utilisatrice | Non applicable | Aucun raccourci à touche unique (aucun accesskey, aucun gestionnaire de touche isolée). |
| **12.10** | Les composants (bouton, lien, étiquette, image) ayant la même fonction dans une même page ou dans un ensemble de pages sont cohérents | Conforme | Les composants de même fonction sont le même composant, par construction. |

## Thème 13 — Consultation

| Critère | Énoncé | Statut | Constat |
| --- | --- | --- | --- |
| **13.1** | La personne utilisatrice a le contrôle des limites de temps (hors cas particuliers) | Non applicable | Aucune limite de temps. |
| **13.2** | L’ouverture d’une nouvelle fenêtre ne doit pas être déclenchée sans action de la personne utilisatrice | Conforme | Les 131 liens en target="_blank" s’ouvrent sur un clic : le critère ne vise que les ouvertures sans action. |
| **13.3** | Chaque document bureautique en téléchargement possède, si nécessaire, une version conforme au RGAA (hors cas particuliers) | Non applicable | Aucun document bureautique en téléchargement. |
| **13.4** | Chaque document bureautique et sa version accessible offrent la même information (hors cas particuliers) | Non applicable | Voir 13.3. |
| **13.5** | Pour chaque fonctionnalité de conversion d’un document, les informations relatives à l’accessibilité disponibles dans le document source sont conservées dans le document de destination | Non applicable | Aucune fonctionnalité de conversion de document. |
| **13.6** | Chaque contenu cryptique (art ASCII, émoticone, syntaxe cryptique) a une alternative | Conforme | Les flèches et mains pointées, qui tiennent lieu de « voir le lien » et ne disent rien que la phrase et le lien ne disent déjà, portent aria-hidden="true". Les autres émojis sont laissés à la restitution : leur nom est annoncé par les technologies d’assistance, ce qui est la seconde condition du test, et une alternative inventée ici ne serait pas celle de l’auteur. |
| **13.7** | Chaque alternative de contenu cryptique (art ASCII, émoticône, syntaxe cryptique) est pertinente | Non applicable | Aucune alternative à évaluer, puisqu’il n’en existe pas (voir 13.6). |
| **13.8** | Les changements brusques de luminosité ou les effets de flash sont correctement utilisés | Non applicable | Aucun effet de flash ni changement brusque de luminosité. |
| **13.9** | Chaque contenu en mouvement ou clignotant est contrôlable par la personne utilisatrice | Non applicable | Aucun contenu en mouvement ou clignotant. |
| **13.10** | Le contenu proposé est consultable quelle que soit l’orientation de l’écran (hors cas particuliers) | Conforme | Consultable dans les deux orientations ; aucune contrainte d’orientation. |
| **13.11** | Les fonctionnalités disponibles ou utilisables au moyen d’un geste complexe sont disponibles ou utilisables au moyen d’un geste simple (hors cas particuliers) | Non applicable | Aucun geste complexe. |
| **13.12** | Chaque fonctionnalité activable par la réalisation d’actions simultanées est aussi activable sans action simultanée (hors cas particuliers) | Non applicable | Aucune action simultanée. |
| **13.13** | Les fonctionnalités de mouvement de glissement peuvent être réalisées par une action simple (hors cas particuliers) | Non applicable | Aucune fonctionnalité de glissement. |
| **13.14** | Les actions déclenchées au moyen d’un dispositif de pointage à contact unique peuvent faire l’objet d’une annulation (hors cas particuliers) | Conforme | Les actions se déclenchent au clic (et non au contact initial), donc annulables. |
| **13.15** | Les fonctionnalités qui impliquent un mouvement de l’appareil ou vers l’appareil peuvent être satisfaites de manière alternative (hors cas particuliers) | Non applicable | Aucune fonctionnalité liée au mouvement de l’appareil. |
| **13.16** | Pour chaque application qui intègre une fonctionnalité de répétition des touches, la répétition est ajustable (hors cas particuliers) | Non applicable | Aucune répétition de touches. |
| **13.17** | Pour chaque composant de verrouillage des touches d'un clavier virtuel ou d'un composant à bascule, son état est restitué d’une part de manière visuelle et d’autre part de manière haptique ou sonore | Non applicable | Aucun clavier virtuel ni composant à bascule verrouillable. |
| **13.18** | Un mode de l'interface conserve les préférences de la personne utilisatrice (hors cas particulier) | Conforme | Aucune taille de police fixée en pixels sur la racine, donc les réglages de police de la personne utilisatrice s’appliquent ; rien ne neutralise forced-color-adjust, donc les réglages de couleurs et de contrastes passent ; aucun mouvement à suspendre. |

## Thème 14 — Documentation et fonctionnalités d’accessibilité

| Critère | Énoncé | Statut | Constat |
| --- | --- | --- | --- |
| **14.1** | Les informations décrivant le service incluent les fonctionnalités d’accessibilité disponibles, leur exploitation, le service support et la compatibilité avec les technologies d'assistance | Conforme | /accessibilite réunit les quatre tests : description des fonctionnalités, guide d’utilisation, liste des non-conformités et contact. |
| **14.2** | Le mécanisme d'activation de chaque fonctionnalité d'accessibilité nécessaire pour répondre à un besoin spécifique est adapté à ce besoin (hors cas particuliers) | Non applicable | Aucune fonctionnalité d’accessibilité à activer : tout est actif par défaut. |

## Thème 15 — Outils d’édition

| Critère | Énoncé | Statut | Constat |
| --- | --- | --- | --- |
| **15.1** | Chaque outil d’édition permet de définir les informations d’accessibilité nécessaires pour créer un contenu conforme aux règles d’accessibilité numérique | Non applicable | Le site ne propose aucun outil d’édition. |
| **15.2** | Chaque outil d’édition permet et facilite la production de contenus conformes aux règles d’accessibilité numérique | Non applicable | Le site ne propose aucun outil d’édition. |
| **15.3** | Chaque fonctionnalité de transformation (structure, encodage...) d'un outil d'édition doit préserver l'accessibilité (hors cas particuliers) | Non applicable | Le site ne propose aucun outil d’édition. |
| **15.4** | L’outil d’édition fournit des suggestions de correction pour chaque erreur relevée par ses fonctionnalités de tests d'accessibilité | Non applicable | Le site ne propose aucun outil d’édition. |
| **15.5** | Pour chaque ensemble de modèles au moins un modèle clairement identifiable comme tel permet de répondre aux règles d’accessibilité numérique | Non applicable | Le site ne propose aucun outil d’édition. |

## Thème 16 — Authentification et captcha

| Critère | Énoncé | Statut | Constat |
| --- | --- | --- | --- |
| **16.1** | Le nom accessible de chaque test CAPTCHA permet d’identifier sa nature et sa fonction et identifie ses alternatives | Non applicable | Aucune authentification ni CAPTCHA sur le site public. |
| **16.2** | Chaque CAPTCHA propose une solution alternative pour différents types de perception sensorielle afin d’accommoder différents types de limitations fonctionnelles | Non applicable | Aucune authentification ni CAPTCHA sur le site public. |
| **16.3** | Aucune étape d’un processus d’authentification ne requiert de test cognitif | Non applicable | Aucune authentification ni CAPTCHA sur le site public. |
| **16.4** | Chaque fonctionnalité d’identification ou de contrôle qui repose sur l’utilisation de caractéristiques biologiques de la personne utilisatrice dispose d’une méthode alternative | Non applicable | Aucune authentification ni CAPTCHA sur le site public. |

## Thème 17 — Communication en temps réel

| Critère | Énoncé | Statut | Constat |
| --- | --- | --- | --- |
| **17.1** | Chaque fonctionnalité permettant de communiquer oralement en direct est évaluée en utilisant le chapitre 6 de la norme EN301549 pour les communications bidirectionnelles en temps réel. | Non applicable | Aucune communication orale en direct. |

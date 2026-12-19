type AccessibilityPageProps = {
  email?: string;
};

// The accessibility statement. RGAA theme 14 asks a site to document what it
// does for someone who needs it, where it falls short, and who to tell.
//
// Two things are deliberate here. The state is stated as `non conforme`,
// because a service with no audit in valid form is non conforme whatever its
// fixes have achieved, and claiming better would be the one failure on this
// page that would actually mislead a reader. And the statement is voluntary:
// the site is not among the bodies article 47 of the 2005 law binds, so it
// claims no obligation and offers no formal recourse it cannot honour — it
// says what it aims at and what it has reached.
export default function AccessibilityPage(props: AccessibilityPageProps) {
  return (
    <article class="rdp-document rdp-document--prose rdp-accessibility-page">
      <h1>Accessibilité</h1>

      <p>
        État de conformité au RGAA&nbsp;: <strong>non conforme</strong>.
      </p>

      <p>
        Revue de presse n'entre pas dans le champ de l'article 47 de la loi
        n°&nbsp;2005-102 du 11&nbsp;février 2005&nbsp;: ce site n'est pas soumis
        à l'obligation d'accessibilité. La démarche décrite ici est volontaire,
        et l'état annoncé est celui qui est vérifié, non celui qui serait
        souhaité.
      </p>

      <p>
        Les 126 critères du RGAA&nbsp;5 (version bêta) ont été passés en revue,
        un par un. 65 s'appliquent à ce site&nbsp;: 63 sont respectés et 2 ne
        le sont pas. Ces deux-là sont décrits ci-dessous plutôt que résumés
        par un taux, et tant qu'ils ne sont pas corrigés l'état reste
        «&nbsp;non conforme&nbsp;».
      </p>

      <h2 id="acc-done">Ce qui a été fait</h2>
      <ul aria-labelledby="acc-done">
        <li>
          Contrastes de couleurs portés au seuil exigé pour le texte comme pour
          les composants d'interface, vérifiés par calcul sur chaque paire que
          le site peint réellement.
        </li>
        <li>
          Indicateur de prise de focus visible sur chaque élément atteignable au
          clavier, vérifié en parcourant l'ordre de tabulation de chaque page.
        </li>
        <li>
          Absence de piège au clavier vérifiée de la même manière&nbsp;: l'ordre
          de tabulation de chaque page se parcourt jusqu'au bout et en ressort.
        </li>
        <li>Lien d'évitement vers le contenu principal, en tête de chaque page.</li>
        <li>Régions de la page nommées, et messages d'erreur reliés à leur champ.</li>
        <li>
          Rôles ARIA rendus conformes à ce que le clavier fait réellement&nbsp;:
          le calendrier et les listes annonçaient des contrats qu'ils
          n'honoraient pas.
        </li>
        <li>
          Validité du code HTML servi, vérifiée page par page et maintenue par
          un test.
        </li>
        <li>
          Consultation à 320&nbsp;pixels de large et texte agrandi à
          200&nbsp;%, sans perte de contenu ni de fonctionnalité.
        </li>
      </ul>

      <h2 id="acc-guide">Comment utiliser ces fonctionnalités</h2>
      <ul aria-labelledby="acc-guide">
        <li>
          <strong>Aller directement au contenu</strong>&nbsp;: appuyez sur la
          touche Tab dès l'arrivée sur une page. Le premier élément atteint est
          le lien «&nbsp;Aller au contenu principal&nbsp;»&nbsp;; validez-le
          avec Entrée pour sauter l'en-tête et la barre latérale.
        </li>
        <li>
          <strong>Parcourir au clavier</strong>&nbsp;: Tab avance d'un élément,
          Maj+Tab recule, Entrée suit un lien ou actionne un bouton. L'élément
          qui a le focus est entouré d'un trait de couleur.
        </li>
        <li>
          <strong>Choisir un jour</strong>&nbsp;: le calendrier est un tableau
          de liens. Chaque jour disponible s'atteint au clavier et s'ouvre avec
          Entrée&nbsp;; le jour affiché est annoncé comme tel.
        </li>
        <li>
          <strong>Agrandir le texte</strong>&nbsp;: utilisez le zoom de votre
          navigateur (Ctrl et + sur PC, Cmd et + sur Mac). La mise en page
          reste utilisable jusqu'à 200&nbsp;% sans défilement horizontal.
        </li>
        <li>
          <strong>Naviguer par régions</strong>&nbsp;: avec un lecteur d'écran,
          les régions en-tête, navigation, contenu principal, panneau latéral
          et pied de page sont nommées et peuvent être atteintes directement.
        </li>
      </ul>

      <h2 id="acc-limits">Ce qui reste à faire</h2>
      <ul aria-labelledby="acc-limits">
        <li>
          Les deux critères en défaut portent sur du texte repris tel qu'il a
          été publié ailleurs, et aucun n'est corrigé à ce jour.
        </li>
        <li>
          La pertinence des alternatives textuelles, la logique des titres et
          l'ordre de lecture n'ont pas été évalués par une personne&nbsp;: un
          test automatique vérifie qu'une alternative existe, pas qu'elle est
          juste.
        </li>
        <li>
          Le site n'a pas été parcouru avec un lecteur d'écran.
        </li>
        <li>
          <strong>Les citations courtes ne sont pas balisées</strong> (critère
          9.4). Deux brèves sur cinq contiennent une citation entre
          guillemets, reprise telle que publiée, sans balise de citation.
        </li>
        <li>
          <strong>Les émojis n'ont pas d'alternative</strong> (critère 13.6).
          Près d'une brève sur deux en contient un, repris tel que publié,
          sans texte de remplacement ni mise à l'écart des technologies
          d'assistance.
        </li>
      </ul>

      <h2 id="acc-contact">Signaler un problème</h2>
      <p>
        Toute difficulté rencontrée sur ce site peut être signalée à l'adresse
        suivante&nbsp;:
        <br />
        <a
          href={`mailto:${props.email ?? 'contact@revue-de-presse.org'}`}
        >
          {props.email ?? 'contact@revue-de-presse.org'}
        </a>
      </p>

      <style>{`

      `}</style>
    </article>
  );
}

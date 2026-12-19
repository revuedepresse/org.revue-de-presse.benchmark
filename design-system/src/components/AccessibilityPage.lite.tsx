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
    <article class="rdp-accessibility-page">
      <h1>Accessibilité</h1>

      <p>
        État de conformité au RGAA&nbsp;: <strong>non conforme</strong>.
      </p>

      <p>
        Revue de presse n'entre pas dans le champ de l'article 47 de la loi
        n°&nbsp;2005-102 du 11&nbsp;février 2005&nbsp;: ce site n'est pas soumis
        à l'obligation d'accessibilité. La démarche décrite ici est volontaire,
        et l'état annoncé est celui qui est vérifié, non celui qui serait
        souhaité. Aucun audit complet n'ayant encore été mené, la conformité ne
        peut être déclarée, quelles que soient les corrections déjà apportées.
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

      <h2 id="acc-limits">Ce qui reste à faire</h2>
      <ul aria-labelledby="acc-limits">
        <li>
          L'audit complet des critères applicables n'a pas été mené&nbsp;: c'est
          lui, et non les corrections ci-dessus, qui permettrait de déclarer une
          conformité.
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
          Les passages en langue étrangère ne sont pas signalés&nbsp;: les
          brèves sont reprises telles que publiées, sans indication de langue
          exploitable.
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
        .rdp-accessibility-page {
          background: var(--color-white);
          border-radius: var(--radius-default);
          padding: var(--separation-3);
          font-family: Roboto, sans-serif;
          color: var(--color-content-text);
        }
        .rdp-accessibility-page h1 {
          font-family: Signika, sans-serif;
          color: var(--color-brand);
          margin: 0 0 var(--separation-2);
        }
        .rdp-accessibility-page h2 {
          font-family: Signika, sans-serif;
          color: var(--color-brand);
          font-size: var(--font-size-status-text);
          margin: var(--separation-2) 0 var(--separation-1);
        }
        .rdp-accessibility-page p {
          margin: 0 0 var(--separation-2);
          line-height: var(--line-height-base);
        }
        .rdp-accessibility-page ul {
          margin: 0 0 var(--separation-2);
          padding-left: var(--separation-3);
          line-height: var(--line-height-base);
        }
        .rdp-accessibility-page li {
          margin: 0 0 var(--separation-1);
        }
        .rdp-accessibility-page a {
          color: var(--link-fg-on-light);
          text-decoration: underline;
        }
        .rdp-accessibility-page a:hover {
          color: var(--link-fg-on-light-hover);
        }
        .rdp-accessibility-page a:focus-visible {
          outline: 2px solid var(--focus-ring);
          outline-offset: 2px;
        }
      `}</style>
    </article>
  );
}

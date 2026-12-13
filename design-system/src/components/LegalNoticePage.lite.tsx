type LegalNoticePageProps = {
  site?: string;
  editor?: string;
  email?: string;
  effectiveAt?: string;
};

export default function LegalNoticePage(props: LegalNoticePageProps) {
  return (
    <article class="rdp-legal-notice">
      <h1>Politique de confidentialité</h1>
      <p>En vigueur au {props.effectiveAt ?? '27/05/26'}</p>
      <p>
        Conformément aux dispositions des Articles 6-III et 19 de la Loi n°2004-575 du 21
        juin 2004 pour la Confiance dans l'économie numérique, dite L.C.E.N., il est porté
        à la connaissance des utilisateurs et visiteurs, ci-après l'«&nbsp;Utilisateur&nbsp;», du
        site {props.site ?? 'revue-de-presse.org'}, ci-après le «&nbsp;Site&nbsp;», les présentes
        mentions légales.
        <br />
        La connexion et la navigation sur le Site par l'Utilisateur implique acceptation
        intégrale et sans réserve des présentes mentions légales.
      </p>

      <h2>ARTICLE 1 – L'ÉDITEUR</h2>
      <p>
        L'édition et la direction de la publication du Site sont assurées par{' '}
        {props.editor ?? 'Thierry Marianne'}, dont l'adresse e-mail est{' '}
        {props.email ?? 'contact@revue-de-presse.org'}, ci-après l'«&nbsp;Éditeur&nbsp;».
      </p>

      <h2>ARTICLE 2 – HÉBERGEURS</h2>
      <p>
        Les hébergeurs du Site sont la société Scaleway (8 rue de la Ville l'Évêque, 75008
        Paris, +33 (0)1 84 13 00 00) ainsi que la société Netlify (44 Montgomery Street,
        Suite 300, San Francisco, California 94104), dont l'adresse de support est
        support@netlify.com.
      </p>

      <h2>ARTICLE 3 – ACCÈS AU SITE</h2>
      <p>
        Le Site est accessible en tout endroit, 7j/7, 24h/24, sauf cas de force majeure,
        interruption programmée ou non pouvant découler d'une nécessité de maintenance. En
        cas de modification, interruption ou suspension du Site, l'Éditeur ne saurait être
        tenu responsable.
      </p>

      <h2>ARTICLE 4 – LES DONNÉES COLLECTÉES PAR LE SITE</h2>
      <p>
        La consultation du Site ne demande aucun compte et ne dépose aucun cookie
        publicitaire ou de mesure d'audience&nbsp;: aucun profil de lecture n'est
        constitué, et rien de ce qui est lu n'est associé à une personne.
        <br />
        La seule donnée que le Site demande est celle de la lettre quotidienne, et
        seulement si vous vous y abonnez&nbsp;: votre adresse e-mail et la ou les
        éditions choisies. Elles servent à vous envoyer cette lettre, et à rien
        d'autre&nbsp;; elles ne sont ni vendues, ni cédées, ni utilisées à des fins
        publicitaires. L'adresse IP de la demande est vue par le service qui reçoit
        le formulaire, le temps d'en limiter les abus. Chaque lettre porte un lien de
        désabonnement, et un désabonnement efface l'adresse.
      </p>

      <h2>ARTICLE 5 – LES DONNÉES REÇUES DES PLATEFORMES TIERCES</h2>
      <p>
        Le Site publie chaque jour une vidéo récapitulative sur ses propres comptes de
        réseaux sociaux. Cette publication est automatisée et passe par les interfaces de
        programmation (API) de ces plateformes.
        <br />
        L'autorisation est donnée par l'Éditeur, pour les seuls comptes du Site. Aucun
        visiteur ne connecte son compte, et le Site ne reçoit aucune donnée concernant
        les lecteurs d'une plateforme tierce.
      </p>
      <p>
        Sur TikTok, cette autorisation donne accès à trois choses, et à ces trois
        seules&nbsp;: les informations publiques du profil autorisé — identifiant,
        nom affiché, image de profil ({'user.info.basic'})&nbsp;; la liste des vidéos
        publiques de ce compte ({'video.list'})&nbsp;; et la publication d'une vidéo
        sur ce compte ({'video.upload'}).
        <br />
        Ces données servent uniquement à publier la vidéo du jour et à vérifier qu'elle
        l'a été. Elles ne sont ni vendues, ni cédées à un tiers, ni utilisées à des fins
        publicitaires, ni employées pour entraîner un modèle, ni rapprochées des données
        de la lettre quotidienne.
      </p>

      <h2>ARTICLE 6 – DURÉE DE CONSERVATION</h2>
      <p>
        Les adresses de la lettre quotidienne sont conservées tant que l'abonnement
        dure, et supprimées au désabonnement.
        <br />
        Les jetons d'accès aux plateformes tierces sont conservés le temps que la
        publication quotidienne continue. Les informations de profil reçues d'une
        plateforme ne sont pas conservées au-delà de la publication pour laquelle elles
        ont été lues. Lorsque l'autorisation est révoquée, les jetons correspondants
        sont supprimés et le Site cesse de publier sur ce compte.
      </p>

      <h2>ARTICLE 7 – VOS DROITS</h2>
      <p>
        Conformément au Règlement général sur la protection des données (RGPD), vous
        disposez d'un droit d'accès, de rectification, d'effacement, de limitation et
        d'opposition sur les données qui vous concernent. Pour les exercer, écrivez à{' '}
        {props.email ?? 'contact@revue-de-presse.org'}&nbsp;; il y est répondu dans un
        délai d'un mois. Vous pouvez également introduire une réclamation auprès de la
        Commission Nationale Informatique et Libertés (CNIL).
        <br />
        L'autorisation donnée à ce Site sur un compte TikTok peut être révoquée à tout
        moment depuis les réglages du compte, sans passer par le Site, et sans attendre
        de réponse de l'Éditeur.
      </p>

      <style>{`
        .rdp-legal-notice {
          background: var(--color-white);
          border-radius: var(--radius-default);
          padding: var(--separation-3);
          font-family: Roboto, sans-serif;
          color: var(--color-content-text);
        }
        .rdp-legal-notice h1 {
          font-family: Signika, sans-serif;
          color: var(--color-brand);
          margin: 0 0 var(--separation-2);
        }
        .rdp-legal-notice h2 {
          font-family: Signika, sans-serif;
          color: var(--color-brand);
          font-size: var(--font-size-status-text);
          margin: var(--separation-2) 0 var(--separation-1);
        }
        .rdp-legal-notice p {
          margin: 0 0 var(--separation-2);
          line-height: var(--line-height-base);
        }
        .rdp-legal-notice a {
          color: var(--color-brand);
          text-decoration: underline;
        }
      `}</style>
    </article>
  );
}

import { For, Show } from '@builder.io/mitosis';

// The site map, and the second navigation system criterion 12.1 asks for: it
// wants two of {menu, plan du site, moteur de recherche}, and the footer menu
// was the only one.
//
// It is also the one page that says out loud what the site contains. The
// dated pages are the bulk of it — three lists times every day since the
// first — so the map names the entry points to that archive rather than
// pretending to list it: the sitemap.xml exists for machines, and a page that
// printed tens of thousands of links would be a worse answer than one that
// explains where they are.
//
// It does carry the recent editions, though. Pointing at the calendar alone
// assumed the calendar was there, and on a phone it sits behind a sheet a
// script opens: with JavaScript off, nothing in the served page led to any
// other day. A bounded list of the latest days is a way in that needs no
// script, and someone can walk back from any of them.
export type SitemapDay = { href: string; label: string };
export type SitemapList = { href: string; label: string };

export default function SitemapPage(props: { recentDays?: SitemapDay[]; lists?: SitemapList[] }) {
  return (
    <article class="rdp-document rdp-document--prose rdp-sitemap-page">
      <h1>Plan du site</h1>

      <h2 id="map-publications">Les publications</h2>
      <ul aria-labelledby="map-publications">
        <li>
          <a href="/">Les publications du jour</a> — les dix publications
          médias les plus relayées la veille.
        </li>
        <li>
          Chaque journée a sa page, à l'adresse <code>/aaaa-mm-jj</code>. Le
          calendrier de la barre latérale ouvre n'importe quelle journée
          depuis le 4&nbsp;mars&nbsp;2025.
        </li>
        <li>
          Les dernières journées, directement&nbsp;:
          <ul class="rdp-sitemap-page__days">
            <Show when={props.recentDays}>
              <For each={props.recentDays}>
                {(day: SitemapDay) => (
                  <li key={day.href}>
                    <a href={day.href}>{day.label}</a>
                  </li>
                )}
              </For>
            </Show>
          </ul>
        </li>
        <li>
          Trois listes sont proposées pour chaque journée&nbsp;: médias
          français, Coop-médias, et les deux réunies. Le sélecteur de listes
          se trouve sous le calendrier — et, sur un téléphone, derrière le
          bouton des filtres, qu'un script ouvre. Les voici donc en clair&nbsp;:
          <ul class="rdp-sitemap-page__days">
            <Show when={props.lists}>
              <For each={props.lists}>
                {(list: SitemapList) => (
                  <li key={list.href}>
                    <a href={list.href}>{list.label}</a>
                  </li>
                )}
              </For>
            </Show>
          </ul>
        </li>
      </ul>

      <h2 id="map-about">À propos du site</h2>
      <ul aria-labelledby="map-about">
        <li>
          <a href="/sources">Sources des brèves</a> — les comptes suivis et
          d'où vient chaque liste.
        </li>
        <li>
          <a href="/lettre-quotidienne">La lettre quotidienne</a> — s'abonner
          au résumé du jour.
        </li>
        <li>
          <a href="/nous-soutenir">Nous soutenir</a> — comment le site est
          financé.
        </li>
        <li>
          <a href="/nous-contacter">Nous contacter</a> — signaler une erreur
          ou poser une question.
        </li>
      </ul>

      <h2 id="map-legal">Mentions et conformité</h2>
      <ul aria-labelledby="map-legal">
        <li>
          <a href="/mentions-legales">Mentions légales et politique de
          confidentialité</a>
        </li>
        <li>
          <a href="/conditions-utilisation">Conditions d'utilisation</a>
        </li>
        <li>
          <a href="/accessibilite">Accessibilité</a> — état de conformité,
          fonctionnalités disponibles et comment signaler un problème.
        </li>
      </ul>

      <style>{`
  .rdp-sitemap-page__days {
    margin: var(--separation-1) 0 0;
    padding-left: var(--separation-2);
    list-style: none;
  }
  .rdp-sitemap-page__days > li { margin: 0 0 var(--separation-1); }

        .rdp-sitemap-page code {
          font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
          font-size: 0.95em;
        }
      `}</style>
    </article>
  );
}

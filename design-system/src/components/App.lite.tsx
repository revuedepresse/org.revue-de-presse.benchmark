import { onMount, onUpdate, useStore } from '@builder.io/mitosis';
import { t } from '../utils/i18n';
import { formatLegacyShortDay } from '../utils/intl';
import AppHeader from './AppHeader.lite';
import BlueskyPostCard from './BlueskyPostCard.lite';
import Alert from './Alert.lite';
import Sidebar from './Sidebar.lite';
import BannerAbout from './BannerAbout.lite';
import Calendar from './Calendar.lite';
import CalendarActionBar from './CalendarActionBar.lite';
import LegalNoticePage from './LegalNoticePage.lite';
import TermsOfServicePage from './TermsOfServicePage.lite';
import ContactPage from './ContactPage.lite';
import SupportPage from './SupportPage.lite';
import SourcesPage from './SourcesPage.lite';
import AccessibilityPage from './AccessibilityPage.lite';
import SitemapPage from './SitemapPage.lite';
import type { SitemapDay, SitemapList } from './SitemapPage.lite';
import FiltersSheet from './FiltersSheet.lite';
import NewsletterPage from './NewsletterPage.lite';
import IntroCard from './IntroCard.lite';
import Spinner from './Spinner.lite';
import type { BlueskyPost } from './BlueskyPostCard.lite';
import type { Locale } from '../utils/i18n';

type SnapshotItem = { id: string; label: string };

type ViewKey =
  | 'main'
  | 'legal'
  | 'terms'
  | 'contact'
  | 'support'
  | 'sources'
  | 'accessibility'
  | 'sitemap'
  | 'newsletter'
  | 'newsletter-coop-medias';

type AppProps = {
  // Passed through to the site map, which lists them as plain links: the
  // calendar it used to point at needs a script on the mobile layout.
  recentDays?: SitemapDay[];
  sitemapLists?: SitemapList[];
  layout?: 'mobile' | 'desktop';
  posts: BlueskyPost[];
  pickedDate: Date;
  lists: SnapshotItem[];
  selectedListId?: string;
  rankings?: SnapshotItem[];
  selectedRankingId?: string;
  yearRange: { min: number; max: number };
  minDate?: Date;
  loading?: boolean;
  emptyMessageKey?: string;
  // A message shown in the main panel instead of any post (e.g. an unknown
  // address), inside the usual header, calendar and sidebar.
  noticeMessageKey?: string;
  showPopularNews?: boolean;
  locale?: Locale;
  initialView?: ViewKey;
  newsletterSubscribeUrl?: string;
  /** The invitation to the newsletter in the footer, only shown when true (until its release). */
  showNewsletter?: boolean;
  hrefForList?: (id: string) => string;
  hrefForRanking?: (id: string) => string;
  onListSelect?: (id: string) => void;
  onRankingSelect?: (id: string) => void;
  onDateSelect?: (date: Date) => void;
  onLogoClick?: (event?: Event) => void;
  onViewChange?: (view: ViewKey) => void;
  // The day the site considers current. The calendar gates which days can be
  // chosen, and judging that by the browser's clock is wrong: the server and
  // the visitor do not share a timezone, so a visitor far enough west saw the
  // latest published day drawn as unavailable, and one far enough east could
  // reach a day that had not been published. Falls back to the ambient clock,
  // so standalone use is unchanged.
  today?: Date;
  // The address each selectable day points at, passed down to the date grid so
  // the calendar renders real links rather than click targets alone.
  hrefFor?: (date: Date) => string;
};

export default function App(props: AppProps) {
  const state = useStore({
    focusedDate: new Date(),
    isCalendarOpen: false,
    isFiltersOpen: false,
    // Seeded from the prop (not only in onMount) so server-rendered HTML
    // already shows the requested view instead of flashing the home view.
    currentView: (props.initialView ?? 'main') as ViewKey,
    initialised: false,
    get popularNewsLine(): string {
      return t(
        'header.popular-news',
        { date: formatLegacyShortDay(props.pickedDate, props.locale ?? 'fr-FR') },
        props.locale ?? 'fr-FR'
      );
    },
    prevDay() {
      const next = new Date(state.focusedDate);
      next.setDate(next.getDate() - 1);
      state.focusedDate = next;
      state.currentView = 'main';
      props.onViewChange?.('main');
      props.onDateSelect?.(next);
    },
    nextDay() {
      const next = new Date(state.focusedDate);
      next.setDate(next.getDate() + 1);
      state.focusedDate = next;
      state.currentView = 'main';
      props.onViewChange?.('main');
      props.onDateSelect?.(next);
    },
    openCalendar() {
      state.isCalendarOpen = true;
    },
    closeCalendar() {
      state.isCalendarOpen = false;
    },
    openFilters() {
      state.isFiltersOpen = true;
    },
    closeFilters() {
      state.isFiltersOpen = false;
    },
    get hasFilters(): boolean {
      return props.lists.length > 1 || (props.rankings ?? []).length > 1;
    },
    pickFromCalendar(d: Date) {
      state.focusedDate = d;
      state.isCalendarOpen = false;
      state.currentView = 'main';
      props.onViewChange?.('main');
      props.onDateSelect?.(d);
    },
    selectFromSidebar(d: Date) {
      state.focusedDate = d;
      state.currentView = 'main';
      props.onViewChange?.('main');
      props.onDateSelect?.(d);
    },
    goTo(view: ViewKey) {
      state.currentView = view;
      props.onViewChange?.(view);
    },
    selectList(id: string) {
      // The sources page follows the selected list; every other page goes
      // back to the posts of that list.
      if (state.currentView !== 'sources') {
        state.currentView = 'main';
        props.onViewChange?.('main');
      }
      props.onListSelect?.(id);
    },
    selectRanking(id: string) {
      if (state.currentView !== 'sources') {
        state.currentView = 'main';
        props.onViewChange?.('main');
      }
      props.onRankingSelect?.(id);
    },
    goHome() {
      const yesterday = props.today ? new Date(props.today) : new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      yesterday.setHours(0, 0, 0, 0);
      state.focusedDate = yesterday;
      state.currentView = 'main';
      props.onViewChange?.('main');
      props.onDateSelect?.(yesterday);
      props.onLogoClick?.();
    },
    get prevDayDisabled(): boolean {
      if (!props.minDate) return false;
      const cur = new Date(
        state.focusedDate.getFullYear(),
        state.focusedDate.getMonth(),
        state.focusedDate.getDate(),
      );
      const min = new Date(
        props.minDate.getFullYear(),
        props.minDate.getMonth(),
        props.minDate.getDate(),
      );
      return cur.getTime() <= min.getTime();
    },
    get nextDayDisabled(): boolean {
      const yesterday = props.today ? new Date(props.today) : new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      yesterday.setHours(0, 0, 0, 0);
      const cur = new Date(
        state.focusedDate.getFullYear(),
        state.focusedDate.getMonth(),
        state.focusedDate.getDate(),
      );
      return cur.getTime() >= yesterday.getTime();
    },
  });

  // The shell stays mounted across routes (Nuxt layout), so follow the
  // route-driven props instead of reading them once: browser back/forward
  // and direct links switch the view without remounting the app.
  onUpdate(() => {
    if (props.initialView) {
      state.currentView = props.initialView;
    }
  }, [props.initialView]);

  onUpdate(() => {
    state.focusedDate = props.pickedDate;
  }, [props.pickedDate]);

  onMount(() => {
    state.focusedDate = props.pickedDate;
    if (props.initialView) {
      state.currentView = props.initialView;
    }
    state.initialised = true;
  });

  return (
    <div class={`rdp-app rdp-app--${props.layout ?? 'desktop'}`} data-testid="app-shell">
      <a class="rdp-app__skip-link" href="#contenu-principal">
        {t('app.skip-to-content')}
      </a>
      <div class="rdp-app__header-ribbon">
        <div class="rdp-app__header-inner">
          <AppHeader
            layout={props.layout ?? 'desktop'}
            authenticated={false}
            onLogoClick={() => state.goHome()}
          />
        </div>
      </div>
      <Show when={props.showPopularNews === true}>
        <p class="rdp-app__popular-news">{state.popularNewsLine}</p>
      </Show>

      <Show when={(props.layout ?? 'desktop') === 'desktop'}>
        <div class="rdp-app__content">
          <div class="rdp-app__column">
            <Sidebar
              lists={props.lists}
              selectedListId={props.selectedListId}
              selectedDate={props.pickedDate}
              yearRange={props.yearRange}
              minDate={props.minDate}
              today={props.today}
              hrefFor={props.hrefFor}
              hrefForList={props.hrefForList}
              hrefForRanking={props.hrefForRanking}
              locale={props.locale}
              onListSelect={(id: string) => state.selectList(id)}
              rankings={props.rankings}
              selectedRankingId={props.selectedRankingId}
              onRankingSelect={(id: string) => state.selectRanking(id)}
              onDateSelect={(d: Date) => state.selectFromSidebar(d)}
              onLegalNoticeClick={() => state.goTo('legal')}
              onTermsOfServiceClick={() => state.goTo('terms')}
              onContactClick={() => state.goTo('contact')}
              onSupportClick={() => state.goTo('support')}
              onSourcesClick={() => state.goTo('sources')}
              onAccessibilityClick={() => state.goTo('accessibility')}
              onSitemapClick={() => state.goTo('sitemap')}
              onNewsletterClick={() => state.goTo('newsletter')}
              showNewsletter={props.showNewsletter}
            />
          </div>

          <main id="contenu-principal" tabindex="-1" class="rdp-app__main" aria-busy={props.loading ? 'true' : undefined}>
            <Show when={state.currentView !== 'main'}>
              <button
                type="button"
                class="rdp-app__back"
                onClick={() => state.goTo('main')}
              >
                ← Retour aux publications
              </button>
            </Show>
            <Show when={state.currentView === 'main'}>
              <IntroCard />
            </Show>
            <Show when={state.currentView === 'main' && !!props.noticeMessageKey}>
              <Alert variant="empty" messageKey={props.noticeMessageKey} />
            </Show>
            <Show when={state.currentView === 'main' && !props.noticeMessageKey && props.loading === true && props.posts.length === 0}>
              <Spinner />
            </Show>
            <Show when={state.currentView === 'main' && !props.noticeMessageKey && !props.loading && props.posts.length === 0}>
              <Alert
                variant="empty"
                messageKey={props.emptyMessageKey ?? 'alert.empty.no-content-for-date'}
              />
            </Show>
            <Show when={state.currentView === 'main' && !props.noticeMessageKey && props.posts.length > 0}>
              <ol class={props.loading ? 'rdp-app__post-list rdp-app__post-list--stale' : 'rdp-app__post-list'}>
                <For each={props.posts}>
                  {(post) => (
                    <li class="rdp-app__post-item">
                      <BlueskyPostCard post={post} locale={props.locale} />
                    </li>
                  )}
                </For>
              </ol>
            </Show>
            <Show when={state.currentView === 'legal'}>
              <LegalNoticePage />
            </Show>
            <Show when={state.currentView === 'terms'}>
              <TermsOfServicePage />
            </Show>
            <Show when={state.currentView === 'contact'}>
              <ContactPage />
            </Show>
            <Show when={state.currentView === 'support'}>
              <SupportPage />
            </Show>
            <Show when={state.currentView === 'sources'}>
              <SourcesPage listId={props.selectedListId} />
            </Show>
            <Show when={state.currentView === 'accessibility'}>
              <AccessibilityPage />
            </Show>
            <Show when={state.currentView === 'sitemap'}>
              <SitemapPage recentDays={props.recentDays} lists={props.sitemapLists} />
            </Show>
            <Show when={state.currentView === 'newsletter'}>
              <NewsletterPage
                edition="both"
                action={props.newsletterSubscribeUrl}
                frenchMediaOnly={!props.showNewsletter}
              />
            </Show>
            <Show when={state.currentView === 'newsletter-coop-medias'}>
              <NewsletterPage
                edition="coop-medias"
                action={props.newsletterSubscribeUrl}
              />
            </Show>
          </main>
        </div>
      </Show>

      <Show when={(props.layout ?? 'desktop') === 'mobile'}>
        <main id="contenu-principal" tabindex="-1" class="rdp-app__mobile-main" aria-busy={props.loading ? 'true' : undefined}>
          <Show when={state.currentView !== 'main'}>
            <button
              type="button"
              class="rdp-app__back"
              onClick={() => state.goTo('main')}
            >
              ← Retour aux publications
            </button>
          </Show>
          <Show when={state.currentView === 'main'}>
            <IntroCard />
          </Show>
          <Show when={state.currentView === 'main' && !!props.noticeMessageKey}>
            <Alert variant="empty" messageKey={props.noticeMessageKey} />
          </Show>
          <Show when={state.currentView === 'main' && !props.noticeMessageKey && props.loading === true && props.posts.length === 0}>
            <Spinner />
          </Show>
          <Show when={state.currentView === 'main' && !props.noticeMessageKey && !props.loading && props.posts.length === 0}>
            <Alert
              variant="empty"
              messageKey={props.emptyMessageKey ?? 'alert.empty.no-content-for-date'}
            />
          </Show>
          <Show when={state.currentView === 'main' && !props.noticeMessageKey && props.posts.length > 0}>
            <ol class={props.loading ? 'rdp-app__post-list rdp-app__post-list--stale' : 'rdp-app__post-list'}>
              <For each={props.posts}>
                {(post) => (
                  <li class="rdp-app__post-item">
                    <BlueskyPostCard post={post} locale={props.locale} />
                  </li>
                )}
              </For>
            </ol>
          </Show>
          <Show when={state.currentView === 'legal'}>
            <LegalNoticePage />
          </Show>
          <Show when={state.currentView === 'terms'}>
            <TermsOfServicePage />
          </Show>
          <Show when={state.currentView === 'contact'}>
            <ContactPage />
          </Show>
          <Show when={state.currentView === 'support'}>
            <SupportPage />
          </Show>
          <Show when={state.currentView === 'sources'}>
            <SourcesPage listId={props.selectedListId} />
          </Show>
          <Show when={state.currentView === 'accessibility'}>
            <AccessibilityPage />
          </Show>
          <Show when={state.currentView === 'sitemap'}>
            <SitemapPage recentDays={props.recentDays} lists={props.sitemapLists} />
          </Show>
          <Show when={state.currentView === 'newsletter'}>
            <NewsletterPage
              edition="both"
              action={props.newsletterSubscribeUrl}
              frenchMediaOnly={!props.showNewsletter}
            />
          </Show>
          <Show when={state.currentView === 'newsletter-coop-medias'}>
            <NewsletterPage
              edition="coop-medias"
              action={props.newsletterSubscribeUrl}
            />
          </Show>
          <BannerAbout
            onLegalNoticeClick={() => state.goTo('legal')}
            onTermsOfServiceClick={() => state.goTo('terms')}
            onContactClick={() => state.goTo('contact')}
            onSupportClick={() => state.goTo('support')}
            onSourcesClick={() => state.goTo('sources')}
            onAccessibilityClick={() => state.goTo('accessibility')}
            onSitemapClick={() => state.goTo('sitemap')}
            onNewsletterClick={() => state.goTo('newsletter')}
            showNewsletter={props.showNewsletter}
          />
        </main>
        <Show when={state.isFiltersOpen}>
          <FiltersSheet
            lists={props.lists}
            selectedListId={props.selectedListId}
            rankings={props.rankings ?? []}
            selectedRankingId={props.selectedRankingId}
            hrefForList={props.hrefForList}
            hrefForRanking={props.hrefForRanking}
            onListSelect={(id: string) => {
              state.closeFilters();
              state.selectList(id);
            }}
            onRankingSelect={(id: string) => {
              state.closeFilters();
              state.selectRanking(id);
            }}
            onDismiss={() => state.closeFilters()}
          />
        </Show>
        <Show when={state.isCalendarOpen}>
          <Calendar
            selectedDate={state.focusedDate}
            locale={props.locale}
            yearRange={props.yearRange}
            minDate={props.minDate}
            today={props.today}
            hrefFor={props.hrefFor}
            presentation="sheet"
            onSelect={(d: Date) => state.pickFromCalendar(d)}
            onDismiss={() => state.closeCalendar()}
          />
        </Show>
        <div class="rdp-app__mobile-dock">
          <CalendarActionBar
            date={state.focusedDate}
            locale={props.locale}
            position="bottom"
            onPillClick={() => state.openCalendar()}
            showFilters={state.hasFilters}
            onFiltersClick={() => state.openFilters()}
            onPrev={() => state.prevDay()}
            onNext={() => state.nextDay()}
            prevDisabled={state.prevDayDisabled}
            nextDisabled={state.nextDayDisabled}
          />
        </div>
      </Show>

      <style>{`
        .rdp-app {
        /* Criterion 12.7. Off-screen until focused rather than hidden, so
           it is the keyboard's first stop and nobody else's. */
        .rdp-app__skip-link {
          position: absolute;
          left: -10000px;
          top: 0;
          z-index: 100;
          padding: var(--separation-1) var(--separation-2);
          background: var(--color-content-background);
          color: var(--color-content-font);
          font-family: Roboto, sans-serif;
          font-size: var(--font-size-content);
          border-radius: 0 0 var(--radius-default) 0;
          text-decoration: underline;
        }
        .rdp-app__skip-link:focus {
          left: 0;
          outline: 2px solid var(--focus-ring);
          outline-offset: -2px;
        }
        /* The skip link moves focus here; the target should not then draw a
           ring of its own, having never been a control. */
        .rdp-app__main:focus,
        .rdp-app__mobile-main:focus { outline: none; }
          background: var(--color-taupe-grey);
          min-height: 100vh;
          font-family: Roboto, sans-serif;
          color: var(--color-content-text);
        }
        /* The header ribbon stays full-viewport-wide so the white band
           reaches both edges of the page; only the inner row + the content
           grid honour the legacy max-width. Mobile mirrors the same pattern
           around a tighter phone width. */
        .rdp-app__header-ribbon {
          background: var(--color-white);
          border-bottom: 1px solid var(--color-border);
        }
        .rdp-app__header-inner {
          max-width: 952px;
          margin: 0 auto;
        }
        .rdp-app--mobile .rdp-app__header-inner {
          max-width: 480px;
        }
        /* Drop AppHeader’s own white bg + border so the ribbon’s full-width
           band shows through on both sides of the inner row. */
        .rdp-app__header-ribbon .rdp-app-header {
          background: transparent;
          border-bottom: none;
        }
        /* Mobile: keep the ribbon full-viewport-wide, constrain the post
           list + dock to a phone-sized column instead. */
        .rdp-app--mobile .rdp-app__mobile-main {
          max-width: 480px;
          margin: 0 auto;
        }
        .rdp-app__popular-news {
          margin: 0;
          padding: var(--separation-1) var(--separation-2);
          font-family: Signika, sans-serif;
          font-size: var(--font-size-content);
          color: var(--color-brand);
          background: var(--color-white);
          border-bottom: 1px solid var(--color-border);
          text-align: center;
        }
        .rdp-app__content {
          display: grid;
          grid-template-columns: 1fr;
          gap: var(--separation-2);
          padding: var(--separation-2);
          margin: 0 auto;
          box-sizing: border-box;
        }
        /* Match the legacy combined sidebar (336px) + right column (600px)
           plus a 16px gap = $width-desktop = 952px. The header ribbon stays
           full-viewport-wide; everything below caps here. */
        .rdp-app--desktop .rdp-app__content {
          grid-template-columns: 336px 1fr;
          align-items: start;
          max-width: 952px;
        }
        .rdp-app--desktop .rdp-app__popular-news {
          max-width: 952px;
          margin-left: auto;
          margin-right: auto;
        }
        .rdp-app__main,
        .rdp-app__mobile-main {
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: var(--separation-2);
        }
        .rdp-app__mobile-main {
          padding: var(--separation-2);
          padding-bottom: calc(64px + var(--separation-2));
        }
        /* Previous day's posts stay in place (dimmed) while the next day loads,
           instead of being swapped for a spinner and back. */
        .rdp-app__post-list--stale { opacity: 0.55; transition: opacity 120ms ease-in; }
        .rdp-app__post-list {
          list-style: none;
          margin: 0;
          padding: 0;
          display: flex;
          flex-direction: column;
          gap: var(--separation-2);
        }
        .rdp-app__post-item { margin: 0; }
        .rdp-app__back {
          align-self: flex-start;
          background: var(--color-white);
          border: 1px solid var(--color-brand);
          border-radius: var(--radius-default);
          color: var(--color-brand);
          padding: var(--separation-1) var(--separation-2);
          font-family: Roboto, sans-serif;
          font-size: var(--font-size-content);
          cursor: pointer;
        }
        .rdp-app__back:hover { background: var(--color-brand); color: var(--color-white); }
        .rdp-app__column {
          min-width: 0;
        }
        .rdp-app--mobile { --rdp-mobile-dock-height: 67px; }
        /* WCAG 2.2 asks that a component taking focus not be hidden by content
           the page itself put there, and the dock is fixed over the bottom of
           the viewport. A browser scrolls a focused element into view without
           accounting for an overlay, so anything that lands on the last line
           above the fold ends up underneath the dock — post links, avatars,
           author links and the footer links all did. Each focusable keeps the
           dock's height clear beneath it when it is scrolled to. */
        .rdp-app--mobile a,
        .rdp-app--mobile button,
        .rdp-app--mobile input,
        .rdp-app--mobile select,
        .rdp-app--mobile textarea,
        .rdp-app--mobile [tabindex] {
          scroll-margin-bottom: calc(var(--rdp-mobile-dock-height) + var(--separation-2));
        }
        /* The dock's own controls sit inside it and never scroll. */
        .rdp-app--mobile .rdp-app__mobile-dock a,
        .rdp-app--mobile .rdp-app__mobile-dock button {
          scroll-margin-bottom: 0;
        }
        /* Fixed dock + calendar sheet stay centred at the same max-width as
           the mobile column so a desktop browser previewing the mobile
           variant doesn't show full-viewport bottom UI. */
        .rdp-app__mobile-dock {
          position: fixed;
          left: 50%;
          transform: translateX(-50%);
          width: 100%;
          max-width: 480px;
          bottom: 0;
          height: var(--rdp-mobile-dock-height);
          box-sizing: border-box;
          background: var(--color-white);
          padding: 0 var(--separation-2) 0 0;
          z-index: 20;
          box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.08);
        }
        .rdp-app--mobile .rdp-calendar-action-bar--bottom {
          width: 100%;
          height: 100%;
          margin: 0;
          padding: 0 var(--separation-2) 0 0;
          border-radius: 0;
        }
        .rdp-app--mobile .rdp-calendar--sheet {
          left: 50%;
          right: auto;
          transform: translateX(-50%);
          width: 100%;
          max-width: 480px;
          padding-bottom: var(--rdp-mobile-dock-height);
        }
        .rdp-app--mobile .rdp-filters-sheet {
          left: 50%;
          right: auto;
          transform: translateX(-50%);
          width: 100%;
          max-width: 480px;
          padding-bottom: var(--rdp-mobile-dock-height);
        }
        .rdp-app--mobile .rdp-filters-sheet__scrim {
          left: 50%;
          right: auto;
          transform: translateX(-50%);
          width: 100%;
          max-width: 480px;
          bottom: var(--rdp-mobile-dock-height);
        }
        .rdp-app--mobile .rdp-calendar__scrim {
          left: 50%;
          right: auto;
          transform: translateX(-50%);
          width: 100%;
          max-width: 480px;
          bottom: var(--rdp-mobile-dock-height);
        }
      `}</style>
    </div>
  );
}

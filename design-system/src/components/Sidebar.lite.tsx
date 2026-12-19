import Calendar from './Calendar.lite';
import BannerAbout from './BannerAbout.lite';
import SnapshotsList from './SnapshotsList.lite';
import { t } from '../utils/i18n';
import type { Locale } from '../utils/i18n';

type ListItem = { id: string; label: string };

type SidebarProps = {
  lists?: ListItem[];
  selectedListId?: string;
  rankings?: ListItem[];
  selectedRankingId?: string;
  selectedDate: Date;
  yearRange: { min: number; max: number };
  minDate?: Date;
  locale?: Locale;
  hrefForList?: (id: string) => string;
  hrefForRanking?: (id: string) => string;
  onListSelect?: (id: string) => void;
  onRankingSelect?: (id: string) => void;
  onDateSelect?: (date: Date) => void;
  onLegalNoticeClick?: (event?: Event) => void;
  onTermsOfServiceClick?: (event?: Event) => void;
  onContactClick?: (event?: Event) => void;
  onSupportClick?: (event?: Event) => void;
  onSourcesClick?: (event?: Event) => void;
  onAccessibilityClick?: (event?: Event) => void;
  onSitemapClick?: (event?: Event) => void;
  onNewsletterClick?: (event?: Event) => void;
  showNewsletter?: boolean;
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

export default function Sidebar(props: SidebarProps) {
  return (
    <aside class="rdp-sidebar" aria-label={t('sidebar.aria-label')}>
      <Calendar
        selectedDate={props.selectedDate}
        locale={props.locale}
        yearRange={props.yearRange}
        minDate={props.minDate}
        today={props.today}
        hrefFor={props.hrefFor}
        onSelect={(d: Date) => props.onDateSelect?.(d)}
      />
      <Show when={(props.lists ?? []).length > 1}>
        <SnapshotsList
          items={props.lists ?? []}
          selectedId={props.selectedListId}
          hrefFor={props.hrefForList}
          onSelect={(id: string) => props.onListSelect?.(id)}
        />
      </Show>
      <Show when={(props.rankings ?? []).length > 1}>
        <SnapshotsList
          items={props.rankings ?? []}
          selectedId={props.selectedRankingId}
          headingKey="ranking-list.heading"
          hrefFor={props.hrefForRanking}
          onSelect={(id: string) => props.onRankingSelect?.(id)}
        />
      </Show>
      <BannerAbout
        onLegalNoticeClick={() => props.onLegalNoticeClick?.()}
        onTermsOfServiceClick={() => props.onTermsOfServiceClick?.()}
        onContactClick={() => props.onContactClick?.()}
        onSupportClick={() => props.onSupportClick?.()}
        onSourcesClick={() => props.onSourcesClick?.()}
        onAccessibilityClick={() => props.onAccessibilityClick?.()}
        onSitemapClick={() => props.onSitemapClick?.()}
        onNewsletterClick={() => props.onNewsletterClick?.()}
        showNewsletter={props.showNewsletter}
      />
      <style>{`
        .rdp-sidebar {
          width: 336px;
          max-width: 100%;
          box-sizing: border-box;
          display: flex;
          flex-direction: column;
          gap: var(--separation-2);
          min-width: 0;
        }
        .rdp-sidebar > * { min-width: 0; max-width: 100%; box-sizing: border-box; }
      `}</style>
    </aside>
  );
}

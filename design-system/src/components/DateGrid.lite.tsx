import { useStore } from '@builder.io/mitosis';
import { t } from '../utils/i18n';
import { formatDate } from '../utils/intl';
import type { Locale } from '../utils/i18n';

type DateGridProps = {
  year: number;
  month: number; // 0..11
  selectedDate?: Date;
  minDate?: Date;
  locale?: Locale;
  onSelect?: (date: Date) => void;
  // The day the site considers current. The calendar gates which days can be
  // chosen, and judging that by the browser's clock is wrong: the server and
  // the visitor do not share a timezone, so a visitor far enough west saw the
  // latest published day drawn as unavailable, and one far enough east could
  // reach a day that had not been published. Falls back to the ambient clock,
  // so standalone use is unchanged.
  today?: Date;
  // The address a day cell points at. Supplied, each selectable day is a real
  // <a href> rather than a cell with a click handler, so the archive is a
  // connected graph: nothing on the site linked to a dated page, which left
  // every one of them an orphan that only the sitemap mentioned. A sitemap
  // says a page exists; a link is what says it matters. The click handler
  // still runs and still cancels the navigation, so choosing a day is the
  // same in-page move it has always been — the href is there for readers who
  // open it in a new tab, and for crawlers, which do not click.
  hrefFor?: (date: Date) => string;
};

const ymd = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export default function DateGrid(props: DateGridProps) {
  const state = useStore({
    weekdays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
    get monthLabel(): string {
      return formatDate(new Date(props.year, props.month, 1), 'monthYear', props.locale ?? 'fr-FR');
    },
    get rows(): Date[][] {
      const first = new Date(props.year, props.month, 1);
      const offset = (first.getDay() + 6) % 7;
      const start = new Date(props.year, props.month, 1 - offset);
      const all = Array.from(
        { length: 42 },
        (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
      );
      return [0, 1, 2, 3, 4, 5].map((row) => all.slice(row * 7, row * 7 + 7));
    },
    isSelected(d: Date): boolean {
      const sel = props.selectedDate;
      return (
        !!sel &&
        sel.getFullYear() === d.getFullYear() &&
        sel.getMonth() === d.getMonth() &&
        sel.getDate() === d.getDate()
      );
    },
    isFuture(d: Date): boolean {
      const today = props.today ? new Date(props.today) : new Date();
      today.setHours(0, 0, 0, 0);
      const cell = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      return cell.getTime() >= today.getTime();
    },
    isBeforeMin(d: Date): boolean {
      if (!props.minDate) return false;
      const min = new Date(
        props.minDate.getFullYear(),
        props.minDate.getMonth(),
        props.minDate.getDate(),
      );
      const cell = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      return cell.getTime() < min.getTime();
    },
    isDisabled(d: Date): boolean {
      return state.isFuture(d) || state.isBeforeMin(d);
    },
  });

  return (
    <table class="rdp-date-grid">
      <caption class="rdp-date-grid__caption">
        {t('calendar.caption', { month: state.monthLabel }, props.locale ?? 'fr-FR')}
      </caption>
      <thead>
        <tr>
          <For each={state.weekdays}>
            {(w) => (
              <th scope="col" class="rdp-date-grid__weekday">
                {t(`calendar.weekdays.short.${w}`, undefined, props.locale ?? 'fr-FR')}
              </th>
            )}
          </For>
        </tr>
      </thead>
      <tbody>
        <For each={state.rows}>
          {(row) => (
            <tr>
              <For each={row}>
                {(d) => (
                  <td
                    aria-current={state.isSelected(d) ? 'date' : undefined}
                    aria-disabled={state.isDisabled(d) ? 'true' : undefined}
                    data-other-month={d.getMonth() !== props.month ? 'true' : undefined}
                    data-future={state.isDisabled(d) ? 'true' : undefined}
                    data-testid="calendar-date"
                    data-date={ymd(d)}
                    class={`rdp-date-grid__cell${state.isSelected(d) ? ' rdp-date-grid__cell--selected' : ''}`}
                    onClick={(event: MouseEvent) => {
                      if (state.isDisabled(d)) return;
                      // The cell is a link now. Let the handler answer and
                      // stop the browser following the href, or every click
                      // would be a full page load instead of a view swap.
                      event.preventDefault();
                      props.onSelect?.(d);
                    }}
                  >
                    <Show when={!state.isDisabled(d)}>
                      <a
                        class="rdp-date-grid__link"
                        href={props.hrefFor ? props.hrefFor(d) : undefined}
                      >
                        {d.getDate()}
                      </a>
                    </Show>
                  </td>
                )}
              </For>
            </tr>
          )}
        </For>
      </tbody>
      <style>{`
        .rdp-date-grid {
          width: calc(100% - 2 * var(--separation-2));
          margin: 0 var(--separation-2) var(--separation-2);
          table-layout: fixed;
          border-collapse: separate;
          border-spacing: 2px;
          font-family: Roboto, sans-serif;
          font-size: var(--font-size-calendar-month-day-cell);
        }
        .rdp-date-grid__caption {
          position: absolute;
          width: 1px;
          height: 1px;
          overflow: hidden;
          clip-path: inset(50%);
          white-space: nowrap;
        }
        .rdp-date-grid__weekday {
          font-weight: normal;
          font-size: var(--font-size-calendar-month-day);
          color: var(--color-brand);
          padding: 4px 0;
          text-align: center;
        }
        .rdp-date-grid__cell {
          padding: 6px 0;
          height: 32px;
          border: 1px solid var(--color-border);
          border-radius: var(--radius-selectable);
          color: var(--color-content-text);
          background: var(--color-background-future-date);
          cursor: pointer;
          text-align: center;
          box-sizing: border-box;
        }
        .rdp-date-grid__link {
          display: block;
          color: inherit;
          text-decoration: none;
        }
        .rdp-date-grid__link:focus-visible {
          outline: 2px solid var(--focus-ring);
          outline-offset: 1px;
          border-radius: var(--radius-selectable);
        }
        .rdp-date-grid__cell[data-other-month=true] {
          background: var(--color-background-other-month);
          color: var(--color-light-grey);
        }
        .rdp-date-grid__cell[data-future=true] {
          color: var(--color-light-grey);
          background: var(--color-background-future-date);
          cursor: not-allowed;
        }
        .rdp-date-grid__cell--selected {
          background: var(--color-brand);
          color: var(--color-white);
          border-color: var(--color-brand);
        }
      `}</style>
    </table>
  );
}

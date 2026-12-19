import { t } from '../utils/i18n';
import Icon from './Icon.lite';

type ListItem = { id: string; label: string };

type SnapshotsListProps = {
  items: ListItem[];
  selectedId?: string;
  presentation?: 'inline' | 'sheet';
  // i18n key of the heading; the publisher lists' one by default.
  headingKey?: string;
  // The address selecting this item leads to. Switching list is navigation —
  // it changes ?liste= or ?classement= — so each item is a real link the
  // browser can follow on its own, and onSelect routes client-side when a
  // script is there to intercept it. Without one, the item was a <button>
  // that did nothing at all.
  hrefFor?: (id: string) => string;
  onSelect?: (id: string) => void;
  onDismiss?: (event?: Event) => void;
};

export default function SnapshotsList(props: SnapshotsListProps) {
  return (
    <div class={`rdp-snapshots-list rdp-snapshots-list--${props.presentation ?? 'inline'}`}>
      <Show when={props.presentation === 'sheet'}>
        <div
          class="rdp-snapshots-list__scrim"
          onClick={() => props.onDismiss?.()}
          aria-hidden="true"
        />
      </Show>
      <div class="rdp-snapshots-list__panel">
        <header class="rdp-snapshots-list__header">
          <Icon name="pick-list" size={24} decorative={true} />
          <span>{t(props.headingKey ?? 'snapshots-list.heading')}</span>
        </header>
        <Show when={props.items.length === 0}>
          <p class="rdp-snapshots-list__empty">{t('snapshots-list.empty')}</p>
        </Show>
        <Show when={props.items.length > 0}>
          <ol
            class="rdp-snapshots-list__items"
            aria-label={t(props.headingKey ?? 'snapshots-list.heading')}
          >
            <For each={props.items}>
              {(item, index) => (
                <li class="rdp-snapshots-list__row">
                  <a
                    aria-current={item.id === props.selectedId ? 'true' : undefined}
                    class={`rdp-snapshots-list__item${item.id === props.selectedId ? ' rdp-snapshots-list__item--selected' : ''}`}
                    href={props.hrefFor ? props.hrefFor(item.id) : undefined}
                    onClick={(event: MouseEvent) => {
                      event.preventDefault();
                      props.onSelect?.(item.id);
                    }}
                  >
                    <span class="rdp-snapshots-list__item-rank">{index + 1}.</span>
                    <span class="rdp-snapshots-list__item-label">{item.label}</span>
                  </a>
                </li>
              )}
            </For>
          </ol>
        </Show>
      </div>
      <style>{`
        .rdp-snapshots-list {
          background: var(--color-white);
          border: 1px solid var(--color-border);
          border-radius: var(--radius-default);
          font-family: Roboto, sans-serif;
        }
        .rdp-snapshots-list--sheet { position: fixed; inset: 0; display: grid; align-items: end; }
        .rdp-snapshots-list__scrim { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.4); }
        .rdp-snapshots-list__header {
          display: flex;
          align-items: center;
          gap: var(--separation-1);
          padding: var(--separation-1) var(--separation-2);
          background: var(--color-brand);
          color: var(--color-white);
          border-radius: var(--radius-default) var(--radius-default) 0 0;
          font-size: var(--font-size-content);
        }
        .rdp-snapshots-list__items {
          list-style: none;
          margin: 0;
          padding: 0;
          font-size: var(--font-size-content);
        }
        .rdp-snapshots-list__row { display: block; }
        .rdp-snapshots-list__item {
          /* It is a link now, not a button: it needs the box back, and none
             of the underline and inherited link colour that come with one. */
          text-decoration: none;
          color: inherit;
          display: flex;
          width: 100%;
          box-sizing: border-box;
          gap: var(--separation-1);
          padding: var(--separation-1) var(--separation-2);
          border: none;
          border-bottom: 1px solid var(--color-border);
          background: transparent;
          color: var(--color-content-text);
          cursor: pointer;
          font-family: Roboto, sans-serif;
          font-size: var(--font-size-content);
          text-align: left;
        }
        .rdp-snapshots-list__item-rank {
          color: var(--color-brand);
          font-variant-numeric: tabular-nums;
          flex-shrink: 0;
        }
        .rdp-snapshots-list__item--selected .rdp-snapshots-list__item-rank {
          color: var(--color-white);
        }
        .rdp-snapshots-list__item:focus-visible {
          outline: 2px solid var(--focus-ring);
          outline-offset: -2px;
        }
        .rdp-snapshots-list__item-label { flex: 1; }
        .rdp-snapshots-list__row:last-child .rdp-snapshots-list__item { border-bottom: none; }
        .rdp-snapshots-list__item--selected {
          background: var(--color-brand);
          color: var(--color-white);
        }
        .rdp-snapshots-list__empty {
          padding: var(--separation-2);
          color: var(--color-light-grey);
          font-size: var(--font-size-content);
          margin: 0;
        }
      `}</style>
    </div>
  );
}

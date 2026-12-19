import { useStore } from '@builder.io/mitosis';
import { displayUrl, isTruncatedUrl } from '../utils/display-url';
import { refinePostText } from '../utils/post-text';
import { t } from '../utils/i18n';
import { formatDate, formatTime } from '../utils/intl';
import MetricsBar from './MetricsBar.lite';
import MediaPlaceholder from './MediaPlaceholder.lite';
import type { Locale } from '../utils/i18n';

export type BlueskyPost = {
  id: string;
  authorName: string;
  authorHandle: string;
  authorAvatarUrl?: string;
  body: string;
  publishedAt: Date;
  metrics: { replies: number; reposts: number; likes: number };
  hasMedia?: boolean;
  publicationUrl?: string;
  // The language of the post text, when the source states one, as a BCP 47
  // tag. Left undefined the body declares nothing and inherits the page's
  // French: a lang="" is invalid, and defaulting to "fr" would assert a
  // language the source never claimed.
  lang?: string;
};

type BlueskyPostCardProps = {
  post: BlueskyPost;
  locale?: Locale;
  /** When true, hides the replies/reposts/likes bar above the card. Used by the chat "sources citées" panel. */
  hideMetrics?: boolean;
};

type Segment = { kind: 'text' | 'mention' | 'url' | 'quote' | 'decoration'; value: string; href: string };



export default function BlueskyPostCard(props: BlueskyPostCardProps) {
  const state = useStore({
    get profileUrl(): string {
      return `https://bsky.app/profile/${props.post.authorHandle}`;
    },
    get publicationUrl(): string {
      return props.post.publicationUrl ?? `https://bsky.app/profile/${props.post.authorHandle}`;
    },
    get bodySegments(): Segment[] {
      const text = props.post.body ?? '';
      const out: Segment[] = [];
      const re =
        /(https?:\/\/[^\s]+|@[A-Za-z0-9._-]+(?:\.[A-Za-z]{2,})?|[A-Za-z0-9.-]+\.[A-Za-z]{2,}\/[^\s]*)/g;
      let last = 0;
      let m: RegExpExecArray | null = re.exec(text);
      while (m !== null) {
        if (m.index > last) {
          out.push({ kind: 'text', value: text.slice(last, m.index), href: '' });
        }
        const matched = m[0];
        if (matched.charAt(0) === '@') {
          const handle = matched.slice(1).replace(/[.,;:!?)]+$/, '');
          out.push({
            kind: 'mention',
            value: `@${handle}`,
            href: `https://bsky.app/profile/${handle}`,
          });
          const trailing = matched.length - 1 - handle.length;
          if (trailing > 0) {
            out.push({ kind: 'text', value: matched.slice(matched.length - trailing), href: '' });
          }
        } else if (isTruncatedUrl(matched)) {
          out.push({ kind: 'text', value: matched, href: '' });
        } else if (matched.charAt(0) === 'h') {
          const trimmed = matched.replace(/[.,;:!?)]+$/, '');
          const trailing = matched.length - trimmed.length;
          out.push({ kind: 'url', value: displayUrl(trimmed), href: trimmed });
          if (trailing > 0) {
            out.push({ kind: 'text', value: matched.slice(matched.length - trailing), href: '' });
          }
        } else {
          const trimmed = matched.replace(/[.,;:!?)]+$/, '');
          const trailing = matched.length - trimmed.length;
          out.push({ kind: 'url', value: displayUrl(trimmed), href: `https://${trimmed}` });
          if (trailing > 0) {
            out.push({ kind: 'text', value: matched.slice(matched.length - trailing), href: '' });
          }
        }
        last = m.index + matched.length;
        m = re.exec(text);
      }
      if (last < text.length) {
        out.push({ kind: 'text', value: text.slice(last), href: '' });
      }

      const refined: Segment[] = [];
      for (const seg of out) {
        if (seg.kind === 'text') {
          for (const piece of refinePostText(seg.value)) {
            refined.push({ kind: piece.kind, value: piece.value, href: '' });
          }
        } else {
          refined.push(seg);
        }
      }
      return refined;
    },
  });

  return (
    <div class="rdp-bsky-post-frame">
      <Show when={!props.hideMetrics}>
        <div class="rdp-bsky-post__metrics" aria-hidden="false">
          <MetricsBar
            replies={props.post.metrics.replies}
            reposts={props.post.metrics.reposts}
            likes={props.post.metrics.likes}
            locale={props.locale}
          />
        </div>
      </Show>
      <article class="rdp-bsky-post" data-testid="post-card">
        <a
          class="rdp-bsky-post__bluesky"
          aria-label="Bluesky"
          href={state.publicationUrl}
          rel="noreferrer nofollow noopener"
          target="_blank"
        >
          <svg viewBox="0 0 600 530" width="20" height="20" fill="currentColor" aria-hidden="true">
            <path d="M135.72 44.03C202.216 93.951 273.74 195.17 300 249.49c26.262-54.316 97.782-155.54 164.28-205.46C512.26 8.009 590-19.862 590 68.825c0 17.712-10.155 148.79-16.111 170.07-20.703 73.984-96.144 92.854-163.25 81.433 117.3 19.964 147.14 86.092 82.697 152.22-122.39 125.59-175.91-31.511-189.63-71.766-2.514-7.38-3.69-10.832-3.708-7.896-.017-2.936-1.193.516-3.707 7.896-13.714 40.255-67.233 197.36-189.63 71.766-64.444-66.128-34.605-132.26 82.697-152.22-67.108 11.421-142.55-7.45-163.25-81.433C20.158 217.613 10 86.535 10 68.825c0-88.687 77.742-60.816 125.72-24.795z"/>
          </svg>
        </a>
        <header class="rdp-bsky-post__header">
          <a
            class="rdp-bsky-post__avatar"
            aria-label={props.post.authorName}
            href={state.profileUrl}
            rel="noreferrer nofollow noopener"
            target="_blank"
          >
            <Show when={!!props.post.authorAvatarUrl}>
              <img
                src={props.post.authorAvatarUrl}
                alt=""
                width="48"
                height="48"
                loading="lazy"
                decoding="async"
              />
            </Show>
          </a>
          <a
            class="rdp-bsky-post__author"
            href={state.profileUrl}
            rel="noreferrer nofollow noopener"
            target="_blank"
          >
            <strong>{props.post.authorName}</strong>
            <span class="rdp-bsky-post__handle">
              {t('bluesky.handle.prefix')}
              {props.post.authorHandle}
            </span>
          </a>
        </header>
        <p class="rdp-bsky-post__body" lang={props.post.lang ?? undefined}>
          <For each={state.bodySegments}>
            {(seg) => (
              <>
                <Show when={seg.kind === 'text'}>{seg.value}</Show>
                <Show when={seg.kind === 'quote'}>
                  <q>{seg.value}</q>
                </Show>
                <Show when={seg.kind === 'decoration'}>
                  <span aria-hidden="true">{seg.value}</span>
                </Show>
                <Show when={seg.kind === 'mention'}>
                  <a
                    class="rdp-bsky-post__body-link rdp-bsky-post__body-link--mention"
                    href={seg.href}
                    rel="noreferrer nofollow noopener"
                    target="_blank"
                  >
                    {seg.value}
                  </a>
                </Show>
                <Show when={seg.kind === 'url'}>
                  <a
                    class="rdp-bsky-post__body-link rdp-bsky-post__body-link--url"
                    href={seg.href}
                    rel="noreferrer nofollow noopener"
                    target="_blank"
                  >
                    {seg.value}
                  </a>
                </Show>
              </>
            )}
          </For>
        </p>
        <Show when={!!props.post.hasMedia}>
          <MediaPlaceholder width={270} height={160} />
        </Show>
        <footer class="rdp-bsky-post__footer">
          <a
            class="rdp-bsky-post__timestamp-link"
            href={state.publicationUrl}
            rel="noreferrer nofollow noopener"
            target="_blank"
          >
            <time class="rdp-bsky-post__timestamp">
              {formatTime(props.post.publishedAt, props.locale ?? 'fr-FR')}
              {' · '}
              {formatDate(props.post.publishedAt, 'longDay', props.locale ?? 'fr-FR')}
            </time>
          </a>
        </footer>
      </article>
      <style>{`
        .rdp-bsky-post-frame {
          display: flex;
          flex-direction: column;
          gap: var(--separation-1);
        }
        .rdp-bsky-post__metrics {
          display: flex;
          justify-content: flex-end;
          padding-right: var(--separation-2);
        }
        .rdp-bsky-post {
          position: relative;
          background: var(--color-white);
          border: 1px solid var(--color-border);
          border-radius: var(--radius-default);
          padding: var(--separation-2);
          font-family: Roboto, sans-serif;
          color: var(--color-content-text);
          display: flex;
          flex-direction: column;
          gap: var(--separation-1);
          font-size: var(--font-size-status-text);
        }
        .rdp-bsky-post__bluesky {
          position: absolute;
          top: var(--separation-2);
          right: var(--separation-2);
          color: var(--color-brand-bluesky);
          line-height: 0;
          text-decoration: none;
        }
        .rdp-bsky-post__header {
          display: flex;
          gap: var(--separation-1);
          align-items: center;
          font-size: var(--font-size-content);
          padding-right: 32px;
        }
        .rdp-bsky-post__avatar {
          width: 48px;
          height: 48px;
          border-radius: 50%;
          background: var(--color-light-grey);
          overflow: hidden;
          flex-shrink: 0;
          display: inline-block;
          text-decoration: none;
        }
        .rdp-bsky-post__avatar img { width: 100%; height: 100%; object-fit: cover; }
        .rdp-bsky-post__author {
          display: flex;
          flex-direction: column;
          color: inherit;
          text-decoration: none;
        }
        .rdp-bsky-post__author:hover strong { text-decoration: underline; }
        /* The guillemets <q> generates, written out rather than left to the
           user agent's idea of the document language. The characters are
           literal — a guillemet and a no-break space — because a CSS escape
           would have to survive both a template literal and the stylesheet
           extractor, and it does not. */
        .rdp-bsky-post__body q {
          quotes: "« " " »";
        }

        .rdp-bsky-post__handle {
          color: var(--color-light-grey);
          font-size: var(--font-size-publication-date);
        }
        .rdp-bsky-post__body {
          margin: 0;
          white-space: pre-line;
          /* Nothing may widen the card: an address the shortener never
             touched, or a word longer than the column, wraps instead. */
          overflow-wrap: anywhere;
          hyphens: auto;
        }
        .rdp-bsky-post__body-link,
        .rdp-bsky-post__body-link:link,
        .rdp-bsky-post__body-link:visited,
        .rdp-bsky-post__body-link:hover,
        .rdp-bsky-post__body-link:active {
          color: var(--color-content-text);
          text-decoration: underline;
        }
        .rdp-bsky-post__footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: var(--font-size-publication-date);
          color: var(--color-light-grey);
        }
        .rdp-bsky-post__timestamp-link {
          color: inherit;
          text-decoration: none;
        }
        .rdp-bsky-post__timestamp-link:hover .rdp-bsky-post__timestamp { text-decoration: underline; }
      `}</style>
    </div>
  );
}

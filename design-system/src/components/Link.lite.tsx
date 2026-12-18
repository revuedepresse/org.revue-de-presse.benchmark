import { t } from '../utils/i18n';

type LinkProps = {
  href: string;
  labelKey?: string;
  label?: string;
  external?: boolean;
  variant?: 'underline' | 'inline' | 'plain';
};

export default function Link(props: LinkProps) {
  return (
    <a
      class={`rdp-link rdp-link--${props.variant ?? 'underline'}`}
      href={props.href}
      target={props.external ? '_blank' : undefined}
      rel={props.external ? 'noopener noreferrer' : undefined}
    >
      {props.labelKey ? t(props.labelKey) : (props.label ?? '')}
      <style>{`
        .rdp-link {
          color: var(--link-fg-on-light);
          text-decoration: none;
          font-family: Roboto, sans-serif;
        }
        .rdp-link--underline { text-decoration: underline; }
        .rdp-link--plain { color: inherit; }
        .rdp-link:hover { color: var(--link-fg-on-light-hover); }
        .rdp-link:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px; }
      `}</style>
    </a>
  );
}

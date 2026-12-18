import { t } from '../utils/i18n';

type TextFieldProps = {
  name: string;
  type?: 'text' | 'email' | 'tel' | 'url';
  value: string;
  onChange?: (value: string) => void;
  labelKey?: string;
  label?: string;
  placeholder?: string;
  autocomplete?: string;
  error?: boolean;
  /** Shown under the field and named by its `aria-describedby`. */
  errorMessage?: string;
  required?: boolean;
};

export default function TextField(props: TextFieldProps) {
  return (
    <div class="rdp-textfield" data-error={props.error ? 'true' : undefined}>
      <label class="rdp-textfield__label" for={`field-${props.name}`}>
        {props.labelKey ? t(props.labelKey) : (props.label ?? '')}
      </label>
      <input
        id={`field-${props.name}`}
        type={props.type ?? 'text'}
        name={props.name}
        value={props.value}
        placeholder={props.placeholder}
        autocomplete={props.autocomplete}
        required={props.required}
        onInput={(event: any) => props.onChange?.(event.target.value)}
        aria-invalid={props.error ? 'true' : undefined}
        aria-describedby={`field-${props.name}-error`}
      />
      <Show when={!!props.errorMessage}>
        <p id={`field-${props.name}-error`} class="rdp-textfield__error" role="alert">
          {props.errorMessage}
        </p>
      </Show>
      <style>{`
        .rdp-textfield { display: flex; flex-direction: column; gap: 4px; font-family: Roboto, sans-serif; }
        .rdp-textfield__label {
          font-size: var(--font-size-publication-date);
          color: var(--color-content-text);
          padding-left: var(--separation-1);
        }
        .rdp-textfield input {
          padding: var(--separation-1) var(--separation-2);
          border: 1px solid var(--input-border-default);
          background: var(--input-bg-default);
          color: var(--input-fg-default);
          border-radius: var(--radius-default);
          font-size: var(--font-size-content);
        }
        .rdp-textfield__error {
          font-size: var(--font-size-publication-date);
          color: var(--form-error-fg);
          padding-left: var(--separation-1);
          margin: 0;
        }
        .rdp-textfield input:focus-visible {
          outline: 2px solid var(--focus-ring);
          outline-offset: 2px;
        }
        .rdp-textfield[data-error="true"] input { border-color: var(--input-border-error); }
      `}</style>
    </div>
  );
}

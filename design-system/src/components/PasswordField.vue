<template>
  <div class="rdp-textfield" :data-error="error ? 'true' : undefined">
    <label class="rdp-textfield__label" :for="`field-${name}`">{{
      t(labelKey ?? "auth.password-label")
    }}</label
    ><input
      type="password"
      :id="`field-${name}`"
      :autocomplete="mode === 'new' ? 'new-password' : 'current-password'"
      :name="name"
      :value="value"
      @input="async (event) => onChange?.(event.target.value)"
      :aria-invalid="error ? 'true' : undefined"
      :aria-describedby="`field-${name}-helper field-${name}-error`"
    />
    <template v-if="showHelper ?? mode === 'new'">
      <p class="rdp-textfield__helper" :id="`field-${name}-helper`">
        {{
          t("auth.password.helper-text", {
            min: MIN_LENGTH_NO_MFA,
          })
        }}
      </p>
    </template>

    <template v-if="!!errorMessage">
      <p class="rdp-textfield__error" role="alert" :id="`field-${name}-error`">
        {{ errorMessage }}
      </p>
    </template>

    
  </div>
</template>

<script setup lang="ts">
import { t } from "../utils/i18n";
import { MIN_LENGTH_NO_MFA } from "../utils/password";

type PasswordFieldProps = {
  name: string;
  value: string;
  onChange?: (value: string) => void;
  mode: "login" | "new";
  labelKey?: string;
  error?: boolean;
  /** Shown under the field and named by its `aria-describedby`. */
  errorMessage?: string;
  showHelper?: boolean;
};

const props = defineProps<PasswordFieldProps>();
</script>
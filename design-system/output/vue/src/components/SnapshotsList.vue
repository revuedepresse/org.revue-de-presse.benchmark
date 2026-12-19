<template>
  <div
    :class="`rdp-snapshots-list rdp-snapshots-list--${
      presentation ?? 'inline'
    }`"
  >
    <template v-if="presentation === 'sheet'">
      <div
        class="rdp-snapshots-list__scrim"
        aria-hidden="true"
        @click="async (event) => onDismiss?.()"
      ></div>
    </template>

    <div class="rdp-snapshots-list__panel">
      <header class="rdp-snapshots-list__header">
        <Icon name="pick-list" :size="24" :decorative="true"></Icon
        ><span>{{ t(headingKey ?? "snapshots-list.heading") }}</span>
      </header>
      <template v-if="items.length === 0">
        <p class="rdp-snapshots-list__empty">{{ t("snapshots-list.empty") }}</p>
      </template>

      <template v-if="items.length > 0">
        <ol
          class="rdp-snapshots-list__items"
          :aria-label="t(headingKey ?? 'snapshots-list.heading')"
        >
          <template :key="index" v-for="(item, index) in items">
            <li class="rdp-snapshots-list__row">
              <a
                :aria-current="item.id === selectedId ? 'true' : undefined"
                :class="`rdp-snapshots-list__item${
                  item.id === selectedId
                    ? ' rdp-snapshots-list__item--selected'
                    : ''
                }`"
                :href="hrefFor ? hrefFor(item.id) : undefined"
                @click="
                  async (event) => {
                    event.preventDefault();
                    onSelect?.(item.id);
                  }
                "
                ><span class="rdp-snapshots-list__item-rank"
                  >{{ index + 1 }}.</span
                ><span class="rdp-snapshots-list__item-label">{{
                  item.label
                }}</span></a
              >
            </li>
          </template>
        </ol>
      </template>
    </div>
    
  </div>
</template>

<script setup lang="ts">
import { t } from "../utils/i18n";
import Icon from "./Icon.vue";

type ListItem = {
  id: string;
  label: string;
};
type SnapshotsListProps = {
  items: ListItem[];
  selectedId?: string;
  presentation?: "inline" | "sheet";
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

const props = defineProps<SnapshotsListProps>();
</script>
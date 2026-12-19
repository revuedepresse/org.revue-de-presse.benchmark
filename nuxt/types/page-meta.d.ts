export type ViewKey =
  | 'main'
  | 'legal'
  | 'terms'
  | 'contact'
  | 'support'
  | 'sources'
  | 'newsletter'
  | 'newsletter-coop-medias'
  | 'accessibility'
  | 'sitemap';

declare module '#app' {
  interface PageMeta {
    /** Panel the shared AppShell (layouts/default.vue) shows for this route. */
    view?: ViewKey;
    emptyMessageKey?: string;
  }
}

export {};

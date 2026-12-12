// Day arithmetic shared by every consumer that addresses a day: the sitemap
// builder, the RSS plugin and the highlights composable. Each of the three
// grew its own copy of the same `YYYY-MM-DD` formatter, and the RSS plugin's
// "yesterday" skipped the timezone handling the sitemap's applied — so the
// feed and the sitemap could name different days from the same clock. One
// declaration here, so they cannot.
//
// Pure TS, no Vue/Nuxt deps: nuxt.config.ts imports the sitemap builder
// directly, and that builder imports this.

// The timezone the process resolved at load, as the sitemap builder has always
// read it. Pin to 'Europe/Paris' here if drift is observed in production.
export const serverTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

// Re-reads a date's wall clock in `timezone`. Identity when the timezone is
// the process's own, which is why passing none leaves behaviour unchanged.
export const setTimezone = (date: Date, timezone = serverTimezone): Date => {
  return new Date(date.toLocaleString('en-US', { timeZone: timezone }));
};

export const now = (timezone = serverTimezone): Date => {
  return setTimezone(new Date(), timezone);
};

export const yesterday = (timezone = serverTimezone): Date => {
  const d = now(timezone);
  d.setDate(d.getDate() - 1);
  return d;
};

// The form every address and API parameter spells a day in: 2026-12-11.
export const formatYmd = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const yesterdayYmd = (timezone = serverTimezone): string =>
  formatYmd(yesterday(timezone));

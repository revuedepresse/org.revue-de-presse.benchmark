import { config } from 'dotenv';
config({ path: new URL('.env.local', import.meta.url).pathname, quiet: true });
import { createRevueDePresseClient } from '@revue-de-presse/social-shared/revueDePresseClient';

const client = createRevueDePresseClient({
  baseUrl: process.env.API_BASE_URL ?? 'https://api.revue-de-presse.org',
  clientSecret: process.env.API_CLIENT_SECRET!,
});

const days: string[] = [];
for (let i = 1; i <= 30; i++) {
  const d = new Date(Date.UTC(2026, 11, 18) - i * 86400000);
  days.push(d.toISOString().slice(0, 10));
}

for (const list of ['fr', 'coop-medias'] as const) {
  const seen = new Map<string, number>();
  for (const day of days) {
    try {
      for (const h of await client.fetchTop(day, { list, limit: 100 })) {
        seen.set(h.screenName, (seen.get(h.screenName) ?? 0) + 1);
      }
    } catch { /* a day with no snapshot is not a failure here */ }
  }
  const sorted = [...seen.entries()].sort((a, b) => b[1] - a[1]);
  console.log(`\n=== ${list} — ${sorted.length} handles over 30 days ===`);
  console.log(sorted.map(([h, n]) => `${h} (${n})`).join('\n'));
}

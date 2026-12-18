import { z } from 'zod';

import {
  CREDENTIAL_KEYS,
  TIKTOK_APPS,
  variableNameFor,
  withSelectedApp,
} from './tiktok/appSelection.ts';

// Credentials the publish step needs and the render step never touches. A
// dry run stops before the publish step, so requiring them there made the
// one mode that needs no TikTok account the hardest to run: re-rendering a
// day meant holding the publishing secrets first. They are optional in the
// shape and demanded below of any run that will actually publish.
const PUBLISH_ONLY_KEYS = [
  'TIKTOK_CLIENT_KEY',
  'TIKTOK_CLIENT_SECRET',
  'TIKTOK_REFRESH_TOKEN',
] as const;

const optionalSecret = z
  .string()
  .min(1)
  .optional()
  .or(z.literal('').transform(() => undefined));

const EnvSchema = z.object({
  TIKTOK_CLIENT_KEY:          optionalSecret,
  TIKTOK_CLIENT_SECRET:       optionalSecret,
  TIKTOK_REFRESH_TOKEN:       optionalSecret,
  TIKTOK_SECRET_ROTATOR_PAT:  z
    .string()
    .min(1)
    .optional()
    .or(z.literal('').transform(() => undefined)),
  // Public posting moved to the studio page: it is the only surface that can
  // show the operator the video and let them choose a visibility first.
  PUBLISH_MODE:               z
    .enum(['inbox'], {
      error: 'PUBLISH_MODE accepte uniquement « inbox » : pour publier publiquement, utilisez /studio/tiktok.',
    })
    .default('inbox'),
  NUXT_CAPTURE_URL:           z
    .string()
    .url()
    .default('https://revue-de-presse.org')
    .or(z.literal('').transform(() => 'https://revue-de-presse.org')),
  API_BASE_URL:               z
    .string()
    .url()
    .default('https://api.revue-de-presse.org')
    .or(z.literal('').transform(() => 'https://api.revue-de-presse.org')),
  API_CLIENT_SECRET:          z.string().min(1, 'API_CLIENT_SECRET required'),
  DRY_RUN:                    z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  DATE_OVERRIDE:               z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'DATE_OVERRIDE must be YYYY-MM-DD')
    .optional()
    .or(z.literal('').transform(() => undefined)),
  // Which registered application this run acts as. The sandbox is a
  // separate app with its own credentials, so selecting it selects the
  // whole set -- see tiktok/appSelection.ts.
  TIKTOK_APP:                 z.enum(TIKTOK_APPS).default('production'),
  // Which list the run covers. Two runs a day, one per list, each writing
  // its own file and captioning itself in that list's words.
  PUBLISHER_LIST:             z.enum(['fr', 'coop-medias']).default('fr'),
  LOG_LEVEL:                  z.string().default('info'),
  TZ:                          z.string().default('Europe/Paris'),
  // Optional output-name suffix for parallel test variants. When set, the
  // CLI writes `${date}-${OUT_VARIANT}.{webm,mp4}` instead of `${date}.…`,
  // so two concurrent invocations against the same OUT_DIR don't collide.
  // Production cron leaves it unset.
  OUT_VARIANT:                z
    .string()
    .regex(/^[a-z0-9][a-z0-9-]*$/, 'OUT_VARIANT must match [a-z0-9][a-z0-9-]*')
    .optional()
    .or(z.literal('').transform(() => undefined)),
})
  .superRefine((env, ctx) => {
    if (env.DRY_RUN) {

      return;

    }

    for (const key of PUBLISH_ONLY_KEYS) {
      if (env[key] === undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [key],
          message: `${key} required`,
        });
      }
    }
  });

export type Env = z.infer<typeof EnvSchema>;

export function loadEnv(): Env {
  const source = withSelectedApp(process.env);
  const parsed = EnvSchema.safeParse(source);
  if (!parsed.success) {
    // Reported under the name the reader has to go and set. Saying
    // "TIKTOK_CLIENT_KEY required" to somebody running the sandbox sends
    // them to a variable that is already filled, and the one that is
    // missing is never named.
    const issues = parsed.error.issues
      .map((i) => {
        const key = String(i.path[0] ?? '');
        const named = (CREDENTIAL_KEYS as readonly string[]).includes(key)
          ? variableNameFor(key as (typeof CREDENTIAL_KEYS)[number], source.TIKTOK_APP as never)
          : i.path.join('.') || '(root)';

        return `  - ${named}: ${i.message.replace(key, named)}`;
      })
      .join('\n');
    throw new Error(`Invalid environment:\n${issues}`);
  }
  return parsed.data;
}

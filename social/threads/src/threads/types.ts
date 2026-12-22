import { z } from 'zod';

/** What the code exchange answers with: a token that lives an hour. */
export const ShortLivedTokenSchema = z.object({
  access_token: z.string().min(1),
  user_id:      z.union([z.string(), z.number()]).transform(String),
});
export type ShortLivedToken = z.infer<typeof ShortLivedTokenSchema>;

/** What th_exchange_token and th_refresh_token answer with: sixty days. */
export const LongLivedTokenSchema = z.object({
  access_token: z.string().min(1),
  token_type:   z.string().min(1).optional(),
  expires_in:   z.number().int().positive(),
});
export type LongLivedToken = z.infer<typeof LongLivedTokenSchema>;

/** Meta reports failures in a body, not only in the status line. */
export const GraphErrorSchema = z.object({
  error: z.object({
    message:         z.string().optional(),
    type:            z.string().optional(),
    code:            z.number().optional(),
    error_subcode:   z.number().optional(),
    fbtrace_id:      z.string().optional(),
  }),
});

export const ContainerSchema = z.object({ id: z.string().min(1) });

/** A container Meta is still fetching the video for reports IN_PROGRESS. */
export const ContainerStatusSchema = z.object({
  id:            z.string().min(1),
  status:        z.enum(['EXPIRED', 'ERROR', 'FINISHED', 'IN_PROGRESS', 'PUBLISHED']),
  error_message: z.string().optional(),
});
export type ContainerStatus = z.infer<typeof ContainerStatusSchema>;

import { meUrl, postUrl } from './endpoints.ts';
import { GraphErrorSchema } from './types.ts';
import { z } from 'zod';

export class ThreadsAccountError extends Error {}

const ProfileSchema = z.object({
  id:       z.string().min(1),
  username: z.string().optional(),
});

export type Profile = z.infer<typeof ProfileSchema>;

/** Meta answers some failures with HTTP 200 and an error body. */
async function readOrThrow(res: Response, what: string): Promise<unknown> {
  const text = await res.text();

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new ThreadsAccountError(`${what}: ${res.status} returned no JSON — ${text.slice(0, 200)}`);
  }

  const asError = GraphErrorSchema.safeParse(body);
  if (asError.success) {
    const e = asError.data.error;
    throw new ThreadsAccountError(`${what}: ${e.message ?? 'unknown error'}`);
  }

  if (!res.ok) {
    throw new ThreadsAccountError(`${what}: ${res.status} ${text.slice(0, 200)}`);
  }

  return body;
}

/** Spends threads_basic. The cheapest call that proves the token works. */
export async function readProfile(accessToken: string): Promise<Profile> {
  const url = new URL(meUrl());
  url.searchParams.set('fields', 'id,username');
  url.searchParams.set('access_token', accessToken);

  return ProfileSchema.parse(await readOrThrow(await fetch(url), 'reading the profile'));
}

/** Spends threads_delete. Takes back a post that was only ever a test. */
export async function deletePost(accessToken: string, postId: string): Promise<void> {
  const url = new URL(postUrl(postId));
  url.searchParams.set('access_token', accessToken);

  await readOrThrow(await fetch(url, { method: 'DELETE' }), 'deleting the post');
}

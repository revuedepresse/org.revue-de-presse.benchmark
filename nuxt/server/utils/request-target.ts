// The request target as it arrived, before h3 decoded it: h3 hands every
// middleware the decoded form as `event.path` and keeps the original on the
// request. Falls back to the decoded path where no request is exposed.
export const requestTargetFor = (event: {
  path?: string;
  node?: { req?: { originalUrl?: string; url?: string } };
}): string => {
  const req = event.node?.req;
  return req?.originalUrl ?? req?.url ?? event.path ?? '';
};

// The pathname of that target, with any query cut off.
export const requestPathFor = (event: Parameters<typeof requestTargetFor>[0]): string => {
  const [pathname = ''] = requestTargetFor(event).split('?');
  return pathname;
};

// The path as a page reads it, so an escaped segment is recognised as the
// slug it spells. A gate compares its answer against the raw target, not this.
export const decodePath = (path: string): string => {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
};

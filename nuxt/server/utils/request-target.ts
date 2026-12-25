// The request target as it arrived, before h3 decoded it.
//
// h3 decodes the path once, up front, and hands every middleware the decoded
// form as `event.path` — keeping the original on the request. A gate reading
// `event.path` therefore cannot tell `/coop-medias` from `/coop%2Dmedias`:
// both reach it as the first, it finds nothing to correct, and the escaped
// spelling answers 200 as an address of its own.
//
// Falls back to the decoded path for a runtime that exposes no request.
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

// The path as the page will read it: decoded, so a segment spelled with an
// escape is recognised as the slug it spells. The gate is handed the raw
// target, and the comparison at the end of redirectTargetFor is against that
// raw form, so an escaped spelling of a correct address still redirects to
// the plain one rather than standing as a second address for it.
export const decodePath = (path: string): string => {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
};

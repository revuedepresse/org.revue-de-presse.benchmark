import { PUBLISHER_LISTS, type PublisherListId } from './publisher-lists';

// uid by list id, for every list this site has.
export type CatalogueEntries = Record<PublisherListId, string>;

const GENERATED_PATH = 'src/publisher-list-uids.generated.ts';

const memberOf = (body: unknown): unknown[] => {
  if (typeof body !== 'object' || body === null) {
    throw new Error('The catalogue answered something that is not an object.');
  }
  const record = body as Record<string, unknown>;
  const member = record['hydra:member'] ?? record.member;
  if (!Array.isArray(member)) {
    throw new Error('The catalogue answered no collection of lists.');
  }
  return member;
};

/**
 * The uid of each list, read from what GET /api/publisher-lists answered.
 * Throws unless the catalogue names exactly the lists this site has, each with
 * a uid: a build must not bake in a vocabulary that disagrees with the API.
 */
export const parseCatalogue = (body: unknown): CatalogueEntries => {
  const entries: Partial<Record<string, string>> = {};
  // The catalogue names lists the API's way; this site names them its own.
  const idByApiId = new Map(PUBLISHER_LISTS.map((list) => [list.apiId, list.id]));

  for (const raw of memberOf(body)) {
    if (typeof raw !== 'object' || raw === null) {
      throw new Error('The catalogue holds an entry that is not an object.');
    }
    const { id, uid } = raw as Record<string, unknown>;
    if (typeof id !== 'string' || id === '') {
      throw new Error('The catalogue holds a list with no id.');
    }
    const here = idByApiId.get(id);
    if (here === undefined) {
      throw new Error(
        `The catalogue names a list this site has no address for: "${id}". Declare it in PUBLISHER_LISTS first.`,
      );
    }
    if (typeof uid !== 'string' || uid === '') {
      throw new Error(`The catalogue gives list "${id}" no uid.`);
    }
    entries[here] = uid;
  }

  const missing = PUBLISHER_LISTS.map((list) => list.id).filter((id) => entries[id] === undefined);
  if (missing.length > 0) {
    throw new Error(`The catalogue leaves out: ${missing.join(', ')}.`);
  }

  return entries as CatalogueEntries;
};

/** The source of the generated module, for the generator to write. */
export const moduleFromCatalogue = (entries: CatalogueEntries): string => {
  const lines = PUBLISHER_LISTS.map((list) => `  '${list.id}': '${entries[list.id]}',`);

  return `// Generated from GET /api/publisher-lists. Do not edit by hand: run
// \`make discover-publisher-lists\` in nuxt/, or let a build do it. Committed so
// a build never depends on the API being reachable.
import type { PublisherListId } from './publisher-lists';

export const PUBLISHER_LIST_UIDS: Record<PublisherListId, string> = {
${lines.join('\n')}
};
`;
};

export const GENERATED_MODULE_PATH = GENERATED_PATH;

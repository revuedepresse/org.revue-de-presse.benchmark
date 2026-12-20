import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const sheetPath = join(__dirname, '../../src/styles/components.css');

/** The one stylesheet every component's rules live in. */
export const styleSheet = (): string => readFileSync(sheetPath, 'utf8');

/**
 * The slice of the stylesheet belonging to one component, delimited by the
 * `/* ComponentName *\/` section headers. Lets a test keep asserting about a
 * single component's rules now that they all share a file.
 */
export function stylesFor(component: string): string {
  const sheet = styleSheet();
  const start = sheet.indexOf(`/* ${component} */`);
  if (start === -1) return '';
  // Only another section header ends a section: the rules themselves carry
  // ordinary comments that also start at column 0.
  const header = /^\/\* [A-Z][A-Za-z]*(?:Page|Bar|Card|Field|List|Grid|Sheet|Picker|Header|Placeholder)? \*\/$/gm;
  header.lastIndex = start + 1;
  const next = header.exec(sheet);
  return next ? sheet.slice(start, next.index) : sheet.slice(start);
}

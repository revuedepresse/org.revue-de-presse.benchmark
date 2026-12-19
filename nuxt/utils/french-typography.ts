const NBSP = ' ';
const NNBSP = ' ';

const ANY_SPACE = '[ \\t\\u00a0\\u202f]';

const PROTECTED =
  /(https?:\/\/[^\s<>"]+|www\.[^\s<>"]+|[@#][\p{L}\p{N}_.-]+|\b[\w.-]+@[\w.-]+\.\w+\b)/gu;

const UNITS = [
  '%', '‰', '°', '€', '\\$', '£', '¥', '฿',
  '°C', '°F',
  'km', 'cm', 'mm', 'nm', 'm²', 'm³', 'm',
  'kg', 'mg', 'g', 't',
  'h', 'min', 'ms', 's',
  'Ko', 'Mo', 'Go', 'To', 'ko', 'mo', 'go',
  'ha', 'L', 'l', 'cl', 'ml',
];

function maskProtected(text: string): { masked: string; spans: string[] } {
  const spans: string[] = [];
  const masked = text.replace(PROTECTED, (match) => {
    spans.push(match);
    return `${spans.length - 1}`;
  });

  return { masked, spans };
}

function unmask(text: string, spans: string[]): string {
  return text.replace(/(\d+)/g, (_, index) => spans[Number(index)] ?? '');
}

function ellipsis(text: string): string {
  return text.replace(/\.{3,}/g, '…');
}

function dimension(text: string): string {
  return text.replace(/(\d)\s*[x×]\s*(\d)/g, '$1×$2');
}

function unit(text: string): string {
  const pattern = new RegExp(`(\\d)${ANY_SPACE}*(${UNITS.join('|')})(?![\\p{L}\\d])`, 'gu');

  return text.replace(pattern, `$1${NBSP}$2`);
}

function dash(text: string): string {
  return text
    .replace(/(\d)\s*-\s*(\d)/g, `$1${NNBSP}–${NNBSP}$2`)
    .replace(/\s*--\s*/g, `${NNBSP}—${NNBSP}`);
}

function smartQuotes(text: string): string {
  return text.replace(/"([^"]*)"/g, '«$1»');
}

function guillemetSpacing(text: string): string {
  return text
    .replace(new RegExp(`«${ANY_SPACE}*`, 'g'), `«${NBSP}`)
    .replace(new RegExp(`${ANY_SPACE}*»`, 'g'), `${NBSP}»`);
}

function spaceBeforePunctuation(text: string): string {
  const high = new RegExp(`${ANY_SPACE}*([;!?])`, 'g');
  const colon = new RegExp(`${ANY_SPACE}*:`, 'g');

  const opensTheLine = (whole: string, offset: number): boolean =>
    offset === 0 || whole[offset - 1] === '\n';

  return text
    .replace(high, (match, mark, offset: number, whole: string) =>
      opensTheLine(whole, offset) ? match : `${NNBSP}${mark}`,
    )
    .replace(colon, (match, offset: number, whole: string) => {
      const before = whole[offset - 1] ?? '';
      const after = whole[offset + match.length] ?? '';
      if (/\d/.test(before) && /\d/.test(after)) {
        return match;
      }

      return opensTheLine(whole, offset) ? match : `${NBSP}:`;
    });
}

function noSpaceBeforeComma(text: string): string {
  return text.replace(
    new RegExp(`${ANY_SPACE}*,(${ANY_SPACE}*)`, 'g'),
    (_, after: string) => (after === '' ? ',' : ', '),
  );
}

function emoji(text: string): string {
  return text.replace(/[ \t\u00a0\u202f]+(\p{Extended_Pictographic})/gu, `${NBSP}$1`);
}

function curlyQuote(text: string): string {
  return text.replace(/'/g, '’');
}

function trademark(text: string): string {
  return text
    .replace(/\(c\)/gi, '©')
    .replace(/\(r\)/gi, '®')
    .replace(/\(tm\)/gi, '™');
}

export function frenchTypography(text: string): string {
  if (!text) {
    return '';
  }

  const { masked, spans } = maskProtected(text.normalize('NFC'));

  const fixed = [
    ellipsis,
    dimension,
    unit,
    dash,
    smartQuotes,
    guillemetSpacing,
    spaceBeforePunctuation,
    noSpaceBeforeComma,
    emoji,
    curlyQuote,
    trademark,
  ].reduce((out, fix) => fix(out), masked);

  return unmask(fixed, spans);
}

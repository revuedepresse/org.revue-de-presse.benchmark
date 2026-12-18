const DISPLAY_NAMES: Record<string, string> = {
  'lemonde.fr':          'Le Monde',
  'mediapart.fr':        'Mediapart',
  'franceculture.fr':    'France Culture',
  'liberation.fr':       'Libération',
  'lefigaro.fr':         'Le Figaro',
  'lequipe.fr':          'L’Équipe',
  'arretsurimages.net':  'Arrêt sur images',
  'francetvinfo.fr':     'France Info',
  'lesechos.fr':         'Les Échos',
  'la-croix.com':        'La Croix',
  // Outlets whose Bluesky handle is lent rather than their own domain. Without
  // a name here they would be credited by the handle with its suffix trimmed,
  // which reads as a domain that does not exist.
  'artefr.bsky.social':            'ARTE',
  'telerama.bsky.social':          'Télérama',
  'courrierinter.bsky.social':     'Courrier international',
  'pixelsfr.bsky.social':          'Pixels',
  'streetpress.bsky.social':       'StreetPress',
  'histoires-crepues.bsky.social': 'Histoires crépues',
  'cafepedagogique.bsky.social':   'Le Café pédagogique',
  'lemediatv.bsky.social':         'Le Média',
  'ladeferlante.bsky.social':      'La Déferlante',
  'labreche.bsky.social':          'La Brèche',
  'lesnnews.bsky.social':          'Les Nouvelles News',
  'journalfakir.bsky.social':      'Fakir',
  'rue89bordeaux.bsky.social':     'Rue89 Bordeaux',
};

/**
 * Suffixes Bluesky lends, which are not part of any outlet's name. Trimming
 * only the last label of `streetpress.bsky.social` leaves `streetpress.bsky`,
 * and a caption that credits an outlet by a domain it does not own.
 */
const LENT_SUFFIXES = ['.bsky.social'];

export function handleToDisplayName(handle: string): string {
  const known = DISPLAY_NAMES[handle];
  if (known !== undefined) {
    return known;
  }

  const lent = LENT_SUFFIXES.find((suffix) => handle.toLowerCase().endsWith(suffix));

  return lent ? handle.slice(0, -lent.length) : handle.replace(/\.[a-z]+$/i, '');
}

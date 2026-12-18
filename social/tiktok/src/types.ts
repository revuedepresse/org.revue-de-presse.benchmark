export type Highlight = {
  screenName: string;
  publicationId: string;
  url: string;
  text: string;
  date: string;
};

/** A Bluesky list the site ranks; the value is what the API takes as `?list=`. */
export type PublisherList = 'fr' | 'coop-medias';

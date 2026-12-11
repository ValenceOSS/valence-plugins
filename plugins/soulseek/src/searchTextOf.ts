import type { SearchAsk } from '@ValenceSDK/downloadClients/SearchAskSchema';

/**
 * What to type into Soulseek's search for what Valence is looking for: the artist and the song
 * where one song is wanted on its own, the artist and the album where it has them, or its own words
 * otherwise.
 *
 * @param ask - What Valence is looking for.
 * @returns The words, or nothing where there is nothing to look for.
 */
const searchTextOf = (ask: SearchAsk): string => {
  const named = [ask.artist, ask.track ?? ask.album].filter(
    (part): part is string => part !== null && part.trim() !== '',
  );

  return (named.length > 0 ? named.join(' ') : ask.query).replace(/\s+/gu, ' ').trim();
};

export { searchTextOf };

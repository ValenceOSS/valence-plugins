import type { Provider } from './Provider';

/**
 * Where the name somebody's AniList or MyAnimeList account goes by is kept, for the page to show.
 *
 * @param profileId - Whose account.
 * @param provider - Which list.
 * @returns The storage key.
 */
const accountKeyFor = (profileId: string, provider: Provider): string =>
  `account:${profileId}:${provider}`;

export { accountKeyFor };

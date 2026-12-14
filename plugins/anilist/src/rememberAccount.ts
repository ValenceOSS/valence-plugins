import { z } from 'zod';
import type { ValenceHost } from '@ValenceSDK/host/ValenceHost';
import { readJsonAs } from '@Shared/readJsonAs';
import { accountKeyFor } from './accountKeyFor';
import { askAniList } from './askAniList';
import type { Provider } from './Provider';

const MAL_ME = 'https://api.myanimelist.net/v2/users/@me';

const AniListViewerSchema = z.object({
  data: z.object({ Viewer: z.object({ name: z.string() }) }),
});

const MalUserSchema = z.object({ name: z.string() });

/**
 * Asks AniList or MyAnimeList who somebody connected as and keeps the name for the page, since
 * Valence keeps only the token. A name that arrives once the account has been connected again is
 * dropped, so it can't replace the newer account's.
 *
 * @param valence - The host.
 * @param profileId - Whose account.
 * @param provider - Which list.
 * @returns The name, or nothing where that list is not connected or was connected again meanwhile.
 */
const rememberAccount = async (
  valence: ValenceHost,
  profileId: string,
  provider: Provider,
): Promise<string | null> => {
  const connection = await valence.accounts.connection(profileId, provider);

  if (connection === null) {
    return null;
  }

  const name =
    provider === 'anilist'
      ? readJsonAs(
          await askAniList(valence, connection.accessToken, '{ Viewer { name } }', {}),
          AniListViewerSchema,
          'AniList',
        ).data.Viewer.name
      : readJsonAs(
          await valence.http.fetch(MAL_ME, {
            headers: { authorization: `Bearer ${connection.accessToken}` },
          }),
          MalUserSchema,
          'MyAnimeList',
        ).name;

  const now = await valence.accounts.connection(profileId, provider);

  if (now?.accessToken !== connection.accessToken) {
    return null;
  }

  await valence.storage.set(accountKeyFor(profileId, provider), name);

  return name;
};

export { rememberAccount };

import { z } from 'zod';
import type { ValenceHost } from '@ValenceSDK/host/ValenceHost';
import { readJsonAs } from '@Shared/readJsonAs';
import { accountKeyFor } from './accountKeyFor';

const MeSchema = z.object({ id: z.string(), display_name: z.string().nullable().optional() });

/**
 * Asks Spotify who somebody connected as and keeps the name for the page, since Valence keeps only
 * the token: the name they show on Spotify, or their user id where they show none.
 *
 * @param valence - The host.
 * @param profileId - Whose account.
 * @returns The name, or nothing where Spotify is not connected.
 */
const rememberAccount = async (valence: ValenceHost, profileId: string): Promise<string | null> => {
  const connection = await valence.accounts.connection(profileId, 'spotify');

  if (connection === null) {
    return null;
  }

  const me = readJsonAs(
    await valence.http.fetch('https://api.spotify.com/v1/me', {
      headers: { authorization: `Bearer ${connection.accessToken}` },
    }),
    MeSchema,
    'Spotify',
  );
  const name =
    me.display_name === null || me.display_name === undefined || me.display_name === ''
      ? me.id
      : me.display_name;

  await valence.storage.set(accountKeyFor(profileId), name);

  return name;
};

export { rememberAccount };

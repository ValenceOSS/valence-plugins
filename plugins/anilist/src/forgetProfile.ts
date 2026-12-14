import type { ValenceHost } from '@ValenceSDK/host/ValenceHost';
import { accountKeyFor } from './accountKeyFor';
import { jobKeyFor } from './jobKeyFor';
import { linkKeyFor } from './linkKeyFor';
import { preferencesKeyFor } from './preferencesKeyFor';

/**
 * Lets go of everything kept for someone whose profile is gone: their import, their choices, the
 * names their accounts go by and what their import matched. Their import goes last, since it is
 * how a later run finds a profile to let go of, so a clean-up cut short is finished next time.
 *
 * @param valence - The host.
 * @param profileId - The profile that was removed.
 */
const forgetProfile = async (valence: ValenceHost, profileId: string): Promise<void> => {
  await valence.storage.delete(preferencesKeyFor(profileId));
  await valence.storage.delete(accountKeyFor(profileId, 'anilist'));
  await valence.storage.delete(accountKeyFor(profileId, 'mal'));

  for (const key of await valence.storage.keys(linkKeyFor(profileId, ''))) {
    await valence.storage.delete(key);
  }

  await valence.storage.delete(jobKeyFor(profileId));
};

export { forgetProfile };

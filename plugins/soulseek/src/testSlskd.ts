import { z } from 'zod';
import type { TestAnswer } from '@ValenceSDK/downloadClients/TestAnswerSchema';
import type { ValenceHost } from '@ValenceSDK/host/ValenceHost';
import { readJsonAs } from '@Shared/readJsonAs';
import { askSlskd } from './askSlskd';
import { readSettings } from './readSettings';

const SLSKD = 'slskd';

const ApplicationSchema = z.object({
  version: z.object({ current: z.string() }),
  server: z.object({ state: z.string() }),
});

/**
 * Tries slskd: reads its version, and whether it is signed in to Soulseek, which it must be to
 * search or download anything, from the one answer a read-write key may read. A key slskd turns
 * down is a setup problem; no answer at all, out of reach.
 *
 * @param valence - The host.
 * @returns Its version and a note where it is not signed in, or why it could not be tried.
 */
const testSlskd = async (valence: ValenceHost): Promise<TestAnswer> => {
  const settings = await readSettings(valence);

  if (settings === null) {
    return { refused: { reason: 'notSetUp', message: null } };
  }

  try {
    const answered = await askSlskd(valence, settings, '/application');

    if (answered.status === 401 || answered.status === 403) {
      return { refused: { reason: 'notSetUp', message: 'slskd turned down the API key.' } };
    }

    const application = readJsonAs(answered, ApplicationSchema, SLSKD);

    return {
      version: application.version.current,
      note: application.server.state.includes('LoggedIn')
        ? null
        : 'slskd is running but not signed in to Soulseek.',
    };
  } catch {
    return { refused: { reason: 'unavailable', message: null } };
  }
};

export { testSlskd };

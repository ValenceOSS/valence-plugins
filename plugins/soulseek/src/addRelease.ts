import type { AddAnswer } from '@ValenceSDK/downloadClients/AddAnswerSchema';
import type { ReleaseIn } from '@ValenceSDK/downloadClients/ReleaseInSchema';
import type { ValenceHost } from '@ValenceSDK/host/ValenceHost';
import { askSlskd } from './askSlskd';
import { folderOf } from './folderOf';
import { FoundRefSchema } from './FoundRefSchema';
import { readSettings } from './readSettings';
import { uuidOf } from './uuidOf';

const PEER_AWAY =
  /appears to be offline|failed to (?:establish a direct or indirect|negotiate) message connection|the wait timed out/iu;

/**
 * Reads a reference this plugin handed out, or nothing where it is not one.
 *
 * @param ref - The reference.
 * @returns Who shares it, its folder and its files, or null.
 */
const readRef = (ref: string) => {
  try {
    const read = FoundRefSchema.safeParse(JSON.parse(ref));

    return read.success ? read.data : null;
  } catch {
    return null;
  }
};

/**
 * Asks slskd to download a folder this plugin found, as one batch of its files, written into a
 * folder of the batch's own inside slskd's downloads. The batch's id is the download's id. Whoever
 * shares it being offline, out of reach or not answering in time, as slskd's answer says, is a peer
 * away, so Valence tries another; anything else slskd would not queue, its own errors included, is
 * a failure.
 *
 * @param valence - The host.
 * @param release - What to download, which is only ever one this plugin found.
 * @returns The download's id, or why it was not taken.
 */
const addRelease = async (valence: ValenceHost, release: ReleaseIn): Promise<AddAnswer> => {
  const settings = await readSettings(valence);

  if (settings === null) {
    return { refused: { reason: 'notSetUp', message: null } };
  }

  const found = release.kind === 'found' ? readRef(release.ref) : null;

  if (found === null) {
    return {
      refused: { reason: 'failed', message: 'Only a release Soulseek found can be sent here.' },
    };
  }

  const id = uuidOf(await valence.crypto.random(16, 'hex'));
  const answered = await askSlskd(valence, settings, '/transfers/downloads/batches', 'POST', {
    id,
    username: found.u,
    files: found.f.map(([name, size]) => ({ filename: `${found.d}${name}`, size })),
    options: { destination: folderOf(id) },
  });

  if (answered.status === 201 || answered.status === 207) {
    return { id };
  }

  return {
    refused: {
      reason:
        (answered.status === 404 || answered.status === 500) && PEER_AWAY.test(answered.text)
          ? 'peerAway'
          : 'failed',
      message: null,
    },
  };
};

export { addRelease };

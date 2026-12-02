import type { DownloadAsk } from '@ValenceSDK/downloadClients/DownloadAskSchema';
import type { FilesAnswer } from '@ValenceSDK/downloadClients/FilesAnswerSchema';
import type { ValenceHost } from '@ValenceSDK/host/ValenceHost';
import { folderOf } from './folderOf';
import { readBatch } from './readBatch';
import { readSettings } from './readSettings';
import { stateOfBatch } from './stateOfBatch';

/**
 * Where a finished download's files are, in the folder slskd and Valence share.
 *
 * @param valence - The host.
 * @param ask - The download's id.
 * @returns Its folder, or that it is not ready.
 */
const filesOfBatch = async (valence: ValenceHost, { id }: DownloadAsk): Promise<FilesAnswer> => {
  const settings = await readSettings(valence);
  const batch = settings === null ? null : await readBatch(valence, settings, id);

  return batch !== null && stateOfBatch(batch).state === 'done'
    ? { folder: folderOf(id) }
    : { refused: { reason: 'notReady', message: null } };
};

export { filesOfBatch };
